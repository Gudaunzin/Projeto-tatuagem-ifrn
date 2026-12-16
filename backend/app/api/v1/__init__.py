"""Junta as rotas da versão 1. Novas áreas (auth, painel do tatuador, arquivos,
conversas) entram aqui como novos arquivos em rotas/."""
from fastapi import APIRouter

from app.api.v1.rotas import agendamentos, tatuadores, auth, painel, conversas

router = APIRouter()
router.include_router(tatuadores.router)
router.include_router(agendamentos.router)

router.include_router(auth.router)
router.include_router(painel.router)
router.include_router(conversas.router)
