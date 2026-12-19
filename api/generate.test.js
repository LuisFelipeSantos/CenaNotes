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
  const data = { subject: 'Plano', summary: ['Revisão'], decisions: [], tasks: ['Revisar'], email: 'Assunto: Plano' }
  const [status, result] = await generate(form, 'test', mock(data))
  assert.equal(status, 200)
  assert.deepEqual(result.tasks, data.tasks)
  assert.equal(result.sections.length, 2)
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
