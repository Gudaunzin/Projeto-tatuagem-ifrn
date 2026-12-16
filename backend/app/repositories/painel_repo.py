"""Todas as consultas do painel têm escopo do tatuador autenticado."""
from datetime import date, timedelta

from app.models.agendamento import StatusAgendamento

SELECT = """SELECT a.id_agendamento AS id, a.id_cliente AS cliente_id, c.nome AS cliente,
                   c.whatsapp, c.data_nascimento, a.data_preferida AS data, a.horario,
                   a.descricao_ideia AS descricao, a.status, a.criado_em
            FROM agendamento a JOIN cliente c ON c.id_cliente = a.id_cliente"""


def listar(conn, tatuador_id, *, status=None, inicio=None, fim=None, busca=None, pagina=1, limite=25, agenda=False):
    filtros = ["a.id_tatuador = %s"]
    params = [tatuador_id]
    for sql, valor in (("a.status = %s", status), ("a.data_preferida >= %s", inicio),
                       ("a.data_preferida <= %s", fim)):
        if valor is not None:
            filtros.append(sql)
            params.append(valor)
    if busca:
        filtros.append("(c.nome ILIKE %s OR c.whatsapp ILIKE %s OR a.id_agendamento::text = %s)")
        params.extend([f"%{busca}%", f"%{busca}%", busca.lstrip("#")])
    ordem = "a.data_preferida, a.horario, a.id_agendamento" if agenda else "a.criado_em DESC, a.id_agendamento DESC"
    with conn.cursor() as cur:
        cur.execute(SELECT + " WHERE " + " AND ".join(filtros) +
                    f" ORDER BY {ordem} LIMIT %s OFFSET %s", (*params, limite + 1, (pagina - 1) * limite))
        linhas = cur.fetchall()
    return {"itens": linhas[:limite], "pagina": pagina, "tem_mais": len(linhas) > limite}


def detalhe(conn, tatuador_id, id_agendamento, travar=False):
    with conn.cursor() as cur:
        cur.execute(SELECT + " WHERE a.id_tatuador=%s AND a.id_agendamento=%s" +
                    (" FOR UPDATE OF a" if travar else ""), (tatuador_id, id_agendamento))
        return cur.fetchone()


def alterar(conn, tatuador_id, id_agendamento, status: StatusAgendamento):
    with conn.cursor() as cur:
        cur.execute("UPDATE agendamento SET status=%s WHERE id_tatuador=%s AND id_agendamento=%s",
                    (status.value, tatuador_id, id_agendamento))


def resumo(conn, tatuador_id: int, hoje: date, fuso: str):
    mes = hoje.replace(day=1)
    proximo = (mes + timedelta(days=32)).replace(day=1)
    semana = hoje - timedelta(days=hoje.weekday())
    primeira = semana - timedelta(weeks=7)
    with conn.cursor() as cur:
        cur.execute("""SELECT
            COUNT(*) FILTER (WHERE (criado_em AT TIME ZONE %s)::date >= %s AND
                                  (criado_em AT TIME ZONE %s)::date < %s) AS pedidos_mes,
            COUNT(*) FILTER (WHERE status='pendente') AS pendentes,
            COUNT(*) FILTER (WHERE status='confirmado' AND data_preferida >= %s AND data_preferida < %s) AS confirmados_mes,
            COUNT(*) FILTER (WHERE status='confirmado' AND data_preferida=%s) AS hoje
            FROM agendamento WHERE id_tatuador=%s""",
            (fuso, mes, fuso, proximo, mes, proximo, hoje, tatuador_id))
        indicadores = cur.fetchone()
        cur.execute("""SELECT date_trunc('week', criado_em AT TIME ZONE %s)::date AS semana, COUNT(*) AS total
            FROM agendamento WHERE id_tatuador=%s AND (criado_em AT TIME ZONE %s)::date >= %s
            GROUP BY 1 ORDER BY 1""", (fuso,tatuador_id,fuso,primeira))
        por_semana = {l["semana"]: l["total"] for l in cur.fetchall()}
    indicadores["semanas"] = [{"data": primeira+timedelta(weeks=i),
                              "total": por_semana.get(primeira+timedelta(weeks=i),0)} for i in range(8)]
    indicadores["recentes"] = listar(conn,tatuador_id,limite=5)["itens"]
    indicadores["proximos"] = listar(conn,tatuador_id,status="confirmado",inicio=hoje,limite=5,agenda=True)["itens"]
    return indicadores


def arquivo(conn, tatuador_id, id_agendamento, id_arquivo):
    with conn.cursor() as cur:
        cur.execute("""SELECT f.nome_original, f.mime_type, f.chave_armazenamento FROM arquivo f
            JOIN agendamento a ON a.id_agendamento=f.id_agendamento
            WHERE a.id_tatuador=%s AND a.id_agendamento=%s AND f.id_arquivo=%s""",
            (tatuador_id,id_agendamento,id_arquivo))
        return cur.fetchone()
