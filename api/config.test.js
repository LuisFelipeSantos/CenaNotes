import test from 'node:test'
import assert from 'node:assert/strict'
import { envName, fingerprint, listKeys, readKey, validKey, withKey } from './config.js'
import { check, generate, handler } from './generate.js'
import { Readable } from 'node:stream'

const file = text => async () => text
const missing = async () => { throw new Error('ENOENT') }

test('a variável de ambiente tem prioridade sobre o arquivo', async () => {
  const result = await readKey({ [envName]: ' chave-do-ambiente ' }, file('GEMINI_API_KEY=chave-do-arquivo'))
  assert.deepEqual(result, { key: 'chave-do-ambiente', source: 'env' })
})

test('GEMINI_API_KEY do sistema não é usada, para evitar chave paga de outra ferramenta', async () => {
  const result = await readKey({ GEMINI_API_KEY: 'chave-de-outra-ferramenta' }, missing)
  assert.deepEqual(result, { key: '', source: '' })
})

test('lê o arquivo quando não há variável e informa quando falta', async () => {
  assert.deepEqual(await readKey({}, file('GEMINI_API_KEY=abc123\n')), { key: 'abc123', source: 'file' })
  assert.deepEqual(await readKey({}, missing), { key: '', source: '' })
  assert.deepEqual(await readKey({}, file('OUTRA=1')), { key: '', source: '' })
})

test('withKey troca só a linha da chave e preserva o resto', () => {
  const result = withKey('OUTRA=1\r\nGEMINI_API_KEY=antiga\n\n', 'nova-chave')
  assert.equal(result, 'OUTRA=1\nGEMINI_API_KEY=nova-chave\n')
  assert.equal(withKey('', 'k'), 'GEMINI_API_KEY=k\n')
})

test('validKey aceita o formato da chave e rejeita espaços, quebras e textos curtos', () => {
  assert.ok(validKey('AIza' + 'a1_-'.repeat(8)))
  for (const bad of ['', 'curta', 'tem espaço 12345678901234567890', 'abc\nGEMINI_API_KEY=x12345678901234567890', 'aspas"12345678901234567890'])
    assert.ok(!validKey(bad), bad)
})

function call({ method = 'GET', url = '/status', address = '127.0.0.1', host = 'localhost:5173' } = {}) {
  return new Promise(resolve => {
    const req = { method, url, headers: { host }, socket: { remoteAddress: address } }
    const res = { writeHead: status => { res.status = status }, end: body => resolve({ status: res.status, body }) }
    handler(req, res)
  })
}

test('a rota de status informa só se há chave, nunca a chave', async () => {
  process.env[envName] = 'segredo-que-nao-pode-vazar-123456'
  try {
    const { status, body } = await call()
    assert.equal(status, 200)
    const data = JSON.parse(body)
    assert.deepEqual({ ...data, fingerprint: '' }, { configured: true, source: 'env', sources: { env: true, file: false }, fingerprint: '' })
    assert.equal(data.fingerprint, fingerprint('segredo-que-nao-pode-vazar-123456'))
    assert.doesNotMatch(body, /segredo/)
  } finally {
    delete process.env[envName]
  }
})

test('a rota de status recusa acesso fora de localhost', async () => {
  assert.equal((await call({ address: '192.168.0.10' })).status, 403)
  assert.equal((await call({ host: 'exemplo.com' })).status, 403)
})

function post(payload, { host = 'localhost:5173', path = '/' } = {}) {
  return new Promise(resolve => {
    const req = Readable.from([JSON.stringify(payload)])
    Object.assign(req, { method: 'POST', url: path, headers: { host, origin: 'http://' + host, 'content-type': 'application/json' }, socket: { remoteAddress: '127.0.0.1' } })
    const res = { writeHead: status => { res.status = status }, end: body => resolve({ status: res.status, body }) }
    handler(req, res)
  })
}

const sent = { client: '', type: '', notes: 'Revisar o plano.', emailTemplate: '' }
const gemini = { subject: 'Plano', summary: ['Revisão'], decisions: [], tasks: [], recipients: '', context: '', points: [], groups: [], next: '', recording: '' }

test('chave de uso único: vale só na requisição, tem prioridade e não vai ao Google como conteúdo', async () => {
  const real = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, options) => {
    calls.push(options)
    return Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(gemini) }] } }] })
  }
  process.env[envName] = 'chave-do-ambiente-1234567890'
  const typed = 'AIzaSyDIGITADA_ficticia_1234567890'
  try {
    const { status, body } = await post({ ...sent, apiKey: ` ${typed} ` })
    assert.equal(status, 200)
    assert.equal(calls.length, 1)
    assert.equal(calls[0].headers['x-goog-api-key'], typed)
    assert.ok(!calls[0].body.includes(typed), 'a chave não pode ir no conteúdo enviado ao Google')
    assert.ok(!body.includes(typed), 'a chave não pode voltar na resposta')
    // sem chave digitada, volta a usar a do ambiente
    await post(sent)
    assert.equal(calls[1].headers['x-goog-api-key'], 'chave-do-ambiente-1234567890')
  } finally {
    globalThis.fetch = real
    delete process.env[envName]
  }
})

test('chave de uso único inválida é recusada sem chamar o Google nem repetir a chave', async () => {
  const real = globalThis.fetch
  let called = false
  globalThis.fetch = async () => { called = true; return new Response('{}') }
  try {
    for (const apiKey of ['curta', 'tem espaço no meio 1234567890123', 42]) {
      const { status, body } = await post({ ...sent, apiKey })
      assert.equal(status, 400)
      assert.ok(!body.includes('espaço no meio'))
    }
    assert.equal(called, false)
  } finally {
    globalThis.fetch = real
  }
})

test('listKeys diz quais formas existem sem expor valores', async () => {
  assert.deepEqual(await listKeys({}, missing), { env: false, file: false })
  assert.deepEqual(await listKeys({ [envName]: 'x' }, file('GEMINI_API_KEY=y')), { env: true, file: true })
  assert.deepEqual(await listKeys({ [envName]: '  ' }, file('GEMINI_API_KEY=y')), { env: false, file: true })
})

const reply = (status, body = {}) => async () => Response.json(body, { status })
const gform = { client: '', type: '', notes: 'Revisar.' }

test('erros do Google viram mensagens claras com código, sem repassar o corpo', async () => {
  const cases = [
    [429, {}, 429, 'quota'],
    [400, { error: { details: [{ reason: 'API_KEY_INVALID' }] } }, 400, 'key_invalid'],
    [403, { error: { message: 'segredo-do-google' } }, 400, 'key_invalid'],
    [401, {}, 400, 'key_invalid'],
    [400, { error: { message: 'User location is not supported' } }, 400, 'region'],
    [400, { error: { message: 'schema ruim' } }, 400, 'request'],
    [404, {}, 502, 'model'],
    [503, {}, 502, 'unavailable'],
  ]
  for (const [google, body, status, code] of cases) {
    for (const run of [() => generate(gform, 'k', reply(google, body)), () => check('k', reply(google, body))]) {
      const [got, message, gotCode] = await run()
      assert.equal(got, status, JSON.stringify([google, body]))
      assert.equal(gotCode, code)
      assert.doesNotMatch(message, /segredo-do-google|schema ruim/)
    }
  }
})

test('o teste de conexão devolve ok quando o Google aceita a chave e não envia notas', async () => {
  let seen
  const [status, result] = await check('minha-chave', async (url, options) => { seen = { url, options }; return Response.json({ name: 'models/x' }) })
  assert.equal(status, 200)
  assert.deepEqual(result, { ok: true })
  assert.equal(seen.options.headers['x-goog-api-key'], 'minha-chave')
  assert.equal(seen.options.body, undefined)
})

test('a rota /test usa a chave digitada, recusa chave inválida e avisa quando não há chave', async () => {
  const real = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, options) => { calls.push({ url, key: options.headers['x-goog-api-key'] }); return Response.json({}) }
  const typed = 'AIzaSyTESTE_ficticia_1234567890'
  try {
    const ok = await post({ apiKey: typed }, { path: '/test' })
    assert.equal(ok.status, 200)
    assert.equal(calls.length, 1)
    assert.equal(calls[0].key, typed)
    assert.doesNotMatch(ok.body, /AIza/)
    const bad = await post({ apiKey: 'curta' }, { path: '/test' })
    assert.equal(bad.status, 400)
    assert.equal(JSON.parse(bad.body).code, 'key_format')
    assert.equal(calls.length, 1)
    const none = await post({}, { path: '/test' })
    assert.equal(none.status, 503)
    assert.equal(JSON.parse(none.body).code, 'no_key')
  } finally {
    globalThis.fetch = real
  }
})

test('quando o Google recusa a chave a geração devolve o código key_invalid', async () => {
  const real = globalThis.fetch
  globalThis.fetch = async () => Response.json({ error: { details: [{ reason: 'API_KEY_INVALID' }] } }, { status: 400 })
  try {
    const { status, body } = await post({ ...sent, apiKey: 'AIzaSyRECUSADA_ficticia_1234567890' })
    assert.equal(status, 400)
    assert.equal(JSON.parse(body).code, 'key_invalid')
    assert.doesNotMatch(body, /RECUSADA/)
  } finally {
    globalThis.fetch = real
  }
})

test('a impressão da chave é curta, estável, muda com a chave e não a revela', () => {
  const a = fingerprint('AIzaSyUMA_ficticia_1234567890')
  assert.equal(a.length, 12)
  assert.equal(a, fingerprint('AIzaSyUMA_ficticia_1234567890'))
  assert.notEqual(a, fingerprint('AIzaSyOUTRA_ficticia_1234567890'))
  assert.doesNotMatch(a, /AIza/)
})
