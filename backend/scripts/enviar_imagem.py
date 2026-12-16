"""Envia a foto de perfil ou uma imagem da galeria de um tatuador para o Supabase Storage.

Na pasta backend:
    python -m scripts.enviar_imagem --tatuador 1 --arquivo foto.jpg
    python -m scripts.enviar_imagem --tatuador 1 --arquivo trampo.png --portfolio --legenda "Rosa fineline" --estilo 1

A imagem vai para o bucket público "tatuadores"; o banco guarda só a URL.
"""
import argparse
from pathlib import Path
from uuid import uuid4

from app.core.config import get_settings
from app.db.conexao import fechar_pool, iniciar_pool, transacao
from app.services.arquivo_service import _verificar_imagem, detectar_mime
from app.storage.supabase import MIME_POR_EXTENSAO, ArmazenamentoSupabase

EXTENSAO_POR_MIME = {v: k for k, v in MIME_POR_EXTENSAO.items() if v.startswith("image/")}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--tatuador", type=int, required=True)
    parser.add_argument("--arquivo", type=Path, required=True)
    parser.add_argument("--portfolio", action="store_true", help="adiciona à galeria em vez de trocar a foto")
    parser.add_argument("--legenda")
    parser.add_argument("--estilo", type=int)
    args = parser.parse_args()

    settings = get_settings()
    conteudo = args.arquivo.read_bytes()
    if len(conteudo) > settings.max_tamanho_arquivo_bytes:
        parser.error(f"Máximo de {settings.max_tamanho_arquivo_mb} MB")
    mime = detectar_mime(conteudo)
    if mime not in EXTENSAO_POR_MIME:
        parser.error("Envie JPG, PNG ou WebP")
    _verificar_imagem(conteudo, "arquivo")

    storage = ArmazenamentoSupabase(settings.supabase_url, settings.supabase_secret_key,
                                    settings.supabase_bucket_publico)
    pasta = "portfolio" if args.portfolio else "perfil"
    chave = f"{pasta}/{args.tatuador}/{uuid4().hex}.{EXTENSAO_POR_MIME[mime]}"

    iniciar_pool(settings)
    try:
        with transacao() as conn, conn.cursor() as cur:
            cur.execute("SELECT foto FROM tatuador WHERE id_tatuador=%s", (args.tatuador,))
            linha = cur.fetchone()
            if not linha:
                parser.error("Tatuador não encontrado")
            storage.enviar(chave, conteudo, mime)
            url = storage.url_publica(chave)
            try:
                if args.portfolio:
                    cur.execute("""INSERT INTO portfolio (id_tatuador, id_estilo, url, chave_armazenamento, legenda)
                                   VALUES (%s,%s,%s,%s,%s)""",
                                (args.tatuador, args.estilo, url, chave, args.legenda))
                else:
                    cur.execute("UPDATE tatuador SET foto=%s WHERE id_tatuador=%s", (url, args.tatuador))
            except Exception:
                storage.remover(chave)  # não deixa arquivo órfão
                raise
        # Foto antiga do perfil sai do bucket depois que o banco confirmou a nova
        antiga = linha["foto"] or ""
        marcador = f"/object/public/{settings.supabase_bucket_publico}/"
        if not args.portfolio and marcador in antiga:
            storage.remover(antiga.split(marcador, 1)[1])
        print(f"Imagem enviada: {url}")
    finally:
        fechar_pool()


if __name__ == "__main__":
    main()