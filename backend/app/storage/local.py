"""Armazenamento privado; nunca exponha storage como diretório estático."""
from pathlib import Path
from uuid import uuid4
from functools import lru_cache

from app.core.config import get_settings
from app.storage.supabase import ArmazenamentoSupabase


class ArmazenamentoLocal:
    def __init__(self, raiz: Path):
        self.raiz = Path(raiz).resolve()
        self.raiz.mkdir(parents=True, exist_ok=True)

    def caminho(self, chave: str) -> Path:
        caminho = (self.raiz / chave).resolve()
        if not caminho.is_relative_to(self.raiz) or caminho == self.raiz:
            raise ValueError("Chave de armazenamento inválida")
        return caminho

    def salvar(self, conteudo: bytes, tipo: str, extensao: str) -> str:
        identificador = uuid4().hex
        chave = f"{tipo}/{identificador[:2]}/{identificador[2:4]}/{identificador}.{extensao}"
        caminho = self.caminho(chave)
        caminho.parent.mkdir(parents=True, exist_ok=True)
        with caminho.open("xb") as arquivo:
            arquivo.write(conteudo)
        return chave

    def ler(self, chave: str) -> bytes | None:
        try:
            return self.caminho(chave).read_bytes()
        except FileNotFoundError:
            return None

    def remover(self, chave: str) -> None:
        self.caminho(chave).unlink(missing_ok=True)


@lru_cache
def get_armazenamento() -> ArmazenamentoLocal | ArmazenamentoSupabase:
    settings = get_settings()
    if settings.armazenamento == "supabase":
        return ArmazenamentoSupabase(
            settings.supabase_url,
            settings.supabase_secret_key,
            settings.supabase_bucket_privado,
        )
    return ArmazenamentoLocal(settings.storage_dir)
