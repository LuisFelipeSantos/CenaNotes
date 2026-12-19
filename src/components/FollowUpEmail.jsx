import { useState } from 'react'
import { Copy } from 'lucide-react'

export default function FollowUpEmail({ email }) {
  const [feedback, setFeedback] = useState('')

  async function copy() {
    try {
      await navigator.clipboard.writeText(email)
      setFeedback('E-mail copiado!')
    } catch {
      setFeedback('Cópia bloqueada. Selecione o texto abaixo e copie manualmente.')
    }
  }

  return <>
    <button className="action" onClick={copy}><Copy size={16}/>Copiar e-mail</button>
    <small role="status">{feedback}</small>
    <div className="email">{email}</div>
  </>
}
