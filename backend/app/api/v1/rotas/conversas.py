from typing import Literal, Annotated
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, ConfigDict, Field

from app.core.config import Settings, get_settings
from app.core.seguranca import tatuador_atual
from app.services.chatwoot_service import Chatwoot

router = APIRouter(prefix="/conversas",tags=["Privado · Chatwoot"])


def gateway(conta: dict = Depends(tatuador_atual), settings: Settings = Depends(get_settings)):
    return Chatwoot(settings,conta)


Gateway = Annotated[Chatwoot,Depends(gateway)]


class Mensagem(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True,extra="forbid")
    conteudo: str = Field(min_length=1,max_length=4000)


@router.get("")
def listar(chat: Gateway, pagina: int = Query(1,ge=1,le=1000),
           status: Literal["all","open","resolved","pending","snoozed"]="all"):
    return chat.listar(pagina,status)


@router.get("/{conversa_id}/mensagens")
def mensagens(conversa_id: int, chat: Gateway, antes: int | None = Query(None,gt=0)):
    return chat.mensagens(conversa_id,antes)


@router.post("/{conversa_id}/mensagens", status_code=201)
def enviar(conversa_id: int,dados: Mensagem,chat: Gateway):
    return chat.enviar(conversa_id,dados.conteudo)
