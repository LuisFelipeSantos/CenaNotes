import test from 'node:test'
import assert from 'node:assert/strict'
import { strFromU8, unzipSync } from 'fflate'
import { parseMeeting } from '../../src/utils/meetingParser.js'
import { formatEmail } from '../../src/utils/email.js'
import { checklistText } from '../../src/utils/checklist.js'
import { documents, zipContents } from '../../src/services/downloadMeeting.js'
import { example } from '../../src/data/mockMeeting.js'

const meeting = notes => parseMeeting({ client: 'Aurora', type: 'Treinamento', notes })

test('o exemplo gera resumo, pendências por equipe e e-mail completo', () => {
  const result = parseMeeting(example)
  assert.equal(result.subject, 'R2 — Configuração | Aurora Digital')
  assert.deepEqual(result.sections.map(([title]) => title), ['Objetivo', 'Pontos da reunião', 'Pendências', 'Próxima reunião', 'Gravação'])
  assert.deepEqual(result.tasks, [
    'Cliente: Validar as condições de pagamento até sexta-feira.',
    'Suporte: Enviar o link do aplicativo e os vídeos de treinamento.',
    'Comercial: Confirmar a disponibilidade do módulo de relatórios.',
  ])
  assert.match(result.email, /^Assunto: R2 — Configuração \| Aurora Digital\n\nOlá, pessoal!/)
  assert.match(result.email, /Suporte:\n- Enviar o link/)
  assert.match(result.email, /Gravação da call: https:\/\/example\.com\/gravacao/)
  assert.match(result.email, /Fico à disposição para dúvidas\.$/)
})

test('reconhece os rótulos com e sem acento e ignora marcadores e linhas vazias', () => {
  const result = meeting(`- Objetivo: Alinhar o projeto

• Pendencia: Revisar contrato
* Proximo passo: Agendar demonstração
Ação: Enviar proposta
Proxima reuniao: Terça às 9h
Gravação da reunião: https://exemplo.com/g`)
  const sections = Object.fromEntries(result.sections)
  assert.deepEqual(sections.Objetivo, ['Alinhar o projeto'])
  assert.deepEqual(result.tasks, [
    'Responsável a definir: Revisar contrato',
    'Responsável a definir: Agendar demonstração',
    'Responsável a definir: Enviar proposta',
  ])
  assert.deepEqual(sections['Próxima reunião'], ['Terça às 9h'])
  assert.deepEqual(sections['Gravação'], ['https://exemplo.com/g'])
})

test('agrupa tarefas por responsável na ordem em que aparecem', () => {
  const result = meeting('Tarefa [Ana]: Item 1\nTarefa [Rui]: Item 2\nPendência [Ana]: Item 3')
  assert.deepEqual(result.tasks, ['Ana: Item 1', 'Ana: Item 3', 'Rui: Item 2'])
  assert.match(result.email, /Ana:\n- Item 1\n- Item 3\n\nRui:\n- Item 2/)
})

test('linhas sem rótulo conhecido viram pontos da reunião, inclusive com dois-pontos', () => {
  const result = meeting('Revisamos o fluxo\nHorário: 14h\nTexto terminado em dois-pontos:')
  assert.deepEqual(Object.fromEntries(result.sections)['Pontos da reunião'], ['Revisamos o fluxo', 'Horário: 14h', 'Texto terminado em dois-pontos:'])
})

test('usa destinatários e data quando informados e assunto padrão sem cliente nem tipo', () => {
  const result = parseMeeting({ client: ' ', type: '', notes: 'Destinatários: Ana e Rui\nData: 11/12\nConversamos' })
  assert.equal(result.subject, 'Reunião')
  assert.match(result.email, /Olá, Ana e Rui!/)
  assert.equal(result.emailData.context, 'da nossa reunião do dia 11/12')
})

test('sem pendências, o checklist avisa e o e-mail não mostra a seção', () => {
  const result = meeting('Só conversamos')
  assert.equal(checklistText(result), 'Nenhuma pendência identificada.')
  assert.doesNotMatch(result.email, /Pendências/)
})

test('checklist sai no formato do WhatsApp', () => {
  assert.equal(checklistText({ subject: 'Plano', tasks: [' Ana: revisar '] }), 'Olá, pessoal!\n\n*Pendências — Plano*\n\n• Ana: revisar')
})

test('formatEmail limpa repetições, ignora campos vazios e preserva marcadores desconhecidos', () => {
  const email = formatEmail({
    subject: 'X', recipients: '', points: [], recording: '',
    context: 'Segue o resumo Segue o resumo da call.', next: 'Próxima call: sexta',
    groups: [{ team: '', items: ['Revisar'] }, { team: 'Vazio', items: [] }],
  }, '{{assunto}}|{{contexto}}|{{proxima}}|{{pendencias}}|{{desconhecido}}')
  assert.equal(email, 'X|da call|Próxima call: sexta|Pendências:\n\nResponsável a definir:\n- Revisar|{{desconhecido}}')
})

test('documents usa as edições de cada aba e mantém as outras', () => {
  const base = parseMeeting(example)
  const original = documents(base)
  assert.deepEqual(Object.keys(original), ['Materiais.txt', 'Checklist.txt', 'Email.txt'])
  assert.match(original['Materiais.txt'], /^R2 — Configuração \| Aurora Digital\n\nObjetivo\n- Preparar/)
  const edited = documents({ ...base, edits: { Checklist: 'Lista corrigida' } })
  assert.equal(edited['Checklist.txt'], 'Lista corrigida')
  assert.equal(edited['Materiais.txt'], original['Materiais.txt'])
  assert.equal(edited['Email.txt'], original['Email.txt'])
})

test('o ZIP tem uma pasta com os três arquivos em UTF-8', () => {
  const files = documents({ ...parseMeeting(example), edits: { Resumo: 'Ação revisada ✓' } })
  const zip = unzipSync(zipContents('2026-12-19 - Reunião', files))
  assert.deepEqual(Object.keys(zip).sort(), ['2026-12-19 - Reunião/Checklist.txt', '2026-12-19 - Reunião/Email.txt', '2026-12-19 - Reunião/Materiais.txt'])
  assert.equal(strFromU8(zip['2026-12-19 - Reunião/Materiais.txt']), 'Ação revisada ✓')
})

test('aceita "Gravacao" e "Proxima reuniao" sem acento (defeito encontrado na 4.4)', () => {
  const sections = Object.fromEntries(meeting('Gravacao: https://exemplo.com/a\nProxima reuniao: sexta').sections)
  assert.deepEqual(sections['Gravação'], ['https://exemplo.com/a'])
  assert.deepEqual(sections['Próxima reunião'], ['sexta'])
  assert.equal(formatEmail({ subject: 'X', recipients: '', points: [], groups: [], recording: '', context: '', next: 'Proxima reuniao: sexta' }, '{{proxima}}'), 'Próxima call: sexta')
  assert.match(meeting('Destinatarios: Ana\nConversamos').email, /Olá, Ana!/)
})
