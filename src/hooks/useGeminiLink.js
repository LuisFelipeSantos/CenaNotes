import { useState } from 'react'

const storeKey = 'cenanotes.verifiedKey'
export const keyFailures = ['no_key', 'key_invalid', 'key_format']

function read() {
  try { return JSON.parse(localStorage.getItem(storeKey)) } catch { return null }
}

function write(value) {
  try {
    if (value) localStorage.setItem(storeKey, JSON.stringify(value))
    else localStorage.removeItem(storeKey)
  } catch { /* sem armazenamento */ }
}

// Origem da chave em uso: a digitada na tela, depois a variável de ambiente, depois o arquivo.
export function activeSource(status, sessionKey) {
  return sessionKey.trim() ? 'screen' : status?.source || ''
}

// Lembra se a chave já funcionou. Guarda só uma impressão curta da chave (nunca a chave) e a hora.
// Se a chave guardada mudar, a impressão não confere e o app volta a pedir confirmação.
export function useGeminiLink(status, sessionKey) {
  const [result, setResult] = useState(null)
  const [saved, setSaved] = useState(read)
  const active = activeSource(status, sessionKey)

  function markOk(via) {
    const at = Date.now()
    setResult({ ok: true, via, source: active, at })
    if (active && active !== 'screen' && status?.fingerprint) {
      const value = { fingerprint: status.fingerprint, at }
      write(value)
      setSaved(value)
    }
  }

  function markBad(message, code, via) {
    setResult({ ok: false, via, source: active, code, message })
    if (keyFailures.includes(code)) {
      write(null)
      setSaved(null)
    }
  }

  const remembered = active && active !== 'screen' && saved?.fingerprint && saved.fingerprint === status?.fingerprint ?
    { ok: true, via: 'saved', source: active, at: saved.at } : null
  const link = result?.source === active ? result : remembered
  return { link, markOk, markBad, clear: () => setResult(null) }
}
