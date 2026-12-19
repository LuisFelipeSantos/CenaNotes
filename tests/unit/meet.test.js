import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { isMeetNotes, parseMeetNotes } from '../../src/utils/meetNotes.js'
import { formatDay, resolveDate, rewriteDecision, shorten, splitDeadline, trimClauses } from '../../src/utils/meetText.js'
import { parseMeeting } from '../../src/utils/meetingParser.js'
import { checklistText } from '../../src/utils/checklist.js'
import { example } from '../../src/data/mockMeeting.js'

// Rascunhos fictícios com a mesma estrutura das "Anotações do Gemini" do Google Meet.
const pt = readFileSync(new URL('../fixtures/meet-ficticio.txt', import.meta.url), 'utf8')
const en = readFileSync(new URL('../fixtures/meet-ficticio-en.txt', import.meta.url), 'utf8')
const local = notes => parseMeeting({ client: '', type: '', notes })

test('reconhece o rascunho do Meet e não confunde com notas simples', () => {
  assert.equal(isMeetNotes(pt), true)
  assert.equal(isMeetNotes(en), true)
  assert.equal(isMeetNotes(example.notes), false)
  assert.equal(isMeetNotes('Resumo do dia: revisamos tudo\nPendência: enviar'), false)
})

test('título, data, objetivo e pontos saem do cabeçalho e do Resumo', () => {
  const meet = parseMeetNotes(pt)
  assert.equal(meet.type, 'Implantação R1')
  assert.equal(meet.client, 'Padaria Sol Nascente')
  assert.equal(meet.date, '03/12')
  assert.equal(meet.headline, 'Configuração inicial do catálogo e definição do fluxo de aprovação de pedidos')
  assert.deepEqual(meet.points.map(point => point.split(':')[0]), ['Catálogo e Produtos', 'Pedidos e Aprovação'])
})

test('pendências por pessoa, sem repetir as "Unassigned" que já têm dono, com compromissos e prazos', () => {
  const tasks = parseMeetNotes(pt).tasks.map(task => [task.owner || '-', task.base, task.due])
  assert.deepEqual(tasks, [
    ['Marina Alves', 'Enviar as fotos dos produtos em boa resolução.', 'qui, 10/12'],
    ['Marina Alves', 'Revisar os preços dos produtos sob encomenda antes de liberar o catálogo.', ''],
    ['Paulo', 'Cadastrar os vendedores com celular e e-mail para o primeiro acesso.', ''],
    ['-', 'Definir o horário de corte dos pedidos do dia seguinte.', ''],
    ['Carlos Souza', 'Enviar o resumo das pendências pelo WhatsApp de Marina Alves.', ''],
  ])
})

test('decisões reescritas: junta repetidas, explica "concordou com a proposta" e ignora o encerramento', () => {
  assert.deepEqual(parseMeetNotes(pt).decisions, [
    'Ficou combinado exigir aprovação do gerente para pedidos acima de R$ 500, permitindo orçamentos livres para os vendedores.',
    'Ficou combinado fazer o primeiro pedido de teste ao abrir a próxima reunião.',
  ])
})

test('próxima reunião, destinatários, sem marcas de tempo nem rodapé', () => {
  const meet = parseMeetNotes(pt)
  assert.equal(meet.next, 'Quinta-feira, 10/12')
  assert.equal(meet.recipients, 'Marina e Paulo')
  const all = JSON.stringify(meet)
  assert.doesNotMatch(all, /\(\d{2}:\d{2}:\d{2}\)/)
  assert.doesNotMatch(all, /Revise as anotações|Como está a qualidade|convidado|Anexos/)
})

test('o modo Local monta resumo, checklist e e-mail a partir do rascunho', () => {
  const result = local(pt)
  assert.equal(result.source, 'meet')
  assert.equal(result.subject, 'Implantação R1 | Padaria Sol Nascente')
  assert.deepEqual(result.sections.map(([title]) => title), ['Objetivo', 'Pontos da reunião', 'Decisões', 'Pendências', 'Próxima reunião'])
  assert.match(checklistText(result), /• Marina Alves: Enviar as fotos dos produtos em boa resolução \(até qui, 10\/12\)/)
  assert.match(checklistText(result), /• Responsável a definir: Definir o horário de corte/)
  assert.deepEqual(Object.fromEntries(result.sections)['Próxima reunião'], ['Quinta-feira, 10/12'])
  assert.match(result.email, /^Assunto: Implantação R1 \| Padaria Sol Nascente\n\nOlá, Marina e Paulo!/)
  assert.match(result.email, /O que foi feito:\n- Os produtos foram importados/)
  assert.match(result.email, /Marina Alves:\n- Enviar as fotos dos produtos em boa resolução \(até qui, 10\/12\)/)
  assert.match(result.email, /- Ficou combinado exigir aprovação do gerente/)
  assert.match(result.email, /Próxima call: Quinta-feira, 10\/12/)
  // As decisões que já aparecem nos pontos do Resumo não se repetem no e-mail.
  assert.equal(result.email.match(/exigir aprovação do gerente/g).length, 1)
  assert.doesNotMatch(result.email, /Combinado:|concordou/)
  assert.match(result.email, /Carlos Souza:\n- Enviar o resumo das pendências/)
})

test('Cliente e Tipo preenchidos têm prioridade sobre o título do rascunho', () => {
  const result = parseMeeting({ client: 'Sol Nascente', type: 'R1', notes: pt })
  assert.equal(result.subject, 'R1 | Sol Nascente')
})

test('rascunho em inglês', () => {
  const meet = parseMeetNotes(en)
  assert.equal(meet.client, 'Blue Lake Bakery')
  assert.equal(meet.date, '03/12')
  assert.deepEqual(meet.tasks.map(task => task.owner), ['Jamie Lee'])
  assert.equal(meet.next, 'Thursday, 10/12')
  assert.equal(meet.tasks[0].due, 'qui, 10/12')
  assert.deepEqual(meet.decisions, ['Decided to require manager approval for orders above $500.'])
})

test('notas simples aceitam "Decisão:" e ignoram marcas de tempo', () => {
  const result = local('Conversamos sobre o catálogo (00:01:02)\nDecisão: Exigir aprovação acima de R$ 500\nPendência: Enviar fotos')
  const sections = Object.fromEntries(result.sections)
  assert.deepEqual(sections['Pontos da reunião'], ['Conversamos sobre o catálogo'])
  assert.deepEqual(sections['Decisões'], ['Exigir aprovação acima de R$ 500'])
  assert.match(result.email, /Combinado: Exigir aprovação/)
})

test('reescreve decisões narradas', () => {
  assert.equal(rewriteDecision('Ana e Rui concordam em ativar a aprovação de cadastros.'), 'Ficou combinado ativar a aprovação de cadastros.')
  assert.equal(rewriteDecision('Ana e Rui discutem os acessos, decidindo manter o administrador atual.'), 'Ficou decidido manter o administrador atual.')
  assert.equal(rewriteDecision('A gerente decidiu adiar o lançamento.'), 'Ficou decidido adiar o lançamento.')
  assert.equal(rewriteDecision('O consultor definiu que os vídeos serão enviados.'), 'Ficou definido que os vídeos serão enviados.')
  assert.equal(rewriteDecision('Rui sugeriu testar um pedido. Proposta aceita.'), 'Ficou combinado testar um pedido.')
  assert.equal(rewriteDecision('Texto sem padrão'), 'Texto sem padrão.')
})

test('prazos viram datas a partir da data da reunião', () => {
  const base = new Date(2026, 10, 12)
  assert.equal(formatDay(resolveDate('terça-feira, dia 17', base)), 'ter, 17/11')
  assert.equal(formatDay(resolveDate('dia 3', base)), 'qui, 03/12')
  assert.equal(formatDay(resolveDate('sexta-feira', base)), 'sex, 13/11')
  assert.equal(formatDay(resolveDate('20/01', base)), 'qua, 20/01')
  assert.equal(resolveDate('terça-feira', null), null)
  assert.deepEqual(splitDeadline('Cadastrar as condições até a próxima reunião marcada para terça-feira, dia 17.', base), { text: 'Cadastrar as condições.', due: 'ter, 17/11' })
  assert.deepEqual(splitDeadline('Alinhar as tabelas antes do próximo treinamento.', base, new Date(2026, 10, 17)), { text: 'Alinhar as tabelas.', due: 'ter, 17/11' })
  assert.deepEqual(splitDeadline('Testar antes de ativar os vendedores.', base), { text: 'Testar antes de ativar os vendedores.', due: '' })
})

test('encurta frases longas no limite de uma oração', () => {
  assert.equal(shorten('Verificar com o Marcos se é possível reduzir a quantidade de tabelas de preço a serem utilizadas pela loja.'), 'Verificar com o Marcos se é possível reduzir a quantidade de tabelas de preço')
  assert.equal(shorten('Atualizar as tabelas de preço no sistema, aguardar a integração com o pedido e realizar a ativação manual.'), 'Atualizar as tabelas de preço no sistema')
  assert.equal(shorten('Frase curta.'), 'Frase curta')
  assert.equal(trimClauses('Ficou decidido manter o acesso de administrador geral no e-mail principal enquanto o código interno fica com a outra pessoa para os lançamentos, além de excluir cadastros duplicados e revisar os acessos antigos da equipe.'), 'Ficou decidido manter o acesso de administrador geral no e-mail principal enquanto o código interno fica com a outra pessoa para os lançamentos.')
})
