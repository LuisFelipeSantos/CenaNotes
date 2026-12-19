// Uma linha por anotação. Só agrupamos responsáveis identificados nas notas.
export function parseMeeting({ client, type, notes }) {
  const points = []
  const objectives = []
  const groups = new Map()
  const calls = []
  const recordings = []


  for (const line of notes.split(/\r?\n/)) {
    const text = line.trim().replace(/^[-*•]\s+/, '')
    if (!text) continue
    const colon = text.indexOf(':')
    const label = colon < 0 ? '' : text.slice(0, colon).trim().toLowerCase()
    const value = text.slice(colon + 1).trim()
    const owner = text.slice(0, colon).match(/^(?:tarefa|pend[eê]ncia)\s*\[([^\]]+)\]$/i)?.[1]?.trim()
    if (!value) points.push(text)
    else if (label === 'objetivo') objectives.push(value)
    else if (/^pr[oó]xima (call|reunião)$/.test(label)) calls.push(value)
    else if (/^gravação( da call| da reunião)?$/.test(label)) recordings.push(value)
    else if (owner || /^(pend[eê]ncias?|tarefas?|a[cç][aã]o|pr[oó]ximos? passos?)$/.test(label)) {
      const group = owner || 'Responsável a definir'
      if (!groups.has(group)) groups.set(group, [])
      groups.get(group).push(value)
    } else points.push(text)
  }

  const subject = [type.trim(), client.trim()].filter(Boolean).join(' | ') || 'Reunião'
  const tasks = Array.from(groups).flatMap(([owner, items]) =>
    items.map(item => owner + ': ' + item))
  const sections = [
    ['Objetivo', objectives],
    ['Pontos da reunião', points],
    ['Pendências', tasks],
    ['Próxima reunião', calls],
    ['Gravação', recordings],
  ].filter(([, items]) => items.length)

  const body = sections.map(([title, items]) => {
    if (items === tasks) {
      return title + '\n' + Array.from(groups, ([owner, list]) =>
        owner + '\n• ' + list.join('\n• ')).join('\n\n')
    }
    return title + '\n• ' + items.join('\n• ')
  })
  const email = [
    'Assunto: ' + subject + ' — Resumo da reunião',
    'Olá, pessoal!',
    'Obrigado pela participação! Segue o resumo da nossa conversa.',
    ...body,
    'Fico à disposição para dúvidas.\n\nAbraços!',
  ].join('\n\n')

  return { subject, sections, tasks, email }
}
