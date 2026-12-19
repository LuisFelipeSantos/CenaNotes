<div align="center">

<img src="public/favicon.svg" width="88" alt="Logotipo do CenaNotes">

# CenaNotes

**Transforme as anotações de qualquer reunião em resumo, checklist para o WhatsApp e e-mail de follow-up em segundos.**

[![CI](https://github.com/LuisFelipeSantos/CenaNotes/actions/workflows/ci.yml/badge.svg)](https://github.com/LuisFelipeSantos/CenaNotes/actions/workflows/ci.yml)
[![Demonstração](https://github.com/LuisFelipeSantos/CenaNotes/actions/workflows/pages.yml/badge.svg)](https://luisfelipesantos.github.io/CenaNotes/)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-184e3a)](LICENSE)

![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-f7df1e?logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-22.12%2B-5fa04e?logo=nodedotjs&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini-API%20gratuita-8e75b2?logo=googlegemini&logoColor=white)
![Playwright](https://img.shields.io/badge/testes-Playwright-2ead33?logo=playwright&logoColor=white)
![WCAG 2.2 AA](https://img.shields.io/badge/acessibilidade-WCAG%202.2%20AA-184e3a)

### [▶ Experimente a demonstração online](https://luisfelipesantos.github.io/CenaNotes/)

Roda inteira no navegador, sem cadastro. Nada do que você digita é enviado.

</div>

![Tela principal do CenaNotes com o exemplo fictício: notas à esquerda e resumo gerado à direita](docs/imagens/tela-principal.png)

| Celular | Tema escuro | E-mail gerado |
| --- | --- | --- |
| ![CenaNotes no celular](docs/imagens/celular.png) | ![CenaNotes no tema escuro, aba Checklist](docs/imagens/tema-escuro.png) | ![Aba E-mail com o follow-up gerado](docs/imagens/email.png) |

## Sumário

[Problema](#o-problema) · [Funcionalidades](#funcionalidades) · [Tecnologias](#tecnologias) · [Arquitetura](#arquitetura) · [Instalação](#como-usar-no-seu-computador) · [Gemini](#como-configurar-o-gemini) · [Uso](#como-utilizar) · [Segurança](#segurança-e-privacidade) · [Pastas](#estrutura-de-pastas) · [Aprendizados](#aprendizados) · [Roadmap](#roadmap) · [Licença](#licença) · [Autor](#autor)

## O problema

Depois de cada reunião, alguém precisa transformar anotações soltas em comunicação clara: um resumo do que foi decidido, a lista de quem faz o quê e um e-mail para o cliente. Feito à mão, isso toma tempo, as pendências se perdem entre mensagens e cada pessoa escreve de um jeito.

O CenaNotes padroniza esse pós-reunião. Você cola as notas como saíram e recebe três materiais revisáveis, prontos para copiar ou baixar. Sem conta, sem banco de dados e, no modo Local, sem enviar nada para fora do seu computador.

## Funcionalidades

- **Lê o rascunho de anotações do Google Meet** (as "Anotações do Gemini", em português ou inglês) **sem usar IA**: tira objetivo, pontos, decisões (reescritas como "Ficou combinado..."), pendências por pessoa com prazo em data (sem repetir as "Unassigned"), compromissos citados nos detalhes e a próxima reunião, e descarta marcas de tempo e rodapé. O checklist sai curto para o WhatsApp e o e-mail corta frases longas.
- **Também lê notas simples**, uma anotação por linha: objetivo, pontos discutidos, decisões, pendências por responsável, próxima reunião e link da gravação.
- **Três materiais**: resumo, mensagem de pendências no formato do WhatsApp e e-mail com assunto e corpo.
- **Edição antes de usar**: cada aba tem **Editar** e **Copiar**. A correção vale só para a aba escolhida.
- **Download em ZIP** com `Materiais.txt`, `Checklist.txt` e `Email.txt`, já com as correções.
- **Dois modos de geração**:
  - **Local**: regras simples no navegador. Nada sai do computador.
  - **Gemini** (opcional): IA gratuita do Google para textos mais naturais, com painel de conexão, três formas de informar a chave e erros explicados.
- **E-mail modelo** (modo Gemini): um exemplo seu para a IA seguir o tom e a estrutura.
- **Celular, tablet e computador**, de 320 px a 2560 px, com **tema escuro** opcional.
- **Acessível**: teclado, leitor de tela e contraste conforme a WCAG 2.2 AA, verificados automaticamente.

## Tecnologias

| Camada | Tecnologia | Para quê |
| --- | --- | --- |
| Interface | [React 19](https://react.dev/) + CSS puro | Telas, estado e tema com variáveis CSS |
| Build e servidor local | [Vite 8](https://vite.dev/) | Desenvolvimento, build e rota local `/api/generate` |
| Backend local | [Node.js](https://nodejs.org/) 22.12+ | Conversa com o Gemini sem expor a chave ao navegador |
| IA (opcional) | [Gemini API](https://ai.google.dev/) (Gemini 3.1 Flash-Lite, plano gratuito) | Resumo, checklist e e-mail com saída em JSON validada |
| ZIP | [fflate](https://github.com/101arrowz/fflate) | Monta o ZIP no próprio navegador |
| Ícones | [Lucide](https://lucide.dev/) | Ícones da interface |
| Qualidade | [oxlint](https://oxc.rs/), `node:test`, [Playwright](https://playwright.dev/), [axe-core](https://github.com/dequelabs/axe-core) | Revisão do código, testes e acessibilidade |
| Automação | GitHub Actions + GitHub Pages | CI, demonstração online e versões |

## Arquitetura

```mermaid
flowchart LR
  U([Pessoa]) --> UI["Interface React<br/>notas, abas, edição, ZIP"]
  UI -->|modo Local| P["meetingParser<br/>regras no navegador"]
  UI -->|modo Gemini| S["Servidor local Node<br/>/api/generate"]
  S --> K{"Chave<br/>1. colada na tela<br/>2. variável de ambiente<br/>3. ~/.cenanotes/gemini.env"}
  S -->|HTTPS| G[(Gemini API<br/>plano gratuito)]
  G -->|JSON validado| S
  P --> M["Materiais<br/>resumo, checklist, e-mail"]
  S --> M
  M --> UI
  UI --> Z[["ZIP com 3 arquivos .txt"]]
```

- **O navegador nunca vê a chave salva.** A chave do arquivo ou da variável é lida só pelo servidor local, a cada pedido. A tela recebe apenas se existe uma chave e uma impressão curta dela, que não permite recuperá-la.
- **O servidor só aceita pedidos do próprio computador** (`localhost`, mesma origem, JSON) e nunca registra chaves, notas ou respostas.
- **A resposta do Gemini é validada** contra um formato fixo antes de aparecer. Links de gravação só são aceitos se estiverem nas notas originais.
- **A demonstração online** é só a interface (`npm run build:demo`), sem servidor: o modo Gemini fica fora dela.

## Como usar no seu computador

Precisa do [Node.js](https://nodejs.org/) 22.12 ou mais novo e do [Git](https://git-scm.com/).

```bash
git clone https://github.com/LuisFelipeSantos/CenaNotes.git
cd CenaNotes
npm ci
npm run dev
```

Abra o endereço que aparecer no terminal (normalmente `http://localhost:5173`).

> **Windows / PowerShell**: se aparecer "a execução de scripts foi desabilitada", use `npm.cmd` no lugar de `npm` (por exemplo `npm.cmd ci`) ou rode uma vez `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

## Como configurar o Gemini

O Gemini é opcional. O modo Local funciona sem nada disso.

![Painel de conexão do Gemini mostrando as três formas de informar a chave](docs/imagens/painel-gemini.png)

1. No [Google AI Studio](https://aistudio.google.com/apikey), crie uma chave num projeto **Free Tier**, sem faturamento. O app não consegue verificar o plano do Google: uma chave paga pode gerar cobranças.
2. Com o app aberto, escolha **Gemini**. O selo no canto superior direito mostra o estado (**sem chave**, **chave do arquivo**, **conectado**...). Clique nele para abrir o painel com o passo a passo.
3. Informe a chave por **uma** destas formas. Se houver mais de uma, vale a primeira:
   - **Colar no painel (uso único)**: o campo é oculto e a chave fica só na memória da página. Ela some ao recarregar ou ao clicar em **Esquecer chave**.
   - **Variável de ambiente**: antes de iniciar, defina `CENANOTES_GEMINI_API_KEY`. No PowerShell: `$env:CENANOTES_GEMINI_API_KEY="sua-chave"` e depois `npm run dev`.
   - **Arquivo local (fica guardada)**: rode `npm run setup:gemini` e cole a chave (a digitação fica oculta). O comando cria `%USERPROFILE%\.cenanotes\gemini.env` no Windows, ou `~/.cenanotes/gemini.env` no macOS e Linux, fora do projeto. Também dá para criar o arquivo à mão com a linha `GEMINI_API_KEY=sua-chave`.
4. Clique em **Verificar novamente** (não precisa reiniciar) e em **Testar conexão**, ou simplesmente gere os materiais. Quando o teste ou uma geração dá certo, o selo mostra **conectado** e o app lembra disso até a chave mudar.

Se a chave faltar ou for recusada, o painel abre sozinho com a explicação. Limite gratuito atingido, região sem acesso, modelo indisponível, Gemini fora do ar e falta de internet aparecem no formulário, sempre dizendo o que fazer.

## Como utilizar

1. Preencha **Cliente** e, se quiser, **Tipo de reunião**.
2. Cole o rascunho de anotações do Google Meet como ele vem (Resumo, Próximas etapas e Detalhes) ou as suas notas, uma por linha. Também dá para clicar em **Usar exemplo**.
3. Escolha **Local** ou **Gemini** e clique em **Gerar Materiais**.
4. Revise as abas **Resumo**, **Checklist** e **E-mail**. Use **Editar** para corrigir e **Copiar** para colar onde precisar.
5. Clique em **Baixar ZIP** para guardar os três arquivos.

**Rascunho do Google Meet**: copie o documento "Anotações do Gemini" inteiro e cole nas notas. O modo Local reconhece o formato sozinho e avisa na tela. Os campos Cliente e Tipo, se preenchidos, têm prioridade sobre o título do rascunho. O texto é montado por regras, sem IA: confira pendências e decisões antes de enviar.

**Notas simples**: estes começos de linha são reconhecidos, com ou sem acento:

| Escreva | Vai para |
| --- | --- |
| `Objetivo: ...` | Objetivo da reunião |
| `Tarefa [Cliente]: ...` ou `Tarefa [Ana]: ...` | Pendências agrupadas por equipe ou pessoa |
| `Pendência: ...`, `Ação: ...` ou `Próximo passo: ...` | Pendências sem responsável definido |
| `Decisão: ...` ou `Combinado: ...` | Decisões |
| `Próxima reunião: ...` ou `Próxima call: ...` | Agenda da próxima reunião |
| `Gravação: https://...` | Link da gravação |
| `Destinatários: Ana e Rui` | Saudação do e-mail |
| `Data: 11/12` | Data citada no e-mail |
| Qualquer outra linha | Pontos da reunião |

```text
Objetivo: Preparar a equipe para os primeiros pedidos.
Configuramos os perfis de acesso e revisamos as tabelas de preço.
Tarefa [Cliente]: Validar as condições de pagamento até sexta-feira.
Tarefa [Suporte]: Enviar o link do aplicativo e os vídeos de treinamento.
Próxima call: Sexta-feira, às 10h, para lançar um pedido de teste.
Gravação: https://example.com/gravacao
```

**E-mail modelo** (modo Gemini): cole um e-mail de exemplo anonimizado para a IA seguir o tom e a estrutura. **Salvar modelo** guarda o texto neste navegador. Ele só é enviado ao Google se você marcar a opção de envio ao gerar.

**Tema**: o app abre sempre no claro. A lua, no cabeçalho, muda para o escuro e o navegador lembra a escolha.

## Segurança e privacidade

- **Modo Local**: as notas, inclusive o rascunho do Meet, não saem do navegador. Não há conta, banco de dados, rastreamento nem histórico. Ao recarregar a página, tudo some. O que você quiser guardar fica no ZIP.
- **Modo Gemini**: cliente, tipo e notas (e o e-mail modelo, se você marcar) são enviados ao Google. No plano gratuito, o Google usa o que é enviado e as respostas para melhorar os próprios produtos, e revisores humanos podem ler esse conteúdo ([termos](https://ai.google.dev/gemini-api/terms)). **Use só dados fictícios ou anonimizados**, nunca informações pessoais, sensíveis ou confidenciais, e revise sempre a resposta.
- **Chave do Gemini**:
  - nunca vai para o repositório: o arquivo fica na sua pasta de usuário, e o `.gitignore` bloqueia arquivos `.env`;
  - nunca chega ao navegador quando salva em arquivo ou variável;
  - colada na tela, fica só na memória da página e não é gravada;
  - o app ignora a variável genérica `GEMINI_API_KEY`, que outras ferramentas usam e poderia ser de uma chave paga;
  - nunca use o prefixo `VITE_` em chaves: ele as expõe ao navegador.
- **No navegador** ficam guardados apenas: o e-mail modelo (se você salvar), a escolha de tema e a confirmação de que uma chave funcionou (uma impressão curta e a hora, nunca a chave).
- **Testes e automações** não usam chaves e nunca chamam o Google: o Gemini é testado com respostas simuladas.

Encontrou um problema de segurança? Abra uma [issue](https://github.com/LuisFelipeSantos/CenaNotes/issues) sem incluir dados sensíveis.

## Estrutura de pastas

```text
CenaNotes/
├── .github/workflows/   CI, demonstração (GitHub Pages) e versões
├── api/                 servidor local do Gemini, chaves e testes
├── docs/imagens/        capturas de tela do README
├── e2e/                 testes no navegador (Playwright + axe)
├── public/              logotipo
├── scripts/             npm run setup:gemini
├── src/
│   ├── components/      telas: formulário, abas, painel do Gemini, tema
│   ├── data/            exemplo fictício
│   ├── hooks/           estado do Gemini e do tema
│   ├── services/        geração e download do ZIP
│   └── utils/           leitura das notas e do rascunho do Meet, e-mail e checklist
└── tests/               testes rápidos e rascunhos fictícios do Meet
```

| Comando | O que faz |
| --- | --- |
| `npm run dev` | App com o servidor local do Gemini |
| `npm test` | Testes rápidos: leitura das notas, e-mail, checklist, ZIP, servidor e chaves |
| `npm run test:e2e` | Testes num navegador de verdade: fluxo completo, Gemini simulado, tema, 7 tamanhos de tela e acessibilidade. Na primeira vez, rode `npx playwright install chromium` e feche o `npm run dev` antes |
| `npm run lint` | Revisão do código |
| `npm run build` | Versão de produção em `dist` |
| `npm run build:demo` | Site de demonstração, só com o modo Local |
| `npm run setup:gemini` | Guarda a chave do Gemini fora do projeto |

**Automação no GitHub**: o **CI** roda lint, testes e build no Node 22.12 e 24, e os testes no navegador, a cada push e pull request. A **Demonstração** gera o site, testa no navegador e publica no GitHub Pages a cada push na `main`. A **Versão** cria o lançamento no GitHub ao enviar uma tag `vX.Y.Z`, usando o [CHANGELOG](CHANGELOG.md). Nenhum workflow usa segredos.

## Aprendizados

<!-- Rascunho: ajuste com a sua experiência e a sua voz. -->

- **Privacidade por padrão.** O modo Local resolve o problema sem enviar nada. A IA entrou como opção, com avisos claros sobre o que é enviado.
- **Chave de API fora do navegador.** Um servidor local pequeno lê a chave a cada pedido, aceita só chamadas do próprio computador e devolve ao navegador apenas o necessário. Também aprendi a ignorar a variável genérica `GEMINI_API_KEY` para não usar uma chave paga por engano.
- **Não confiar na resposta da IA.** Pedir JSON com formato fixo, validar antes de mostrar e descartar links que não estavam nas notas evita textos inventados.
- **Erros que ensinam.** Trocar "Erro 400" por "O Google recusou a chave, crie outra no AI Studio" mudou a experiência de quem não é técnico.
- **Simples vence completo.** Um botão de tema com "Sistema / Claro / Escuro" escrito confundia. Um ícone de lua e sol resolveu.
- **Testes encontram o que a gente não vê.** Os testes automatizados acharam um defeito real: "Gravacao" e "Proxima reuniao" sem acento não eram reconhecidos.
- **Acessibilidade e responsividade se medem.** Ferramentas como o axe e testes em sete tamanhos de tela transformam "parece bom" em verificação objetiva.
- **Automação dá confiança para mudar.** Com o GitHub Actions, cada push passa por lint, testes e build antes de virar problema.

## Roadmap

- [x] Gerar resumo, checklist e e-mail a partir das notas
- [x] Download em ZIP e checklist no formato do WhatsApp
- [x] Modo Gemini opcional com servidor local e chave protegida
- [x] Edição e cópia de cada material
- [x] Painel de conexão do Gemini com três formas de chave
- [x] Responsividade, acessibilidade e tema escuro
- [x] Testes automatizados e GitHub Actions
- [x] Demonstração online e versões no GitHub
- [ ] Separar melhor assunto e corpo no e-mail gerado pelo Gemini
- [ ] Testar no Safari e no Firefox
- [ ] Personalização para equipes: modelos e regras próprios de cada uso
- [ ] Em estudo: comparar o Gemini gratuito com uma IA que rode no próprio computador

## Licença

Distribuído sob a licença [MIT](LICENSE). Você pode usar, copiar, modificar e distribuir, inclusive para fins comerciais, desde que mantenha o aviso de copyright e da licença.

## Autor

Feito por **Luis Felipe Santos**

[![LinkedIn](https://img.shields.io/badge/LinkedIn-luis--felipesantos-0a66c2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/luis-felipesantos/)
[![GitHub](https://img.shields.io/badge/GitHub-LuisFelipeSantos-181717?logo=github&logoColor=white)](https://github.com/LuisFelipeSantos)

Sugestões e problemas são bem-vindos nas [issues](https://github.com/LuisFelipeSantos/CenaNotes/issues).
