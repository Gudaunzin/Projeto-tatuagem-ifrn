# Newgate Tattoo — área do tatuador

A branch de desenvolvimento mantém o site público React e a API FastAPI do contrato v1.
O login e painel são privados; o cliente continua sem cadastro.

## Preparação

1. Use o banco PostgreSQL do projeto com as tabelas originais do schema `newgate`. Esta implementação segue o contrato existente: identificadores inteiros.
2. Dentro de `backend`, crie um ambiente virtual, instale `pip install -r requirements.txt` e copie `.env.example` para `.env`. Preencha DATABASE_URL.
3. Aplique, na ordem, as migrações `001_contrato_v1_arquivos.sql` e `002_painel_tatuador.sql` pelo DBeaver ou psql. Elas não incluem as tabelas originais do banco. A 002 cria um índice único para impedir duas sessões confirmadas no mesmo horário: resolva duplicatas preexistentes antes de aplicá-la.
4. Cadastre a conta de um tatuador **já existente** no banco:

   ```bash
   python -m scripts.criar_conta --tatuador 1 --email artista@estudio.com
   ```

   A senha é solicitada de forma oculta; não há senha ou conta de demonstração automática. Rodar o comando com o mesmo ID redefine a senha e revoga sessões antigas.

5. Suba a API: `uvicorn app.main:app --reload`.
6. Em `frontend`: `npm ci` e `npm run dev`. Abra a página e escolha **Área do tatuador**, ou use `http://localhost:5173/#painel`. Se necessário, configure `VITE_API_URL=http://localhost:8000/api/v1` no arquivo `.env.local` do frontend.

## Banco no Supabase

1. Crie o projeto em supabase.com (região São Paulo, se possível) e anote a senha do banco.
2. Abra **SQL Editor → New query**, cole todo o arquivo `supabase/schema_completo.sql` e clique em **Run**.
   Ele cria o schema `newgate` com todas as tabelas (já inclui as migrações 001 e 002), a galeria `portfolio`,
   alguns estilos, um tatuador de exemplo e os dois buckets de imagem. Pode rodar de novo sem problema.
3. Em **Connect**, copie a string do **Session pooler** (porta 5432) para `DATABASE_URL` no `.env`.
4. Em **Project Settings → API Keys**, copie a **chave secreta** (`sb_secret_...` ou a antiga `service_role`)
   para `SUPABASE_SECRET_KEY`, preencha `SUPABASE_URL` e mude `ARMAZENAMENTO=supabase`.
   Essa chave só fica no `.env` do back-end: nunca no React nem no Git.
5. Crie a conta do tatuador normalmente: `python -m scripts.criar_conta --tatuador 1 --email ...`.

### Imagens

As imagens **não ficam dentro das tabelas**: o arquivo vai para o Supabase Storage e o banco guarda só o endereço.

| O quê | Bucket | Coluna no banco | Quem envia |
|---|---|---|---|
| Foto de perfil do tatuador | `tatuadores` (público) | `tatuador.foto` (URL) | script ou painel do Supabase |
| Galeria / portfólio | `tatuadores` (público) | `portfolio.url` | script ou painel do Supabase |
| Referências do cliente | `agendamentos` (privado) | `arquivo.chave_armazenamento` | formulário do site (automático) |
| Autorização do responsável | `agendamentos` (privado) | `arquivo.chave_armazenamento` | formulário do site (automático) |

Pelo script (valida a imagem, envia e atualiza o banco):

```bash
python -m scripts.enviar_imagem --tatuador 1 --arquivo foto.jpg
python -m scripts.enviar_imagem --tatuador 1 --arquivo trampo.png --portfolio --legenda "Rosa fineline" --estilo 1
```

Pelo painel do Supabase: **Storage → tatuadores → Upload file**, clique no arquivo → **Get URL** e cole a URL
na coluna `foto` do tatuador em **Table Editor** (escolha o schema `newgate`).

## Configurar Chatwoot

É necessária uma instalação Chatwoot funcionando com um canal WhatsApp Business configurado, conta e inbox existentes e um agente cadastrado para cada tatuador. A integração usa a [Application API oficial](https://developers.chatwoot.com/api-reference/conversations/conversations-list).

No `backend/.env` (não envie esse arquivo ao Git):

```dotenv
CHATWOOT_URL=http://localhost:3000
CHATWOOT_ACCOUNT_ID=2
CHATWOOT_AGENT_TOKENS={"7":"TOKEN_DO_AGENTE_7"}
```

Os números são exemplos: use os IDs da sua instância. Prefira um token individual por agente, obtido nas configurações do perfil do Chatwoot, e associe o ID do agente e da caixa de entrada ao tatuador:

```bash
python -m scripts.criar_conta --tatuador 1 --email artista@estudio.com --chatwoot-agente 7 --chatwoot-inbox 1
```

O comando também define a senha novamente. Se estiver testando com um único token de serviço, use `CHATWOOT_API_TOKEN`; o gateway ainda restringe a leitura e envio ao agente e inbox associados, mas mensagens serão atribuídas pelo Chatwoot ao titular desse token. Não use token de administrador desnecessariamente.

Atribua conversas ao agente no Chatwoot. No painel aparecem somente as conversas daquele agente/caixa; mensagens são atualizadas por polling e podem ser respondidas pelo site. Nenhum token Chatwoot é enviado para o navegador. O backend trata a indisponibilidade do Chatwoot sem impedir o uso da agenda local.

**WhatsApp:** o envio depende de o canal estar conectado e permitir resposta livre; templates, criação automática de conversas, lembretes e notificações automáticas de alterações do agendamento ainda não foram implementados. Anexos de conversas ficam disponíveis no Chatwoot, não são baixados pelo painel. O painel permite baixar os arquivos do formulário original de modo autenticado.

## Rotas privadas (Bearer, prefixo /api/v1)

| Método | Rota | O que faz |
|---|---|---|
| POST | /auth/login | Autenticação por e-mail e senha |
| GET | /auth/me | Perfil da sessão |
| POST | /auth/logout | Revoga a sessão |
| GET | /painel/resumo | Indicadores reais, pedidos recentes e próximos atendimentos |
| GET | /painel/agendamentos | Lista paginada, busca, filtro, intervalo de datas |
| GET | /painel/agendamentos/{id} | Detalhes e arquivos |
| PATCH | /painel/agendamentos/{id}/status | Aprovar, recusar, cancelar ou concluir |
| GET | /painel/agendamentos/{id}/arquivos/{id_arquivo} | Download privado |
| GET | /conversas | Conversas atribuídas no Chatwoot |
| GET | /conversas/{id}/mensagens | Histórico textual paginado |
| POST | /conversas/{id}/mensagens | Responde em texto via Chatwoot |

O painel não altera o contrato público de agendamentos. Uma nova conta é vinculada a um tatuador e todas as consultas privadas são filtradas por esse ID. Senhas usam PBKDF2 com salt; tokens aleatórios são armazenados como hash e expiram. Use HTTPS em produção, proxy com limitação de login, backups e permissões mínimas de banco/Chatwoot.

## Testes

```bash
cd backend
python -m pytest -q
cd ../frontend
npm run lint
npm run build
```

Os testes usam banco e Chatwoot simulados; para aceitar a integração, execute um teste com a instância real, agentes e conta de teste e uma conversa de WhatsApp autorizada.