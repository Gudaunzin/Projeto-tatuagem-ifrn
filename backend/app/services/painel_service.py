from psycopg2.errors import UniqueViolation

from app.core.erros import ErroApi
from app.db.conexao import transacao
from app.models.agendamento import StatusAgendamento
from app.repositories import painel_repo, arquivo_repo

TRANSICOES = {
    "pendente": {StatusAgendamento.CONFIRMADO, StatusAgendamento.RECUSADO, StatusAgendamento.CANCELADO},
    "confirmado": {StatusAgendamento.CONCLUIDO, StatusAgendamento.CANCELADO},
}


def buscar(conn, tatuador_id, agendamento_id, travar=False):
    item = painel_repo.detalhe(conn,tatuador_id,agendamento_id,travar)
    if item is None:
        raise ErroApi(404,"NAO_ENCONTRADO","Agendamento não encontrado.")
    return item


def detalhe(tatuador_id, agendamento_id):
    with transacao() as conn:
        item = buscar(conn,tatuador_id,agendamento_id)
        item["arquivos"] = arquivo_repo.listar_por_agendamento(conn,agendamento_id)
        return item


def mudar_status(tatuador_id, agendamento_id, status, agora):
    try:
        with transacao() as conn:
            item = buscar(conn,tatuador_id,agendamento_id,True)
            if status == item["status"]:
                return item
            if status not in TRANSICOES.get(item["status"], set()):
                raise ErroApi(409,"CONFLITO","Alteração de status não permitida.")
            if status == StatusAgendamento.CONFIRMADO and (
                not item["horario"] or item["data"] < agora.date() or
                (item["data"] == agora.date() and item["horario"] <= agora.time().replace(tzinfo=None))
            ):
                raise ErroApi(409,"CONFLITO","Não é possível confirmar um horário passado ou ausente.")
            painel_repo.alterar(conn,tatuador_id,agendamento_id,status)
            return buscar(conn,tatuador_id,agendamento_id)
    except UniqueViolation as exc:
        raise ErroApi(409,"CONFLITO","Já existe uma sessão confirmada nesse horário.") from exc
