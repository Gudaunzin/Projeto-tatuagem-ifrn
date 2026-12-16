"""Gateway da Application API. O token nunca chega ao navegador.
Cada chamada verifica inbox e agente do tatuador, inclusive acesso por ID.
"""
from urllib.parse import urlsplit
import httpx

from app.core.config import Settings
from app.core.erros import ErroApi


class Chatwoot:
    def __init__(self, settings: Settings, conta: dict):
        self.agente = conta.get("chatwoot_agente_id")
        self.inbox = conta.get("chatwoot_inbox_id")
        self.token = settings.chatwoot_agent_tokens.get(str(self.agente)) or settings.chatwoot_api_token
        self.individual = bool(settings.chatwoot_agent_tokens.get(str(self.agente)))
        url = urlsplit(settings.chatwoot_url)
        if not self.agente or not self.inbox or not self.token:
            raise ErroApi(503,"CHATWOOT_NAO_CONFIGURADO","Configure o agente, inbox e token do Chatwoot.")
        if not url.hostname or url.scheme not in ("http","https") or url.username or url.password or url.query or url.fragment:
            raise ErroApi(503,"CHATWOOT_NAO_CONFIGURADO","URL do Chatwoot inválida.")
        if settings.em_producao and url.scheme != "https":
            raise ErroApi(503,"CHATWOOT_NAO_CONFIGURADO","Use HTTPS para conectar ao Chatwoot em produção.")
        self.base = settings.chatwoot_url.rstrip("/") + f"/api/v1/accounts/{settings.chatwoot_account_id}/conversations"

    def request(self, method, path="", **kwargs):
        try:
            with httpx.Client(timeout=10, follow_redirects=False) as client:
                response = client.request(method,self.base+path,
                    headers={"api_access_token": self.token, "Authorization": "Bearer " + self.token, "Accept":"application/json"},**kwargs)
            if response.status_code == 404:
                raise ErroApi(404,"NAO_ENCONTRADO","Conversa não encontrada.")
            response.raise_for_status()
            return response.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise ErroApi(502,"FALHA_INTEGRACAO","Não foi possível comunicar com o Chatwoot.") from exc

    def autorizada(self, conversa):
        meta = conversa.get("meta") or {}
        agente = (meta.get("assignee") or {}).get("id")
        return str(conversa.get("inbox_id")) == str(self.inbox) and str(agente) == str(self.agente)

    @staticmethod
    def conversa_publica(conversa):
        meta = conversa.get("meta") or {}
        contato = meta.get("sender") or {}
        ultima = conversa.get("last_non_activity_message") or {}
        if ultima.get("private"):
            ultima = {}
        return {"id":conversa["id"], "nome":contato.get("name") or "Contato",
                "status":conversa.get("status"), "nao_lidas":conversa.get("unread_count",0),
                "ultima_mensagem":ultima.get("content") or "",
                "atualizado_em":conversa.get("last_activity_at") or conversa.get("timestamp"),
                "pode_responder":conversa.get("can_reply",False)}

    def listar(self, pagina, status):
        resposta = self.request("GET",params={"assignee_type":"me" if self.individual else "assigned",
            "inbox_id": self.inbox,"status":status,"page":pagina})
        dados = resposta.get("data", {})
        linhas = dados.get("payload",[])
        return {"itens":[self.conversa_publica(c) for c in linhas if self.autorizada(c)],
                "pagina":pagina,"tem_mais":bool(linhas)}

    def detalhe(self, conversa_id):
        c = self.request("GET",f"/{conversa_id}")
        if not self.autorizada(c):
            raise ErroApi(404,"NAO_ENCONTRADO","Conversa não encontrada.")
        return c

    @staticmethod
    def mensagem_publica(m):
        # Não repassa metadados, tokens de agentes, URLs de anexos ou notas privadas.
        return {"id":m["id"], "conteudo":m.get("content") or "",
                "tipo":"enviada" if m.get("message_type") in (1,"outgoing") else "recebida",
                "criado_em":m.get("created_at"),"status":m.get("status"),
                "tem_anexo":bool(m.get("attachments") or m.get("attachment"))}

    def mensagens(self, conversa_id, antes=None):
        c = self.detalhe(conversa_id)
        r = self.request("GET",f"/{conversa_id}/messages",params={"before":antes} if antes else {})
        todas = r.get("payload",[])
        msgs = [self.mensagem_publica(m) for m in todas if not m.get("private") and
                m.get("message_type") in (0,1,"incoming","outgoing")]
        return {"conversa":self.conversa_publica(c),"mensagens":sorted(msgs,key=lambda m:m["id"]),
                "antes":min((m["id"] for m in todas),default=None),"tem_mais":len(todas)>=20}

    def enviar(self, conversa_id, texto):
        c = self.detalhe(conversa_id)
        if not c.get("can_reply"):
            raise ErroApi(409,"CONFLITO","O canal não permite uma resposta de texto agora.")
        m = self.request("POST",f"/{conversa_id}/messages",
                         json={"content":texto,"message_type":"outgoing","private":False,"content_type":"text"})
        return self.mensagem_publica(m)
