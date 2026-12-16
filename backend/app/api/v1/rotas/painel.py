from datetime import date
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from urllib.parse import quote

from fastapi.responses import Response
from pydantic import BaseModel

from app.core.config import Settings, get_settings
from app.core.erros import ErroApi
from app.core.seguranca import tatuador_atual
from app.core.tempo import agora_no_estudio
from app.db.conexao import transacao
from app.models.agendamento import StatusAgendamento
from app.repositories import painel_repo
from app.services import painel_service
from app.storage.local import get_armazenamento

router = APIRouter(prefix="/painel", tags=["Privado · Painel"])
Conta = Annotated[dict, Depends(tatuador_atual)]


class AlteracaoStatus(BaseModel):
    status: StatusAgendamento


@router.get("/resumo")
def resumo(conta: Conta, settings: Settings = Depends(get_settings)):
    with transacao() as conn:
        return painel_repo.resumo(conn,conta["id"],agora_no_estudio(settings).date(),settings.fuso_estudio)


@router.get("/agendamentos")
def agendamentos(conta: Conta, status: StatusAgendamento | None = None,
                  inicio: date | None = None, fim: date | None = None,
                  busca: str | None = Query(None,max_length=120),
                  pagina: int = Query(1,ge=1,le=10000),
                  limite: int = Query(25,ge=1,le=100), agenda: bool = False):
    if inicio and fim and inicio > fim:
        raise ErroApi(422,"VALIDACAO","O início deve ser anterior ao fim.")
    with transacao() as conn:
        return painel_repo.listar(conn,conta["id"],status=status.value if status else None,inicio=inicio,
                                  fim=fim,busca=busca,pagina=pagina,limite=limite,agenda=agenda)


@router.get("/agendamentos/{id_agendamento}")
def detalhe(id_agendamento: int, conta: Conta):
    return painel_service.detalhe(conta["id"],id_agendamento)


@router.patch("/agendamentos/{id_agendamento}/status")
def alterar_status(id_agendamento: int, dados: AlteracaoStatus, conta: Conta,
                   settings: Settings = Depends(get_settings)):
    return painel_service.mudar_status(conta["id"],id_agendamento,dados.status,agora_no_estudio(settings))


@router.get("/agendamentos/{id_agendamento}/arquivos/{id_arquivo}")
def baixar_arquivo(id_agendamento: int, id_arquivo: int, conta: Conta,
                   armazenamento = Depends(get_armazenamento)):
    with transacao() as conn:
        item = painel_repo.arquivo(conn,conta["id"],id_agendamento,id_arquivo)
    if not item:
        raise ErroApi(404,"NAO_ENCONTRADO","Arquivo não encontrado.")
    conteudo = armazenamento.ler(item["chave_armazenamento"])
    if conteudo is None:
        raise ErroApi(404,"NAO_ENCONTRADO","Arquivo não encontrado.")
    return Response(conteudo,media_type=item["mime_type"],
                    headers={"Content-Disposition":f"attachment; filename*=UTF-8''{quote(item['nome_original'])}",
                             "Cache-Control":"no-store","X-Content-Type-Options":"nosniff"})