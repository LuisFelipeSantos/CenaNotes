# CenaNotes

Assistente de reuniões em React e Vite. Execute `npm ci` e `npm run dev`.

1. Use o exemplo ou digite uma anotação por linha. Identifique objetivos com “Objetivo:” e tarefas com “Pendência:” ou “Próximo passo:”.
2. Gere os materiais. Em cada aba, use **Editar** e **Salvar alterações** para corrigir o texto sem consumir outra chamada ao Gemini. Cada aba é independente. Copie o resumo, copie a mensagem da aba Checklist para colar no WhatsApp e copie o e-mail com assunto e corpo. A cópia automática requer localhost ou HTTPS.
3. Clique em **Baixar ZIP** e extraia a pasta com Materiais.txt (resumo), Checklist.txt (mensagem para WhatsApp) e Email.txt.

O ZIP inclui as últimas edições confirmadas em cada aba. Não há histórico de reuniões. Ao recarregar, os dados da tela se perdem. Alterações posteriores exigem um novo download.

Para agrupar tarefas no e-mail, inicie cada linha com “Tarefa [nome]:” ou “Tarefa [equipe]:”. Use “Próxima reunião:” para a agenda e “Gravação:” para o link. O exemplo é fictício.

## Gemini opcional em localhost

Requer Node.js 22.12 ou superior. Inicie com `npm run dev`. O servidor Node do Vite atende a rota local `/api/generate`. Publicar apenas a pasta dist não instala esse backend.

1. No [Google AI Studio](https://aistudio.google.com/apikey), crie uma chave para um projeto **Free Tier** sem faturamento vinculado. O app não verifica o plano do Google. Usar uma chave paga pode gerar cobranças.
2. No modo Gemini, o selo no canto superior direito mostra o estado da conexão (**sem chave**, **chave do arquivo**, **conectado**...). Clique nele para abrir o painel, que mostra qual das três formas de chave foi encontrada e qual está em uso, permite colar uma chave, **Testar conexão** com o Google e traz o passo a passo. O teste consulta apenas os dados do modelo: não envia suas notas e não gera texto. Informe a chave por **uma** destas formas (a ordem de prioridade é a mesma da lista):
   - **Na tela, uso único:** cole a chave no campo do painel. O campo é oculto, a chave fica apenas na memória da página, vai somente ao servidor local e dele ao Google. Nada é gravado no computador ou no navegador, e ela some ao recarregar a página ou ao clicar em **Esquecer chave**.
   - **Variável de ambiente:** defina `CENANOTES_GEMINI_API_KEY` antes de iniciar o servidor. No PowerShell: `$env:CENANOTES_GEMINI_API_KEY="sua-chave"` e depois `npm run dev`. O app ignora `GEMINI_API_KEY` do sistema, porque outras ferramentas usam esse nome e ele poderia conter uma chave paga.
   - **Arquivo local:** no terminal, dentro da pasta do projeto, rode `npm run setup:gemini` e cole a chave. A digitação fica oculta. O comando cria `.cenanotes/gemini.env` na pasta do usuário (no Windows, `%USERPROFILE%\.cenanotes\gemini.env`), fora do repositório. Uma nova execução troca a chave e preserva as outras linhas. Também é possível criar o arquivo à mão com uma linha `GEMINI_API_KEY=` seguida da chave. Nunca compartilhe esse arquivo.
   A chave passa a contar como **conectada** quando o teste dá certo ou quando uma geração com ela dá certo. Para a chave do arquivo ou da variável, o app lembra disso neste navegador, guardando apenas uma impressão curta e a hora (nunca a chave), e não pede teste de novo até a chave mudar. A chave colada na tela vale só na sessão e não é lembrada. Se o Google recusar a chave, o app esquece a confirmação. Falhas passageiras (sem internet, limite gratuito) não derrubam o estado conectado.
3. Depois de informar a chave, use **Verificar novamente** no painel, sem reiniciar o servidor, e escolha **Gemini** com **Gerar Materiais**. Se a chave faltar ou o Google a recusar, o painel abre sozinho com a explicação. Outros avisos (limite gratuito atingido, modelo indisponível, região sem acesso, Gemini fora do ar, sem internet) aparecem no formulário. O servidor lê a chave a cada solicitação e usa Gemini 3.1 Flash-Lite. Ao atingir a cota, aguarde ou selecione Local. Não há troca automática de modelo.
4. Cliente, tipo e notas são enviados ao Google apenas no modo Gemini. Use o exemplo fictício. Não envie dados pessoais, sensíveis ou confidenciais aos [serviços gratuitos](https://ai.google.dev/gemini-api/terms). Revise a resposta antes de usar.

Nunca use o prefixo `VITE_` em chaves, pois ele as expõe ao navegador.


## E-mail modelo

Cole um exemplo anonimizado e clique em **Salvar modelo** para guardá-lo no localStorage deste perfil e endereço do navegador. **Apagar modelo** remove o exemplo salvo. Qualquer pessoa com acesso ao perfil pode lê-lo.

Em Gemini, marque a opção de envio para usar o texto atual como referência de estilo. Ao gerar, o servidor encaminha o exemplo ao Google junto com as notas. Salvar o modelo não envia dados. O modo local não usa o exemplo. Revise a mensagem antes de compartilhar.

## Testes

Nenhum teste usa a chave do Gemini nem chama o Google.

- `npm test`: testes rápidos das regras (leitura das notas, e-mail, checklist, ZIP, servidor local e chaves).
- `npm run test:e2e`: abre o app num navegador de verdade e testa gerar, editar, copiar, baixar o ZIP, o painel do Gemini com respostas simuladas, o tema, sete tamanhos de tela e acessibilidade (WCAG 2.2 AA). Na primeira vez, instale o navegador com `npx playwright install chromium`. Feche o `npm run dev` antes, pois o Vite aceita só um servidor por projeto.
- `npm run lint` e `npm run build`: revisão do código e versão de produção.

A cada push e pull request, o GitHub Actions roda lint, testes e build no Node 22.12 e 24, e os testes no navegador. O resultado aparece na aba **Actions** do repositório e ao lado de cada commit. Se os testes no navegador falharem, o relatório fica disponível para download por 7 dias.
