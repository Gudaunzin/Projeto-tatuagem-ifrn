-- Execute depois da migração 001. Não cria usuários ou senhas padrão.
BEGIN;
SET search_path TO newgate;

CREATE TABLE IF NOT EXISTS conta_tatuador (
    id_tatuador INTEGER PRIMARY KEY REFERENCES tatuador(id_tatuador) ON DELETE CASCADE,
    email TEXT NOT NULL,
    senha_hash TEXT NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    chatwoot_agente_id INTEGER CHECK (chatwoot_agente_id > 0),
    chatwoot_inbox_id INTEGER CHECK (chatwoot_inbox_id > 0)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_conta_tatuador_email ON conta_tatuador (LOWER(email));
CREATE UNIQUE INDEX IF NOT EXISTS uq_conta_tatuador_chatwoot_agente
    ON conta_tatuador (chatwoot_agente_id) WHERE chatwoot_agente_id IS NOT NULL;
CREATE TABLE IF NOT EXISTS sessao_tatuador (
    token_hash CHAR(64) PRIMARY KEY,
    id_tatuador INTEGER NOT NULL REFERENCES conta_tatuador(id_tatuador) ON DELETE CASCADE,
    expira_em TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_sessao_expiracao ON sessao_tatuador(expira_em);
CREATE INDEX IF NOT EXISTS ix_agendamento_painel ON agendamento(id_tatuador, criado_em DESC);
-- Garante que confirmações simultâneas não ocupem o mesmo horário.
-- Caso já existam duplicatas confirmadas, corrija-as antes de executar a migração.
CREATE UNIQUE INDEX IF NOT EXISTS uq_agendamento_confirmado
    ON agendamento(id_tatuador, data_preferida, horario)
    WHERE status = 'confirmado' AND horario IS NOT NULL;
COMMIT;
