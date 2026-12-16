import httpx
import pytest

from app.storage.supabase import ArmazenamentoSupabase


def criar(chave_secreta="sb_secret_teste"):
    guardados: dict[str, bytes] = {}
    pedidos = []

    def responder(req: httpx.Request) -> httpx.Response:
        pedidos.append(req)
        caminho = req.url.path.split("/object/agendamentos/", 1)[1]
        if req.method == "POST":
            guardados[caminho] = req.content
            return httpx.Response(200, json={"Key": caminho})
        if req.method == "GET":
            if caminho not in guardados:
                return httpx.Response(400, json={"error": "not_found"})
            return httpx.Response(200, content=guardados[caminho])
        guardados.pop(caminho, None)
        return httpx.Response(200, json=[])

    arm = ArmazenamentoSupabase("https://x.supabase.co/", chave_secreta, "agendamentos")
    arm.cliente = httpx.Client(headers=arm.cliente.headers, transport=httpx.MockTransport(responder))
    return arm, guardados, pedidos


def test_salvar_ler_remover():
    arm, guardados, pedidos = criar()
    chave = arm.salvar(b"\x89PNGdados", "referencia", "png")
    assert chave.startswith("referencia/") and chave.endswith(".png")
    assert pedidos[0].headers["content-type"] == "image/png"
    assert pedidos[0].headers["apikey"] == "sb_secret_teste"
    assert "authorization" not in pedidos[0].headers  # chave nova não é JWT
    assert arm.ler(chave) == b"\x89PNGdados"
    arm.remover(chave)
    assert arm.ler(chave) is None


def test_chave_jwt_vai_no_authorization():
    arm, _, pedidos = criar("eyJteste")
    arm.salvar(b"%PDF-", "autorizacao_responsavel", "pdf")
    assert pedidos[0].headers["authorization"] == "Bearer eyJteste"


def test_url_publica_e_chave_invalida():
    arm, _, _ = criar()
    assert arm.url_publica("perfil/1/a.jpg") == "https://x.supabase.co/storage/v1/object/public/agendamentos/perfil/1/a.jpg"
    with pytest.raises(ValueError):
        arm.ler("../segredo")