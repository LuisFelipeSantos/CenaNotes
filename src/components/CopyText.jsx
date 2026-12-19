import { useState } from 'react'
import { Copy } from 'lucide-react'

export default function CopyText({ text, label, success }) {
  const [feedback, setFeedback] = useState('')

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setFeedback(success)
    } catch {
      setFeedback('Cópia bloqueada. Selecione o texto abaixo e copie manualmente.')
    }
  }

  return <>
    <button className="action" onClick={copy}><Copy size={16}/>{label}</button>
    <small role="status">{feedback}</small>
    <div className="copy-text">{text}</div>
  </>
}
