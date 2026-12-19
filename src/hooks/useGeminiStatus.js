import { useEffect, useState } from 'react'
import { geminiStatus } from '../services/meetingService'

// undefined = verificando, null = servidor indisponível, objeto = resposta do servidor local.
export function useGeminiStatus(active) {
  const [status, setStatus] = useState()
  const [round, setRound] = useState(0)
  useEffect(() => {
    if (!active) return
    let current = true
    geminiStatus().then(value => { if (current) setStatus(value) })
    return () => { current = false }
  }, [active, round])
  return [status, () => setRound(count => count + 1)]
}
