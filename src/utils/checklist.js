export function checklistText({ subject, tasks }) {
  if (!tasks.length) return 'Nenhuma pendência identificada.'
  const items = tasks.map(task => '• ' + task.trim()).join('\n')
  return ['Olá, pessoal!', '*Pendências — ' + subject + '*', items].join('\n\n')
}
