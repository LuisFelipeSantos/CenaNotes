# CenaNotes

Assistente de reuniões em React e Vite. Execute `npm ci` e `npm run dev`.

1. Use o exemplo ou digite uma anotação por linha. Identifique objetivos com “Objetivo:” e tarefas com “Pendência:” ou “Próximo passo:”.
2. Gere os materiais, marque as tarefas no checklist e copie o e-mail com assunto e corpo. A cópia automática requer localhost ou HTTPS.
3. Clique em **Baixar ZIP** e extraia a pasta com Materiais.txt (resumo), Checklist.txt (marcações atuais) e Email.txt.

Sem salvamento automático ou histórico no navegador. Ao recarregar, os dados da tela se perdem. Alterações posteriores exigem um novo download. Gerar materiais com notas diferentes reinicia as marcações.

Verificação com `npm run lint` e `npm run build`.

Para agrupar tarefas no e-mail, inicie cada linha com “Tarefa [nome]:” ou “Tarefa [equipe]:”. Use “Próxima reunião:” para a agenda e “Gravação:” para o link. O exemplo é fictício.
