// Cada linha pode ter um rótulo. Textos livres entram nos pontos da reunião.
export function parseMeeting({ client, type, notes }) {
  const points = []
  const tasks = []
  const objectives = []

  for (const line of notes.split(/\r?\n/)) {
    const text = line.trim().replace(/^[-*•]\s+/, '')
    if (!text) continue

    const task = text.match(/^(?:pend[eê]ncias?|tarefas?|a[cç][aã]o|pr[oó]ximos? passos?)\s*:\s*(.+)/i)
    const objective = text.match(/^objetivo\s*:\s*(.+)/i)
    if (task) tasks.push(task[1])
    else if (objective) objectives.push(objective[1])
    else points.push(text)
  }

  const subject = [type.trim(), client.trim()].filter(Boolean).join(' | ') || 'Reunião'
  const sections = [
    objectives.length && ['Objetivo', objectives],
    points.length && ['Pontos da reunião', points],
    tasks.length && ['Próximos passos', tasks],
  ].filter(Boolean)

  const email = [
    'Assunto: Acompanhamento — ' + subject,
    'Olá, pessoal!',
    'Agradeço pela participação na reunião. Segue o registro do que conversamos.',
    ...sections.map(([title, items]) => title + '\n' + items.map(item => '• ' + item).join('\n')),
    'Se tiverem dúvidas ou ajustes, fico à disposição.\n\nAbraços!',
  ].join('\n\n')

  return { subject, sections, tasks, email }
}
