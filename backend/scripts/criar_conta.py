"""Na pasta backend: python -m scripts.criar_conta --tatuador 1 --email artista@estudio.com"""
import argparse
from getpass import getpass

from app.core.config import get_settings
from app.core.seguranca import hash_senha
from app.db.conexao import iniciar_pool, fechar_pool, transacao


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--tatuador", type=int, required=True)
    parser.add_argument("--email", required=True)
    parser.add_argument("--chatwoot-agente", type=int)
    parser.add_argument("--chatwoot-inbox", type=int)
    args = parser.parse_args()
    senha = getpass("Senha (mínimo de 12 caracteres): ")
    if len(senha) < 12 or len(senha) > 256 or senha != getpass("Confirme a senha: "):
        parser.error("Senha inválida ou confirmação diferente.")
    if bool(args.chatwoot_agente) != bool(args.chatwoot_inbox):
        parser.error("Informe agente e inbox juntos ou nenhum dos dois.")
    iniciar_pool(get_settings())
    try:
        with transacao() as conn, conn.cursor() as cur:
            cur.execute("""INSERT INTO conta_tatuador (id_tatuador,email,senha_hash,chatwoot_agente_id,chatwoot_inbox_id)
                VALUES (%s,%s,%s,%s,%s)
                ON CONFLICT (id_tatuador) DO UPDATE SET email=EXCLUDED.email, senha_hash=EXCLUDED.senha_hash,
                chatwoot_agente_id=EXCLUDED.chatwoot_agente_id, chatwoot_inbox_id=EXCLUDED.chatwoot_inbox_id, ativo=true""",
                (args.tatuador, args.email.strip().casefold(), hash_senha(senha), args.chatwoot_agente, args.chatwoot_inbox))
            cur.execute("DELETE FROM sessao_tatuador WHERE id_tatuador=%s", (args.tatuador,))
        print("Conta salva; sessões anteriores revogadas.")
    finally:
        fechar_pool()


if __name__ == "__main__":
    main()
