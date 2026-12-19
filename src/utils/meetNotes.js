// Lê o rascunho de "Anotações do Gemini" do Google Meet (português ou inglês) sem usar IA.
// Estrutura esperada: data, título, convidados, Resumo, Próximas etapas e Detalhes.
import { resolveDate, rewriteDecision, shorten, splitDeadline } from './meetText.js'

const headers = {
  summary: /^(resumo|summary)$/i,
  steps: /^(pr[oó]ximas etapas|pr[oó]ximos passos|next steps|action items|suggested next steps)$/i,
  details: /^(detalhes|details)$/i,
}
const ignored = /^(anexos|attachments|registros da reuni[aã]o|meeting records|transcri[cç][aã]o|transcript|grava[cç][aã]o|recording|convidad[oa]s?\b|invited\b|revise as anota[cç][oõ]es do gemini|como est[aá] a qualidade|review gemini|how is the quality|you should review gemini)/i
const unassigned = /^(unassigned|n[aã]o atribu[ií]d[oa]|sem respons[aá]vel)$/i
const timestamp = /\s*\(\d{1,2}:\d{2}(?::\d{2})?\)/g
const months = { jan: 1, fev: 2, feb: 2, mar: 3, abr: 4, apr: 4, mai: 5, may: 5, jun: 6, jul: 7, ago: 8, aug: 8, set: 9, sep: 9, out: 10, oct: 10, nov: 11, dez: 12, dec: 12 }
const decision = /\b(concord(?:ou|aram|am|a|ância)|decid(?:iu|iram|em|indo|ido)|opt(?:ou|aram)|ficou (?:definido|decidido|combinado|acordado)|acordad[oa]s?|combinad[oa]s?|definiu que|definiram que|aprov(?:ou|aram)|agreed|decided)\b/i
const closing = /\b(agradec|finaliz(?:ou|aram) a reuni|encerr(?:ou|aram)|confirmou o combinado|thanked|wrapped up)/i
const vague = /\b(a proposta|a ideia|isso|the proposal|this)\b/i
const commitment = /^(.{2,40}?)\s+(?:comprometeu-se a|se comprometeu a|ficou de|ficaram de|vai|irá|will|agreed to)\s+(.+)$/i
const nextMeeting = /(pr[oó]xim[oa] (?:reuni[aã]o|treinamento|call|encontro)|agendad[oa] para|marcad[oa] para|next meeting|scheduled for)/i
const when = /((?:segunda|ter[cç]a|quarta|quinta|sexta)(?:-feira)?|s[aá]bado|domingo|monday|tuesday|wednesday|thursday|friday)(?:,?\s*(?:dia\s*)?\d{1,2}(?:\/\d{1,2})?)?(?:,?\s*[àa]s\s*\d{1,2}h(?:\d{2})?)?|\bdia\s+\d{1,2}(?:\/\d{1,2})?/i
const stop = new Set(['para', 'como', 'pelo', 'pela', 'pelos', 'pelas', 'essa', 'esse', 'esses', 'essas', 'mais', 'entre', 'sobre', 'quando', 'também', 'tambem', 'antes', 'depois', 'serão', 'serao', 'será', 'sera', 'quais', 'que', 'dos', 'das', 'com', 'sem', 'the', 'and', 'with', 'that', 'this', 'from'])

const clean = text => text.replace(timestamp, '').replace(/\s+/g, ' ').trim()
const capitalize = text => text.charAt(0).toUpperCase() + text.slice(1)
const sentence = text => { const value = capitalize(clean(text)); return /[.!?]$/.test(value) ? value : value + '.' }
const sentences = text => clean(text).split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý])/).filter(Boolean)
const firstName = name => name.trim().split(/\s+/)[0]

function words(text) {
  return new Set(text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .split(/[^a-z0-9]+/).filter(word => word.length >= 4 && !stop.has(word)).map(word => word.slice(0, 6)))
}

// Parte das palavras do menor texto que também aparece no outro.
export function overlap(a, b) {
  const x = words(a), y = words(b)
  if (!x.size || !y.size) return 0
  let shared = 0
  for (const word of x) if (y.has(word)) shared++
  return shared / Math.min(x.size, y.size)
}

const sameTask = (a, b) => overlap(a.title, b.title) >= 0.8 || overlap(a.text, b.text) >= 0.4

export function isMeetNotes(text) {
  const lines = text.split(/\r?\n/).map(line => line.trim())
  const found = Object.values(headers).filter(header => lines.some(line => header.test(line))).length
  const tasks = lines.some(line => /^\[[^\]]+\]\s+\S/.test(line))
  return found >= 2 || (found >= 1 && tasks)
}

function parseDate(line) {
  const text = line.toLowerCase()
  let match = text.match(/^([a-zç]{3})[a-zç]*\.?\s+(\d{1,2}),?\s+(\d{4})$/)
  if (match && months[match[1]]) return [match[2], months[match[1]], match[3]]
  match = text.match(/^(\d{1,2})\s+(?:de\s+)?([a-zç]{3})[a-zç]*\.?\s+(?:de\s+)?(\d{4})$/)
  if (match && months[match[2]]) return [match[1], months[match[2]], match[3]]
  match = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  return match ? [match[1], match[2], match[3]] : null
}

function parseTitle(title) {
  const category = title.match(/^\[([^\]]+)\]/)?.[1]?.trim() || ''
  const rest = title.replace(/^\[[^\]]+\]\s*/, '').trim()
  const parts = rest.split(/\s+[-–—|]\s+/)
  const [kind, client] = parts.length >= 2 ? [parts[0], parts.slice(1).join(' - ')] : [rest, '']
  return { type: [category, kind].filter(Boolean).join(' '), client }
}

function blocks(text) {
  const result = { head: [], summary: [], steps: [], details: [] }
  let current = 'head'
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim().replace(/^[-*•]\s+/, '')
    if (!line) continue
    const header = Object.keys(headers).find(name => headers[name].test(line))
    if (header) current = header
    else if (!ignored.test(line)) result[current].push(line)
  }
  return result
}

// No Resumo, uma linha curta sem ponto final seguida de texto é o título de um tópico.
function topics(lines) {
  const items = []
  let headline = ''
  lines.forEach((line, index) => {
    const isTitle = line.length <= 80 && !/[.!?:]$/.test(line) && index + 1 < lines.length
    // A primeira linha sem ponto final é a frase-resumo da reunião, mesmo que longa.
    if (index === 0 && line.length <= 200 && !/[.!?]$/.test(line)) headline = line
    else if (isTitle && items.at(-1)?.text !== '') items.push({ title: line, text: '' })
    else if (items.at(-1) && !items.at(-1).text) items.at(-1).text = clean(line)
    else items.push({ title: '', text: clean(line) })
  })
  return { headline: clean(headline), items: items.filter(item => item.text) }
}

function steps(lines) {
  return lines.map(line => line.match(/^\[([^\]]+)\]\s*(.+)$/)).filter(Boolean).map(([, who, body]) => {
    const owner = unassigned.test(who.trim()) ? '' : who.trim()
    const split = clean(body).match(/^([^:]{3,90}):\s*(.*)$/)
    const title = split ? split[1] : clean(body)
    const rest = split?.[2] || ''
    const joined = rest ? title + (/^[a-zà-ý]/.test(rest) ? ' ' : ': ') + rest : title
    return { owner, title, text: sentence(joined) }
  })
}

function details(lines) {
  return lines.map(line => {
    const match = clean(line).match(/^([^:]{3,90}):\s*(.+)$/)
    return match ? { title: match[1], text: match[2] } : { title: '', text: clean(line) }
  })
}

export function parseMeetNotes(text) {
  const parts = blocks(text)
  let date = null, title = ''
  for (const line of parts.head) {
    date ||= parseDate(line)
    if (!title && !parseDate(line)) title = clean(line)
  }
  const summary = topics(parts.summary)
  const tasks = steps(parts.steps)
  const info = details(parts.details)
  const allText = [...summary.items.map(item => item.text), ...info.map(item => item.text), ...tasks.map(item => item.text)]

  // Compromissos citados nos detalhes ("Fulano comprometeu-se a ...") viram pendências da pessoa.
  for (const item of info) for (const line of sentences(item.text)) {
    const match = line.match(commitment)
    if (!match || /^(a equipe|o time|todos|the team)$/i.test(match[1])) continue
    const task = { owner: match[1].trim(), title: match[2], text: sentence(match[2]) }
    if (!tasks.some(other => other.owner === task.owner && sameTask(other, task))) tasks.push(task)
  }

  // Remove pendências sem responsável que repetem a de alguém.
  const named = tasks.filter(task => task.owner)
  const unique = tasks.filter(task => task.owner || !named.some(other => sameTask(task, other)))

  const decisions = []
  for (const block of [...summary.items, ...info]) {
    const list = sentences(block.text)
    list.forEach((line, index) => {
      if (!decision.test(line) || commitment.test(line) || closing.test(line)) return
      // "Fulano concordou com a proposta": a decisão é a frase anterior.
      const value = rewriteDecision(vague.test(line) && line.split(' ').length < 14 && index ? list[index - 1] : line)
      const twin = decisions.findIndex(other => overlap(other, value) >= 0.6)
      if (twin < 0) decisions.push(value)
      else if (value.length > decisions[twin].length) decisions[twin] = value
    })
  }

  const meetingDate = date ? new Date(Number(date[2]), Number(date[1]) - 1, Number(date[0])) : null
  let next = '', nextDate = null
  for (const line of allText.flatMap(sentences)) {
    if (!nextMeeting.test(line)) continue
    const found = line.match(when)?.[0]
    if (!found) continue
    nextDate = resolveDate(found, meetingDate)
    const weekday = found.match(/^[^,\d]+?(?=,|\s+dia|\s+\d|$)/)?.[0]?.trim()
    next = nextDate && weekday && !/^dia$/i.test(weekday) ?
      capitalize(weekday) + ', ' + String(nextDate.getDate()).padStart(2, '0') + '/' + String(nextDate.getMonth() + 1).padStart(2, '0') :
      capitalize(found.replace(/^dia\s+/i, 'Dia '))
    break
  }

  // Prazo de cada pendência como data, e uma versão curta para o checklist.
  for (const task of unique) {
    const { text: base, due } = splitDeadline(task.text, meetingDate, nextDate)
    Object.assign(task, { base, due, short: shorten(base) })
  }

  const owners = [...new Set(unique.filter(task => task.owner).map(task => task.owner))]
  const fromSteps = [...new Set(steps(parts.steps).filter(task => task.owner).map(task => firstName(task.owner)))]
  return {
    ...parseTitle(title),
    title,
    date: date ? String(date[0]).padStart(2, '0') + '/' + String(date[1]).padStart(2, '0') : '',
    headline: summary.headline,
    points: summary.items.map(item => item.title ? item.title + ': ' + item.text : item.text),
    decisions,
    tasks: unique,
    owners,
    recipients: fromSteps.length > 1 ? fromSteps.slice(0, -1).join(', ') + ' e ' + fromSteps.at(-1) : fromSteps[0] || '',
    next,
    recordings: [...new Set(text.match(/https?:\/\/[^\s)]+/g) || [])],
  }
}
