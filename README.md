# CenaNotes

Assistente de reuniões em React e Vite. Execute `npm ci` e `npm run dev`.

1. Use o exemplo ou digite uma anotação por linha. Identifique objetivos com “Objetivo:” e tarefas com “Pendência:” ou “Próximo passo:”.
2. Gere os materiais. Em cada aba, use **Editar** e **Salvar alterações** para corrigir o texto sem consumir outra chamada ao Gemini. Cada aba é independente. Copie o resumo, copie a mensagem da aba Checklist para colar no WhatsApp e copie o e-mail com assunto e corpo. A cópia automática requer localhost ou HTTPS.
3. Clique em **Baixar ZIP** e extraia a pasta com Materiais.txt (resumo), Checklist.txt (mensagem para WhatsApp) e Email.txt.

O ZIP inclui as últimas edições confirmadas em cada aba. Não há histórico de reuniões. Ao recarregar, os dados da tela se perdem. Alterações posteriores exigem um novo download.

Verificação com `npm run lint` e `npm run build`.

Para agrupar tarefas no e-mail, inicie cada linha com “Tarefa [nome]:” ou “Tarefa [equipe]:”. Use “Próxima reunião:” para a agenda e “Gravação:” para o link. O exemplo é fictício.

## Gemini opcional em localhost

Use Node.js 22.12+ ou 24+. Inicie com `npm run dev`. O servidor Node do Vite atende a rota local `/api/generate`. Publicar apenas a pasta dist não instala esse backend.

1. No [Google AI Studio](https://aistudio.google.com/apikey), crie uma chave para um projeto **Free Tier** sem faturamento vinculado. O app não verifica o plano do Google. Usar uma chave paga pode gerar cobranças.
2. Fora do repositório, crie a pasta `.cenanotes` no diretório do usuário e o arquivo `gemini.env` dentro dela. No Windows, abra `%USERPROFILE%\.cenanotes\gemini.env`. Preencha uma linha com `GEMINI_API_KEY=` seguida da chave. Nunca use o prefixo VITE_ nem compartilhe o arquivo.
3. Escolha **Gemini** e clique em **Gerar Materiais**. O servidor lê a chave a cada solicitação e usa Gemini 3.1 Flash-Lite. Ao atingir a cota, aguarde ou selecione Local. Não há troca automática de modelo.
4. Cliente, tipo e notas são enviados ao Google apenas no modo Gemini. Use o exemplo fictício. Não envie dados pessoais, sensíveis ou confidenciais aos [serviços gratuitos](https://ai.google.dev/gemini-api/terms). Revise a resposta antes de usar.

Teste sem chave ou chamadas externas com `node --test api/generate.test.js`.

## E-mail modelo

Cole um exemplo anonimizado e clique em **Salvar modelo** para guardá-lo no localStorage deste perfil e endereço do navegador. **Apagar modelo** remove o exemplo salvo. Qualquer pessoa com acesso ao perfil pode lê-lo.

Em Gemini, marque a opção de envio para usar o texto atual como referência de estilo. Ao gerar, o servidor encaminha o exemplo ao Google junto com as notas. Salvar o modelo não envia dados. O modo local não usa o exemplo. Revise a mensagem antes de compartilhar.
