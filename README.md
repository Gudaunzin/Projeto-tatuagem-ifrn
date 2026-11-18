# Newgate Tattoo's — Plataforma de Agendamento

Sistema web de agendamento para estúdios de tatuagem. O cliente conhece os artistas, vê os trabalhos e envia sua solicitação pelo site. O tatuador analisa e organiza tudo num painel próprio. Toda a comunicação acontece pelo WhatsApp.

## Integrantes

| Nome            |
| --------------- |
| Wygna Vitória   |
| João Marcos     |
| Luiz José       |
| Julia Fernandes |

## Trilha escolhida

**Agendamento**

## O problema real

Em muitos estúdios de tatuagem, o agendamento ainda acontece por mensagens soltas no Instagram e no WhatsApp pessoal do tatuador. Na prática, isso gera:

- **Pedidos perdidos.** As solicitações se misturam com conversas pessoais e acabam esquecidas ou respondidas tarde.
- **Informação incompleta.** O cliente manda a ideia aos poucos (estilo, local do corpo, tamanho, referências) e o tatuador precisa perguntar tudo de novo.
- **Agenda desorganizada.** Não há uma visão única de quais horários estão confirmados, pendentes ou livres, principalmente quando o estúdio tem mais de um artista.
- **Falta de histórico.** Não fica registrado o que cada cliente já fez, quais referências enviou ou o que foi combinado.
- **Faltas e atrasos.** Sem lembretes automáticos, o cliente esquece a sessão e o horário fica vazio.
- **Risco com menores de idade.** A autorização do responsável é pedida de forma informal, sem um processo claro de conferência dos documentos.
- **Exposição do tatuador.** O artista precisa usar o número pessoal para atender clientes a qualquer hora.

## A solução

A plataforma divide o trabalho entre três partes conectadas:

1. **Site (cliente):** galeria de trabalhos, perfil de cada tatuador e um formulário de agendamento em etapas, com validação, envio de referências e uma etapa extra de autorização do responsável quando o cliente é menor de idade.
2. **Painel (tatuador):** pedidos centralizados com status, detalhe completo de cada solicitação, calendário, clientes, conversas e portfólio. Nenhum agendamento é confirmado automaticamente: o tatuador aprova, sugere outra data, pede mais informações ou recusa.
3. **WhatsApp (comunicação):** confirmação de recebimento, atualizações de status, lembretes antes da sessão e conversa pelo número do estúdio. Uma IA resume os pedidos e sugere respostas, mas a decisão final é sempre do tatuador.

## Telas principais

| Tela         | Descrição                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| **Login**    | Acesso do tatuador ao painel, com validação, recuperação de senha e opção de código pelo WhatsApp.                         |
| **Listagem** | Agendamentos com filtros por status, tatuador e busca, e portfólio de trabalhos.                                           |
| **Detalhe**  | Dados do cliente e do pedido, referências, resumo da IA, linha do tempo e ações com prévia da mensagem enviada ao cliente. |
| **Cadastro** | Solicitação de agendamento pelo cliente e cadastro de novos trabalhos no portfólio.                                        |

Também fazem parte do protótipo: página inicial, galeria, perfil do tatuador, dashboard, conversas, calendário e clientes.

## Fluxo principal

1. O cliente acessa o site, conhece os trabalhos e escolhe o tatuador.
2. Preenche o formulário (com a etapa do responsável, se for menor) e envia.
3. O sistema registra o pedido, gera um protocolo e envia a confirmação no WhatsApp.
4. O pedido aparece no painel como **Nova**.
5. O tatuador analisa e aprova, sugere outra data, pede informações ou recusa.
6. O cliente recebe a atualização pelo WhatsApp.
7. Se confirmado, o sistema agenda lembretes para o cliente e o tatuador.

## Status do projeto

- [x] Protótipo navegável (`newgate-prototipo.html`)
- [x] Guia de estilo visual e identidade (PDF + imagens)
- [ ] Back-end e banco de dados
- [ ] Integração real com a API do WhatsApp Business

## Como abrir o protótipo

Abra o arquivo `newgate-prototipo.html` em qualquer navegador. Para entrar no painel, use o acesso de demonstração:

- **E-mail:** [pedro@newgate.com](mailto\:pedro@newgate.com)
- **Senha:** newgate
