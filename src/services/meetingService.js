import { parseMeeting } from '../utils/meetingParser'

export async function generateMaterials(meeting, mode, apiKey = '') {
  if (mode === 'local') return parseMeeting(meeting)
  const response = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(apiKey ? { ...meeting, apiKey } : meeting),
  })
  const result = await response.json()
  if (!response.ok) throw Object.assign(new Error(result.error), { code: result.code })
  return result
}

// Consulta se o servidor local tem uma chave do Gemini. Falhas devolvem null (estado desconhecido).
export async function geminiStatus() {
  try {
    const response = await fetch('/api/generate/status')
    return response.ok ? await response.json() : null
  } catch {
    return null
  }
}

// Pede ao servidor local que consulte o Google. Não envia notas. Nunca lança erro.
export async function testConnection(apiKey = '') {
  try {
    const response = await fetch('/api/generate/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(apiKey ? { apiKey } : {}),
    })
    const result = await response.json()
    return response.ok ? { ok: true } : { error: result.error, code: result.code }
  } catch {
    return { error: 'Servidor local indisponível. Confira se o CenaNotes está rodando com npm run dev.', code: 'server' }
  }
}
