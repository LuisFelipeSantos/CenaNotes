import { useRef, useState } from 'react'
import { Copy, Pencil } from 'lucide-react'

export default function CopyText({ tab, text, label, onSave, children }) {
  const dialog = useRef(null)
  const [draft, setDraft] = useState('')
  const [feedback, setFeedback] = useState('')

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setFeedback(tab === 'Checklist' ? 'Mensagem copiada! Cole no WhatsApp.' : tab + ' copiado!')
    } catch {
      setFeedback('Cópia bloqueada. Selecione o texto abaixo e copie manualmente.')
    }
  }

  function edit() {
    setDraft(text)
    setFeedback('')
    dialog.current.showModal()
  }

  return <>
    <div className="buttons">
      <button className="action" onClick={edit}><Pencil size={16}/>Editar</button>
      <button className="action" onClick={copy}><Copy size={16}/>{label}</button>
    </div>
    <small role="status">{feedback}</small>
    <div className="copy-text">{children || text}</div>
    <dialog className="editor" ref={dialog} aria-labelledby="edit-title">
      <h2 id="edit-title">Editar {tab.toLowerCase()}</h2>
      <textarea aria-label={tab} value={draft} onChange={event => setDraft(event.target.value)}/>
      <small>A edição vale apenas para esta aba. Não envia dados ao Gemini.</small>
      <div className="buttons">
        <button className="action" onClick={() => dialog.current.close()}>Cancelar</button>
        <button className="action primary" disabled={!draft.trim() || draft === text} onClick={() => {
          dialog.current.close()
          onSave(draft)
        }}>Salvar alterações</button>
      </div>
    </dialog>
  </>
}
