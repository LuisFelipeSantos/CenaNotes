// Regras de texto e datas do rascunho do Meet, sem IA.

const weekdays = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
const weekdayIndex = { domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6, sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 }
const plain = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const pad = number => String(number).padStart(2, '0')
const capitalize = text => text.charAt(0).toUpperCase() + text.slice(1)
const period = text => /[.!?]$/.test(text) ? text : text + '.'

// "ter, 17/11"
export function formatDay(date) {
  return weekdays[date.getDay()] + ', ' + pad(date.getDate()) + '/' + pad(date.getMonth() + 1)
}

// Encontra uma data num trecho como "terça-feira, dia 17", "dia 17/11", "10/12" ou "sexta-feira",
// a partir da data da reunião. Sem data da reunião, não arrisca.
export function resolveDate(text, base) {
  if (!base) return null
  const value = plain(text)
  const weekday = value.match(/\b(domingo|segunda|terca|quarta|quinta|sexta|sabado|sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/)?.[1]
  const full = value.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/)
  const day = value.match(/\bdia\s+(\d{1,2})\b/)
  let date = null
  if (full) {
    const year = full[3] ? Number(full[3].length === 2 ? '20' + full[3] : full[3]) : base.getFullYear()
    date = new Date(year, Number(full[2]) - 1, Number(full[1]))
    if (!full[3] && date < base) date.setFullYear(year + 1)
  } else if (day) {
    date = new Date(base.getFullYear(), base.getMonth(), Number(day[1]))
    if (date < base) date = new Date(base.getFullYear(), base.getMonth() + 1, Number(day[1]))
  } else if (weekday) {
    date = new Date(base)
    do date.setDate(date.getDate() + 1)
    while (date.getDay() !== weekdayIndex[weekday])
  }
  return date && !Number.isNaN(date.getTime()) ? date : null
}

const deadline = /\s*,?\s*\b(?:at[eé]|antes d[aeo]s?|no m[aá]ximo at[eé]|before|by)\s+(?:(?:a|o|the)\s+)?(?:(?:pr[oó]xim[oa]\s+(?:reuni[aã]o|treinamento|call|encontro)|next (?:meeting|call|training))(?:\s*,?\s*(?:marcad[oa]|agendad[oa]|scheduled)?\s*(?:para|na|no|em|for|on)?\s*(?:a|o)?\s*(?:(?:segunda|ter[cç]a|quarta|quinta|sexta)(?:-feira)?|s[aá]bado|domingo|monday|tuesday|wednesday|thursday|friday)?\s*,?\s*(?:dia\s+)?(?:\d{1,2}(?:\/\d{1,2})?)?)?|(?:(?:segunda|ter[cç]a|quarta|quinta|sexta)(?:-feira)?|s[aá]bado|domingo|monday|tuesday|wednesday|thursday|friday)(?:\s*,?\s*(?:dia\s+)?\d{1,2}(?:\/\d{1,2})?)?|dia\s+\d{1,2}(?:\/\d{1,2})?|\d{1,2}\/\d{1,2})/i
const nextMeetingWords = /pr[oó]xim[oa]\s+(?:reuni[aã]o|treinamento|call|encontro)|next (?:meeting|call|training)/i

// Separa o prazo de uma tarefa: { text sem o prazo, due: "ter, 17/11" }.
export function splitDeadline(text, base, nextDate) {
  const match = text.match(deadline)
  if (!match) return { text, due: '' }
  const date = resolveDate(match[0], base) || (nextMeetingWords.test(match[0]) ? nextDate : null)
  if (!date) return { text, due: '' }
  const rest = (text.slice(0, match.index) + text.slice(match.index + match[0].length)).replace(/\s+([.,;])/g, '$1').replace(/\s{2,}/g, ' ').trim()
  return { text: period(rest.replace(/[,;]\s*\.?$/, '')), due: formatDay(date) }
}

const boundaries = [', ', ' para ', ' a serem ', ' que ', ' antes ', ' com o objetivo ', ' in order ', ' to ']

// Corta no primeiro limite de oração depois de algumas palavras, quando a frase é longa.
export function shorten(text, limit = 14) {
  const clean = text.replace(/[.!?]$/, '')
  if (clean.split(' ').length <= limit) return clean
  const minimum = clean.split(' ').slice(0, 6).join(' ').length
  const cuts = boundaries.map(mark => clean.indexOf(mark, minimum)).filter(index => index > 0)
  return cuts.length ? clean.slice(0, Math.min(...cuts)) : clean
}

// Corta só depois da ideia principal, para decisões e frases do e-mail.
export function trimClauses(text, limit = 28) {
  const clean = text.replace(/[.!?]$/, '')
  if (clean.split(' ').length <= limit) return period(clean)
  const parts = clean.split(/,\s+(?=(?:mas|além|permitindo|bloqueando|enquanto|incluindo|sendo|o que|but|while|including)\b)/i)
  let result = parts[0]
  for (const part of parts.slice(1)) {
    if ((result + ', ' + part).split(' ').length > limit) break
    result += ', ' + part
  }
  return period(result)
}

const rules = [
  [/^.{0,80}?\b(?:concord(?:ou|aram|am|a)|acordaram|agreed)\s+(?:em|que|com|to|on)\s+(.+)$/i, 'Ficou combinado '],
  [/^.{0,160}?,?\s*\bdecidindo\s+(.+)$/i, 'Ficou decidido '],
  [/^.{0,80}?\b(?:decid(?:iu|iram|em)|opt(?:ou|aram) por|decided to|chose to)\s+(.+)$/i, 'Ficou decidido '],
  [/^.{0,80}?\b(?:definiu|definiram|decided) que\s+(.+)$/i, 'Ficou definido que '],
  [/^.{0,80}?\b(?:aprov(?:ou|aram))\s+(.+)$/i, 'Foi aprovado '],
  [/^.{0,80}?\b(?:sugeriu|sugeriram|prop[oô]s|propuseram|levantou a necessidade de|levantaram a necessidade de|suggested|proposed)\s+(.+)$/i, 'Ficou combinado '],
]

// "Fulano e Beltrana concordam em ativar X" → "Ficou combinado ativar X".
export function rewriteDecision(text) {
  const clean = text.replace(/\s*Proposta aceita\.?$/, '').replace(/[.!?]$/, '')
  for (const [pattern, start] of rules) {
    const match = clean.match(pattern)
    if (match) {
      const english = /\b(agreed|decided|chose|suggested|proposed)\b/i.test(clean)
      const prefix = english ? { 'Ficou combinado ': 'Agreed to ', 'Ficou decidido ': 'Decided to ', 'Ficou definido que ': 'Decided that ' }[start] || start : start
      return period(prefix + match[1].replace(/^to\s+/i, ''))
    }
  }
  return period(capitalize(clean))
}
