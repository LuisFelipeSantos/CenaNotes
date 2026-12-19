// `checklist` (opcional) traz versões curtas das pendências, com prazo.
export function checklistText({ subject, tasks, checklist }) {
  const list = checklist?.length ? checklist : tasks
  if (!list.length) return 'Nenhuma pendência identificada.'
  const items = list.map(task => '• ' + task.trim()).join('\n')
  return ['Olá, pessoal!', '*Pendências — ' + subject + '*', items].join('\n\n')
}
