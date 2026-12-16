from datetime import datetime, timedelta, date, time, timezone
from contextlib import contextmanager

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.core.erros import ErroApi
from app.core.seguranca import hash_senha, verificar_senha, hash_token, tatuador_atual
from app.main import app
from app.models.agendamento import StatusAgendamento
from app.services import painel_service
from app.services.chatwoot_service import Chatwoot

cliente = TestClient(app, raise_server_exceptions=False)


def test_senha_e_token():
    a = hash_senha("uma-senha-local-forte")
    b = hash_senha("uma-senha-local-forte")
    assert a != b
    assert verificar_senha("uma-senha-local-forte", a)
    assert not verificar_senha("outra-senha", a)
    assert not verificar_senha("uma-senha-local-forte", "hash inválido")
    assert len(hash_token("token")) == 64


@pytest.mark.parametrize("path", ["/auth/me", "/painel/resumo", "/painel/agendamentos",
                                  "/painel/agendamentos/3", "/conversas", "/conversas/42/mensagens"])
def test_rotas_protegidas(path):
    assert cliente.get("/api/v1"+path).status_code == 401


def test_id_de_outro_tatuador_nao_acessa(monkeypatch):
    @contextmanager
    def fake_transacao():
        yield object()
    monkeypatch.setattr(painel_service,"transacao",fake_transacao)
    monkeypatch.setattr(painel_service.painel_repo,"detalhe",lambda conn,tid,aid,travar: None)
    app.dependency_overrides[tatuador_atual] = lambda: {"id": 1}
    try:
        assert cliente.get("/api/v1/painel/agendamentos/99").status_code == 404
        r=cliente.patch("/api/v1/painel/agendamentos/99/status",json={"status":"confirmado"})
        assert r.status_code==404
    finally:
        app.dependency_overrides.clear()


def test_status_nao_reabre_cancelamento(monkeypatch):
    @contextmanager
    def fake_transacao():
        yield object()
    monkeypatch.setattr(painel_service,"transacao",fake_transacao)
    monkeypatch.setattr(painel_service.painel_repo,"detalhe",
                        lambda conn,tid,aid,travar: {"status":"cancelado","data":date.today()+timedelta(days=1),"horario":time(12)})
    with pytest.raises(ErroApi) as erro:
        painel_service.mudar_status(1,2,StatusAgendamento.CONFIRMADO,datetime.now(timezone.utc))
    assert erro.value.status == 409


def chat():
    settings=Settings(database_url="postgresql://fake",chatwoot_api_token="token-teste")
    return Chatwoot(settings,{"chatwoot_agente_id":7,"chatwoot_inbox_id":1})


def conversa(id, agente=7, inbox=1, reply=True):
    return {"id":id,"inbox_id":inbox,"can_reply":reply,"status":"open","unread_count":1,
            "meta":{"sender":{"name":"Cliente"},"assignee":{"id":agente,"access_token":"SEGREDO"}}}


def test_chatwoot_lista_filtra_sem_vazar_token(monkeypatch):
    gateway=chat()
    monkeypatch.setattr(gateway,"request",lambda *a,**k: {"data":{"payload":[conversa(1),conversa(2,8),conversa(3,7,2)]}})
    r=gateway.listar(1,"all")
    assert [c["id"] for c in r["itens"]] == [1]
    assert "SEGREDO" not in str(r)


def test_chatwoot_bloqueia_conversa_alheia(monkeypatch):
    gateway=chat()
    monkeypatch.setattr(gateway,"request",lambda *a,**k: conversa(2,8))
    for operacao in (lambda:gateway.mensagens(2),lambda:gateway.enviar(2,"Olá")):
        with pytest.raises(ErroApi) as erro: operacao()
        assert erro.value.status==404


def test_chatwoot_envia_e_remove_metadados(monkeypatch):
    gateway=chat()
    chamadas=[]
    def request(method,path,**kw):
        chamadas.append((method,path,kw))
        if method=="GET" and path=="/1": return conversa(1)
        if method=="GET": return {"payload":[{"id":2,"content":"privado","private":True,"message_type":1},{"id":1,"content":"Olá","message_type":0,"sender":{"access_token":"SEGREDO"}}]}
        return {"id":3,"content":kw["json"]["content"],"message_type":1,"status":"sent"}
    monkeypatch.setattr(gateway,"request",request)
    r=gateway.mensagens(1)
    assert [m["conteudo"] for m in r["mensagens"]]==["Olá"]
    assert "SEGREDO" not in str(r)
    assert gateway.enviar(1,"Resposta")["tipo"]=="enviada"
    assert chamadas[-1][2]["json"]["private"] is False
    assert chamadas[-1][2]["json"]["message_type"] == "outgoing"


def test_chatwoot_sem_configuracao():
    with pytest.raises(ErroApi) as erro:
        Chatwoot(Settings(database_url="postgresql://fake"),{"id":1})
    assert erro.value.status==503
