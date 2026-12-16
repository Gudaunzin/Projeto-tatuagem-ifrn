"""Autenticação com senha derivada e sessões revogáveis. Sem credenciais padrão."""
import hashlib
import hmac
import secrets
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings, get_settings
from app.core.erros import ErroApi
from app.db.conexao import transacao

ITERACOES = 600_000
bearer = HTTPBearer(auto_error=False)


def hash_senha(senha: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", senha.encode(), bytes.fromhex(salt), ITERACOES)
    return f"pbkdf2_sha256${ITERACOES}${salt}${digest.hex()}"


def verificar_senha(senha: str, armazenado: str) -> bool:
    try:
        algoritmo, iteracoes, salt, esperado = armazenado.split("$")
        if algoritmo != "pbkdf2_sha256" or int(iteracoes) != ITERACOES:
            return False
        obtido = hashlib.pbkdf2_hmac("sha256", senha.encode(), bytes.fromhex(salt), int(iteracoes))
        return hmac.compare_digest(obtido.hex(), esperado)
    except (ValueError, TypeError):
        return False


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


CONTA = """SELECT c.id_tatuador AS id, c.email, c.senha_hash, c.ativo,
                   c.chatwoot_agente_id, c.chatwoot_inbox_id, t.nome
            FROM conta_tatuador c JOIN tatuador t USING (id_tatuador)"""


def perfil(conta: dict) -> dict:
    return {"id": conta["id"], "nome": conta["nome"], "email": conta["email"]}


def iniciar_sessao(email: str, senha: str, settings: Settings) -> dict:
    with transacao() as conn, conn.cursor() as cur:
        cur.execute(CONTA + " WHERE LOWER(c.email) = %s", (email.casefold(),))
        conta = cur.fetchone()
        # Trabalho de derivação mesmo quando a conta não existe.
        dummy = "pbkdf2_sha256$600000$" + "00" * 16 + "$" + "00" * 32
        valida = verificar_senha(senha, conta["senha_hash"] if conta else dummy)
        if not conta or not valida or not conta["ativo"]:
            raise ErroApi(401, "NAO_AUTENTICADO", "E-mail ou senha incorretos.")
        token = secrets.token_urlsafe(32)
        expira = datetime.now(timezone.utc) + timedelta(hours=settings.sessao_horas)
        cur.execute("DELETE FROM sessao_tatuador WHERE expira_em <= now()")
        cur.execute("INSERT INTO sessao_tatuador(token_hash,id_tatuador,expira_em) VALUES (%s,%s,%s)",
                    (hash_token(token), conta["id"], expira))
    return {"access_token": token, "token_type": "bearer", "expira_em": expira, "tatuador": perfil(conta)}


def tatuador_atual(cred: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]) -> dict:
    if not cred or len(cred.credentials) > 200:
        raise ErroApi(401, "NAO_AUTENTICADO", "Entre no painel para continuar.")
    chave = hash_token(cred.credentials)
    with transacao() as conn, conn.cursor() as cur:
        cur.execute(CONTA + """ JOIN sessao_tatuador s ON s.id_tatuador = c.id_tatuador
                    WHERE s.token_hash = %s AND s.expira_em > now() AND c.ativo""", (chave,))
        conta = cur.fetchone()
    if not conta:
        raise ErroApi(401, "NAO_AUTENTICADO", "Sessão expirada. Entre novamente.")
    conta.pop("senha_hash", None)
    return {**conta, "token_hash": chave}


def encerrar_sessao(conta: dict) -> None:
    with transacao() as conn, conn.cursor() as cur:
        cur.execute("DELETE FROM sessao_tatuador WHERE token_hash = %s", (conta["token_hash"],))
