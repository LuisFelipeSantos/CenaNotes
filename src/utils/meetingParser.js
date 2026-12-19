import { formatEmail } from './email.js'
import { isMeetNotes, overlap, parseMeetNotes } from './meetNotes.js'
import { rewriteDecision, trimClauses } from './meetText.js'

const unassignedLabel = 'Responsável a definir'

// Rascunho de "Anotações do Gemini" colado do Google Meet: lido sem IA.
function fromMeet({ client, type, notes }) {
  const meet = parseMeetNotes(notes)
  const clientName = client.trim() || meet.client
  const kind = type.trim() || meet.type
  const subject = [kind, clientName].filter(Boolean).join(' | ') || meet.title || 'Reunião'
  const due = task => task.due ? ' (até ' + task.due + ')' : ''
  const groups = new Map(meet.owners.map(owner => [owner, []]))
  for (const task of meet.tasks) {
    const owner = task.owner || unassignedLabel
    if (!groups.has(owner)) groups.set(owner, [])
    groups.get(owner).push(task)
  }
  const ordered = Array.from(groups).flatMap(([owner, items]) => items.map(task => [owner, task]))
  const tasks = ordered.map(([owner, task]) => owner + ': ' + task.base.replace(/\.$/, '') + due(task))
  const checklist = ordered.map(([owner, task]) => owner + ': ' + task.short + due(task))
  const sections = [
    ['Objetivo', meet.headline ? [meet.headline] : []],
    ['Pontos da reunião', meet.points],
    ['Decisões', meet.decisions],
    ['Pendências', tasks],
    ['Próxima reunião', meet.next ? [meet.next] : []],
    ['Gravação', meet.recordings],
  ].filter(([, items]) => items.length)
  // No e-mail, frases narradas de decisão ("A equipe concordou em...") viram "Ficou combinado...".
  const points = meet.points.map(point => point.replace(/^[^:]{3,80}:\s*/, '')
    .split(/(?<=[.!?])\s+/).map(line => /\b(concord|decid|acordar|agreed|decided)/i.test(line) ? rewriteDecision(line) : line).join(' '))
  // O e-mail só repete uma decisão se ela ainda não estiver nos pontos.
  const pointSentences = points.flatMap(point => point.split(/(?<=[.!?])\s+/))
  const emailData = {
    subject, recipients: meet.recipients,
    context: 'da nossa reunião' + (kind ? ' (' + kind + ')' : '') + (meet.date ? ' do dia ' + meet.date : ''),
    points: [...points, ...meet.decisions.filter(item => !pointSentences.some(line => overlap(line, item) >= 0.6)).map(item => trimClauses(item))],
    groups: Array.from(groups, ([team, items]) => ({ team, items: items.map(task => task.base.replace(/\.$/, '') + due(task)) })).filter(group => group.items.length),
    next: meet.next, recording: meet.recordings.join(' '),
  }
  return { subject, sections, tasks, checklist, emailData, email: formatEmail(emailData), source: 'meet' }
}

// Uma linha por anotação. Só agrupamos responsáveis identificados nas notas.
export function parseMeeting({ client, type, notes }) {
  if (isMeetNotes(notes)) return fromMeet({ client, type, notes })
  const points = []
  const objectives = []
  const decisions = []
  const groups = new Map()
  const calls = []
  const recordings = []
  let recipients = ''
  let date = ''


  for (const line of notes.split(/\r?\n/)) {
    const text = line.trim().replace(/^[-*•]\s+/, '').replace(/\s*\(\d{1,2}:\d{2}(?::\d{2})?\)/g, '')
    if (!text) continue
    const colon = text.indexOf(':')
    const label = colon < 0 ? '' : text.slice(0, colon).trim().toLowerCase()
    const value = text.slice(colon + 1).trim()
    const owner = text.slice(0, colon).match(/^(?:tarefa|pend[eê]ncia)\s*\[([^\]]+)\]$/i)?.[1]?.trim()
    if (!value) points.push(text)
    else if (/^destinat[aá]rios$/.test(label)) recipients = value
    else if (label === 'data') date = value
    else if (label === 'objetivo') objectives.push(value)
    else if (/^(decis[aã]o|decis[oõ]es|decidido|combinado|acordo)$/.test(label)) decisions.push(value)
    else if (/^pr[oó]xima (call|reuni[aã]o)$/.test(label)) calls.push(value)
    else if (/^grava[cç][aã]o( da call| da reuni[aã]o)?$/.test(label)) recordings.push(value)
    else if (owner || /^(pend[eê]ncias?|tarefas?|a[cç][aã]o|pr[oó]ximos? passos?)$/.test(label)) {
      const group = owner || unassignedLabel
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
    ['Decisões', decisions],
    ['Pendências', tasks],
    ['Próxima reunião', calls],
    ['Gravação', recordings],
  ].filter(([, items]) => items.length)

  const emailData = {
    subject, recipients,
    context: 'da nossa reunião' + (type.trim() ? ' (' + type.trim() + ')' : '') + (date ? ' do dia ' + date : ''),
    points: [...objectives.map(item => 'Objetivo: ' + item), ...points, ...decisions.map(item => 'Combinado: ' + item)],
    groups: Array.from(groups, ([team, items]) => ({ team, items })),
    next: calls.join(' '), recording: recordings.join(' '),
  }

  return { subject, sections, tasks, emailData, email: formatEmail(emailData) }
}
