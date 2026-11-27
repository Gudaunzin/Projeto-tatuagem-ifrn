# Newgate Tattoo's — Plataforma de Agendamento

Sistema web de agendamento para estúdios de tatuagem. A plataforma permite que clientes conheçam os artistas, visualizem seus trabalhos e enviem solicitações de agendamento, enquanto os tatuadores gerenciam pedidos, clientes e horários por meio de um painel administrativo. A comunicação e as atualizações são realizadas pelo WhatsApp.

## Integrantes

| Nome |
|---|
| Wygna Vitória |
| João Marcos |
| Luiz José |
| Julia Fernandes |

## Trilha escolhida

**Agendamento**

## O problema real

Em muitos estúdios de tatuagem, os agendamentos são realizados por mensagens no Instagram e no WhatsApp pessoal dos tatuadores, o que pode gerar:

- **Pedidos perdidos:** solicitações se misturam com conversas pessoais e podem ser esquecidas.
- **Informações incompletas:** os clientes enviam detalhes aos poucos, dificultando o atendimento.
- **Agenda desorganizada:** falta de centralização dos horários, pedidos pendentes e confirmados.
- **Falta de histórico:** dificuldade em consultar informações, referências e acordos anteriores.
- **Faltas e atrasos:** ausência de lembretes facilita o esquecimento das sessões.
- **Autorização de menores:** falta de um processo organizado para conferência dos documentos dos responsáveis.
- **Exposição do tatuador:** utilização do número pessoal para atendimento constante.

## A solução

A plataforma reúne três partes principais:

1. **Site do cliente:** apresenta os tatuadores, seus trabalhos e um formulário de agendamento com validação, envio de referências e solicitação de autorização para menores de idade.
2. **Painel do tatuador:** centraliza pedidos, calendário, clientes, conversas e portfólio, permitindo aprovar, recusar, solicitar informações ou sugerir novas datas.
3. **WhatsApp:** permite enviar confirmações, atualizações, lembretes e mensagens. A IA auxilia com resumos e sugestões de respostas, mas as decisões são tomadas pelo tatuador.

## Telas principais

| Tela | Descrição |
|---|---|
| **Login** | Acesso ao painel, recuperação de senha e opção de código pelo WhatsApp. |
| **Listagem** | Visualização e filtragem de agendamentos, além do gerenciamento do portfólio. |
| **Detalhe** | Dados do cliente e do pedido, referências, resumo da IA, histórico e ações de atendimento. |
| **Cadastro** | Solicitação de agendamento e cadastro de novos trabalhos. |

O protótipo também inclui página inicial, galeria, perfil dos tatuadores, dashboard, conversas, calendário e clientes.

## Modelagem do banco de dados

A modelagem do banco de dados foi desenvolvida para organizar as informações necessárias ao funcionamento do sistema, utilizando entidades, atributos, chaves primárias e chaves estrangeiras para identificar registros e estabelecer relacionamentos entre as tabelas.

Entre as principais entidades estão **Cliente, Tatuador, Agendamento, Estilo e Mensagem**. A entidade Agendamento conecta informações como o cliente, o tatuador escolhido, o estilo e o local do corpo.

Também existem entidades para armazenar referências enviadas pelos clientes, autorizações de menores de idade, conversas, trabalhos do portfólio e notificações do painel administrativo.

Os relacionamentos permitem conectar os dados sem repetições desnecessárias, contribuindo para uma estrutura organizada e facilitando o gerenciamento das informações e das funcionalidades do sistema.

<img width="1600" height="1154" alt="WhatsApp Image 2026-11-27 at 09 58 22" src="https://github.com/user-attachments/assets/84efd229-a700-4a80-ba55-ba9315fdf84a" />

## Fluxo principal

1. O cliente acessa o site, visualiza os trabalhos e escolhe um tatuador.
2. Preenche o formulário de agendamento, incluindo a autorização do responsável, quando necessário.
3. O sistema registra o pedido, gera um protocolo e envia a confirmação pelo WhatsApp.
4. O pedido aparece no painel do tatuador com o status **Nova**.
5. O tatuador analisa e aprova, sugere outra data, solicita informações ou recusa.
6. O cliente recebe a atualização pelo WhatsApp.
7. Após a confirmação, são programados lembretes para o cliente e o tatuador.

## Status do projeto

- [x] Protótipo navegável (`newgate-prototipo.html`)
- [x] Guia de estilo visual e identidade (PDF e imagens)
- [ ] Back-end e banco de dados
- [ ] Integração real com a API do WhatsApp Business

## Telas
- **Inicio**
<img width="1320" height="723" alt="image" src="https://github.com/user-attachments/assets/c59b1a6b-a938-4cd1-92f2-2e6fb52bf249" />
<img width="1917" height="729" alt="image" src="https://github.com/user-attachments/assets/a72376eb-83d5-45fe-930d-33dc5f00d4e2" />
<img width="1131" height="711" alt="image" src="https://github.com/user-attachments/assets/5476d256-3494-4453-8133-814af347f08e" />

- **Login**
<img width="1919" height="911" alt="image" src="https://github.com/user-attachments/assets/2db15ed4-cc21-4b28-9b1d-5fe4b0cde053" />

- **Tela inicial do Tatuador**
<img width="1900" height="908" alt="image" src="https://github.com/user-attachments/assets/2cce2ce7-35e3-4fb9-9564-8e2eba115dfe" />

## Como abrir o protótipo

Abra o arquivo `newgate-prototipo.html` em qualquer navegador.

Para acessar o painel de demonstração:

- **E-mail:** `pedro@newgate.com`
- **Senha:** `newgate`
