import os
import shutil
from datetime import date
from typing import List, Optional
import psycopg2
from psycopg2.extras import RealDictCursor
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Newgate Tattoo API")

# Libera o React (porta 5173) para conversar com o FastAPI (porta 8000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ⚠️ ALTERE AQUI COM OS DADOS DO SEU POSTGRESQL (OS MESMOS DO DBEAVER)
DB_CONFIG = {
    "host": "localhost",
    "port": "5432",
    "dbname": "postgres",      # Nome do banco no DBeaver
    "user": "postgres",        # Seu usuário do Postgres
    "password": "postgres",   # Sua senha do Postgres
}

# Cria pastas locais para salvar as imagens enviadas
os.makedirs("uploads/ref", exist_ok=True)
os.makedirs("uploads/docs", exist_ok=True)


def get_conn():
    conn = psycopg2.connect(**DB_CONFIG, cursor_factory=RealDictCursor)
    # Garante que todas as consultas usem o schema 'newgate' criado no seu SQL
    with conn.cursor() as cur:
        cur.execute("SET search_path TO newgate;")
    return conn


# 1. ROTA PARA LISTAR TATUADORES
@app.get("/tatuadores")
def listar_tatuadores():
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT id_tatuador, nome, especialidades, foto FROM tatuador ORDER BY nome;")
            return cur.fetchall()
    finally:
        conn.close()


# 2. ROTA PARA LISTAR ESTILOS
@app.get("/estilos")
def listar_estilos():
    conn = get_conn()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT id_estilo, nome FROM estilo ORDER BY nome;")
            return cur.fetchall()
    finally:
        conn.close()


# 3. ROTA PARA CRIAR AGENDAMENTO (CLIENTE + AGENDAMENTO + REFERÊNCIAS + RESPONSÁVEL)
@app.post("/agendamentos")
async def criar_agendamento(
    nome: str = Form(...),
    data_nascimento: date = Form(...),
    whatsapp: str = Form(...),
    id_tatuador: str = Form(...),
    id_estilo: str = Form(...),
    local_corpo: str = Form(...),
    descricao_ideia: str = Form(...),
    periodo: str = Form(...),
    data_preferida: Optional[date] = Form(None),
    nome_responsavel: Optional[str] = Form(None),
    referencias: List[UploadFile] = File(default=[]),
    arquivo_documento: Optional[UploadFile] = File(None),
):
    if len(referencias) > 5:
        raise HTTPException(status_code=400, detail="Máximo de 5 imagens de referência permitido.")

    conn = get_conn()
    try:
        with conn.cursor() as cur:
            # Passo A: Insere o cliente e pega o id_cliente gerado
            cur.execute(
                """
                INSERT INTO cliente (nome, data_nascimento, whatsapp)
                VALUES (%s, %s, %s)
                RETURNING id_cliente;
                """,
                (nome, data_nascimento, whatsapp),
            )
            id_cliente = cur.fetchone()["id_cliente"]

            # Passo B: Insere o agendamento e pega o id_agendamento gerado
            cur.execute(
                """
                INSERT INTO agendamento (
                    id_cliente, id_tatuador, id_estilo, descricao_ideia,
                    local_corpo, data_preferida, periodo
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                RETURNING id_agendamento;
                """,
                (id_cliente, id_tatuador, id_estilo, descricao_ideia, local_corpo, data_preferida, periodo),
            )
            id_agendamento = cur.fetchone()["id_agendamento"]

            # Passo C: Salva cada imagem de referência na pasta e registra o caminho no banco
            for arquivo in referencias:
                if arquivo.filename:
                    caminho = f"uploads/ref/{id_agendamento}_{arquivo.filename}"
                    with open(caminho, "wb") as buffer:
                        shutil.copyfileobj(arquivo.file, buffer)

                    cur.execute(
                        "INSERT INTO referencia (id_agendamento, caminho_arquivo) VALUES (%s, %s);",
                        (id_agendamento, f"/{caminho}"),
                    )

            # Passo D: Se informou responsável (menor de 18 anos), salva na tabela responsavel
            if nome_responsavel:
                caminho_doc = None
                if arquivo_documento and arquivo_documento.filename:
                    caminho_doc = f"uploads/docs/{id_agendamento}_{arquivo_documento.filename}"
                    with open(caminho_doc, "wb") as buffer:
                        shutil.copyfileobj(arquivo_documento.file, buffer)
                    caminho_doc = f"/{caminho_doc}"

                cur.execute(
                    """
                    INSERT INTO responsavel (id_agendamento, nome, arquivo_documento)
                    VALUES (%s, %s, %s);
                    """,
                    (id_agendamento, nome_responsavel, caminho_doc),
                )

            conn.commit()
            return {"mensagem": "Agendamento criado com sucesso!", "id_agendamento": str(id_agendamento)}

    except Exception as e:
        conn.rollback()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        conn.close()