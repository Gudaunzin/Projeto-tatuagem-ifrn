"""Armazenamento no Supabase Storage (bucket privado), via API REST.

A chave secreta (service_role / sb_secret_...) fica só no back-end.
O banco guarda apenas a chave (caminho) do arquivo dentro do bucket.
"""
from uuid import uuid4

import httpx

MIME_POR_EXTENSAO = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp", "pdf": "application/pdf"}


class ArmazenamentoSupabase:
    def __init__(self, url: str, chave_secreta: str, bucket: str, timeout: float = 20.0):
        if not url or not chave_secreta:
            raise RuntimeError("Defina SUPABASE_URL e SUPABASE_SECRET_KEY no .env")
        self.base = url.rstrip("/") + "/storage/v1"
        self.bucket = bucket
        cabecalhos = {"apikey": chave_secreta}
        # Chaves antigas (service_role) são JWT e também vão no Authorization.
        if chave_secreta.startswith("eyJ"):
            cabecalhos["Authorization"] = f"Bearer {chave_secreta}"
        self.cliente = httpx.Client(headers=cabecalhos, timeout=timeout)

    def _url(self, chave: str) -> str:
        if not chave or ".." in chave or chave.startswith("/"):
            raise ValueError("Chave de armazenamento inválida")
        return f"{self.base}/object/{self.bucket}/{chave}"

    def enviar(self, chave: str, conteudo: bytes, mime: str) -> None:
        resposta = self.cliente.post(
            self._url(chave), content=conteudo, headers={"Content-Type": mime, "x-upsert": "false"}
        )
        resposta.raise_for_status()

    def salvar(self, conteudo: bytes, tipo: str, extensao: str) -> str:
        identificador = uuid4().hex
        chave = f"{tipo}/{identificador[:2]}/{identificador}.{extensao}"
        self.enviar(chave, conteudo, MIME_POR_EXTENSAO[extensao])
        return chave

    def ler(self, chave: str) -> bytes | None:
        resposta = self.cliente.get(self._url(chave))
        if resposta.status_code in (400, 404):
            return None
        resposta.raise_for_status()
        return resposta.content

    def remover(self, chave: str) -> None:
        resposta = self.cliente.delete(self._url(chave))
        if resposta.status_code not in (200, 400, 404):
            resposta.raise_for_status()

    def url_publica(self, chave: str) -> str:
        """Só faz sentido para buckets públicos (fotos e galeria)."""
        return f"{self.base}/object/public/{self.bucket}/{chave}"