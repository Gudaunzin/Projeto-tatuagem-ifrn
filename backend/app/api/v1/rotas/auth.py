from collections import OrderedDict, deque
from threading import Lock
from time import monotonic

from fastapi import APIRouter, Depends, Request, Response
from pydantic import BaseModel, ConfigDict, Field

from app.core.config import Settings, get_settings
from app.core.erros import ErroApi
from app.core import seguranca

router = APIRouter(prefix="/auth", tags=["Privado · Autenticação"])


class Login(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: str = Field(min_length=3, max_length=254)
    # Não aplicar strip à senha.
    senha: str = Field(min_length=1, max_length=256)


_tentativas: OrderedDict[str, deque] = OrderedDict()
_lock = Lock()


def limitar(chave: str) -> None:
    """Limite local por IP; em produção aplique também no proxy/gateway."""
    agora = monotonic()
    with _lock:
        janela = _tentativas.setdefault(chave, deque())
        _tentativas.move_to_end(chave)
        while janela and agora - janela[0] >= 300:
            janela.popleft()
        if len(janela) >= 10:
            raise ErroApi(429, "MUITAS_REQUISICOES", "Muitas tentativas. Aguarde alguns minutos.")
        janela.append(agora)
        while len(_tentativas) > 10000:
            _tentativas.popitem(last=False)


@router.post("/login")
def login(dados: Login, request: Request, response: Response, settings: Settings = Depends(get_settings)):
    limitar(request.client.host if request.client else "desconhecido")
    response.headers["Cache-Control"] = "no-store"
    return seguranca.iniciar_sessao(dados.email.strip(), dados.senha, settings)


@router.get("/me")
def me(response: Response, conta: dict = Depends(seguranca.tatuador_atual)):
    response.headers["Cache-Control"] = "no-store"
    return seguranca.perfil(conta)


@router.post("/logout", status_code=204)
def logout(conta: dict = Depends(seguranca.tatuador_atual)):
    seguranca.encerrar_sessao(conta)
    return Response(status_code=204)
