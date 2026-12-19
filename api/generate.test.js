import test from 'node:test'
import assert from 'node:assert/strict'
import { generate } from './generate.js'

const form = { client: '', type: '', notes: 'Revisar o plano.' }
const mock = data => async (_, options) => {
  assert.equal(options.headers['x-goog-api-key'], 'test')
  const text = JSON.stringify(data)
  return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text }] } }] })
}

test('adapta o JSON ao checklist e omite decisões ausentes', async () => {
  const data = { subject: 'Plano', summary: ['Revisão'], decisions: [], tasks: ['Revisar'], recipients: 'Ana e Rui', context: 'Segue o resumo da nossa call', points: ['Revisão'], groups: [{team: 'Do cliente', items: ['Ana: Revisar']}], next: 'Próxima call: sexta', recording: 'https://example.org/' }
  const [status, result] = await generate(form, 'test', mock(data))
  assert.equal(status, 200)
  assert.deepEqual(result.tasks, data.tasks)
  assert.equal(result.sections.length, 2)
  assert.ok(result.email.includes('Olá, Ana e Rui!'))
  assert.ok(result.email.includes('Do cliente:\n- Ana: Revisar'))
  assert.ok(!result.email.includes('https://'))
  assert.ok(!result.email.includes('Segue o resumo Segue'))
  assert.ok(result.email.includes('Próxima call: sexta'))
})

test('rejeita resposta incompleta', async () => {
  await assert.rejects(generate(form, 'test', mock({})))
})

test('avisa sobre cota sem repetir a requisição nem repassar detalhes privados', async () => {
  let calls = 0
  const [status, message] = await generate(form, 'test', async () => {
    calls++
    return new Response('private', { status: 429 })
  })
  assert.equal(calls, 1)
  assert.equal(status, 429)
  assert.doesNotMatch(message, /private/)
})

test('usa o e-mail gerado quando há referência de estilo', async () => {
  const email = 'Assunto: Plano\n\nCombinados da semana'
  const data = { email, subject: 'Plano', summary: ['Revisão'], decisions: [], tasks: [] }
  const [, result] = await generate({ ...form, emailTemplate: 'Exemplo' }, 'test', mock(data))
  assert.equal(result.email, email)
  assert.equal(result.emailTemplate, undefined)
})
