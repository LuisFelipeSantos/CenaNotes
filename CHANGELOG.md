# Changelog

Todas as mudanças importantes do CenaNotes ficam registradas aqui.
O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto usa [versionamento semântico](https://semver.org/lang/pt-BR/).

## [Não lançado]

### Adicionado
- O modo Local lê o rascunho de "Anotações do Gemini" do Google Meet, em português ou inglês, sem usar IA: objetivo, pontos, decisões, pendências por pessoa sem repetir as não atribuídas, compromissos citados nos detalhes, próxima reunião e data.
- Aviso na tela quando o rascunho do Meet é reconhecido.
- Decisões do rascunho reescritas como "Ficou combinado..." e "Ficou decidido...", sem narrar quem disse.
- Prazos das pendências e da próxima reunião viram datas (por exemplo "até ter, 17/11"), calculadas a partir da data da reunião.
- Checklist do WhatsApp com versões curtas das pendências; o e-mail corta frases longas na ideia principal e o Resumo mantém o texto completo.
- Notas simples aceitam `Decisão:` e `Combinado:` e ignoram marcas de tempo como `(00:12:30)`.

## [1.0.0] - 2026-12-19

Primeira versão pública.

### Adicionado
- Geração de resumo, checklist e e-mail de follow-up a partir de notas de qualquer reunião, com tipo de reunião livre e opcional.
- Leitura de objetivo, pontos, pendências agrupadas por responsável ou equipe, próxima reunião, gravação, destinatários e data.
- Checklist no formato de mensagem para o WhatsApp.
- Download em ZIP com `Materiais.txt`, `Checklist.txt` e `Email.txt`, sem histórico automático.
- Edição e cópia de cada material antes do download. O ZIP leva as correções.
- Modo Gemini opcional (plano gratuito, Gemini 3.1 Flash-Lite) por um servidor local que mantém a chave fora do navegador e valida as respostas.
- Três formas de informar a chave: colada na tela (uso único), variável `CENANOTES_GEMINI_API_KEY` ou arquivo criado por `npm run setup:gemini`.
- Painel de conexão do Gemini no cabeçalho, com estado, teste de conexão, erros explicados e passo a passo. A conexão fica lembrada até a chave mudar.
- E-mail modelo salvo no navegador e enviado ao Gemini só quando a pessoa marca a opção.
- Layout para celulares, tablets e monitores (320 px a 2560 px) e acessibilidade WCAG 2.2 AA.
- Tema escuro opcional. O padrão é sempre o claro.
- Testes rápidos (`npm test`), testes no navegador com Playwright e axe (`npm run test:e2e`) e GitHub Actions no Node 22.12 e 24.
- Demonstração online no GitHub Pages, só com o modo Local, testada antes de cada publicação.
- Criação automática de versões no GitHub a partir de tags.
- Licença MIT.

### Corrigido
- "Gravacao", "Proxima reuniao" e "Destinatarios" escritos sem acento passam a ser reconhecidos.

[1.0.0]: https://github.com/LuisFelipeSantos/CenaNotes/releases/tag/v1.0.0
