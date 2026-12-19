import { useRef, useState } from 'react'
import { example } from './data/mockMeeting'
import { ShieldCheck, Plus, FolderDown } from 'lucide-react'
import MeetingForm from './components/MeetingForm'
import ResultTabs from './components/ResultTabs'

import { generateMaterials } from './services/meetingService'
import { downloadMeeting } from './services/downloadMeeting'
import './App.css'

const blank = { client: '', type: '', notes: '' }

export default function App() {
  const dialog = useRef(null)
  const [template, setTemplate] = useState(() => {
    try { return localStorage.getItem('cenanotes.emailTemplate') || '' }
    catch { return '' }
  })
  const [include, setInclude] = useState(false)
  const [useExample, setUseExample] = useState(false)
  const [form, setForm] = useState(blank)
  const [meeting, setMeeting] = useState(null)
  const [tab, setTab] = useState('Resumo')
  const [message, setMessage] = useState('')
  const [mode, setMode] = useState('local')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const emailTemplate = mode === 'gemini' && include ? template.trim() : ''
  const changed = meeting && (meeting.emailTemplate !== emailTemplate || mode !== meeting.mode || Object.keys(form).some(key => form[key] !== meeting.form[key]))

  async function generate() {
    if (busy) return
    setTab('Resumo')
    if (meeting && !changed) return
    setBusy(true)
    setError('')
    try {
      const materials = await generateMaterials({ ...form, emailTemplate }, mode)
      setMeeting({ form, materials, mode, emailTemplate })
      setMessage('')
    } catch (err) {
      setError(err instanceof TypeError || err instanceof SyntaxError ?
        'Servidor indisponível. Confira se o CenaNotes está rodando com npm run dev.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  function confirmChange(withExample) {
    if (withExample && !meeting && !Object.values(form).some(Boolean)) {
      setForm(example)
      return
    }
    setUseExample(withExample)
    dialog.current.showModal()
  }

  function reset() {
    dialog.current.close()
    setForm(useExample ? example : blank)
    setMeeting(null)
    setMode('local')
    setInclude(false)
    setError('')
    setMessage('')
    setTab('Resumo')
  }

  const materials = changed ? null : meeting?.materials

  function saveEdit(text) {
    const edits = { ...materials.edits, [tab]: text }
    setMeeting({ ...meeting, materials: { ...materials, edits } })
    setMessage('Alteração aplicada nesta página. Baixe o ZIP para guardar a nova versão.')
  }

  function download() {
    try {
      downloadMeeting(materials)
      setMessage('Download solicitado. Extraia o ZIP para acessar os três documentos.')
    } catch {
      setMessage('Não foi possível baixar o ZIP. Confira as permissões de download.')
    }
  }

  return <>
    <dialog ref={dialog} aria-labelledby="confirm-title" aria-describedby="confirm-text">
      <h2 id="confirm-title">{useExample ? 'Usar dados de exemplo?' : 'Iniciar nova reunião?'}</h2>
      <p id="confirm-text">As notas e os materiais atuais serão removidos da tela. Os arquivos já baixados serão mantidos.</p>
      <div className="buttons">
        <button className="action" onClick={() => dialog.current.close()}>Cancelar</button>
        <button className="action primary" onClick={reset}>{useExample ? 'Usar exemplo' : 'Iniciar nova reunião'}</button>
      </div>
    </dialog>
    <header><div className="wrap row">
      <strong className="brand"><img src="/favicon.svg" width="38" alt="" />CenaNotes</strong>
      <span className="local">{mode === 'local' ? <><ShieldCheck size={16}/> Processamento local</> : 'Gemini · Google'}</span>
    </div></header>
    <main className="wrap">
      <div className="row heading">
        <h1>Assistente de reuniões</h1>
        <button className="action" disabled={busy} onClick={() => confirmChange(false)}><Plus size={17}/>Nova reunião</button>
      </div>
      <p>Transforme suas anotações em um resumo, um checklist e um e-mail de follow-up.</p>
      <div className="workspace">
        <MeetingForm template={template} setTemplate={setTemplate} include={include} setInclude={setInclude}
          mode={mode} busy={busy} error={error} onMode={value => {
          setMode(value)
          setError('')
        }} form={form} setForm={setForm} onGenerate={generate} onExample={() => confirmChange(true)}/>
        <ResultTabs materials={materials} onSave={saveEdit}
          tab={tab} onSelect={setTab}>
          {meeting && !changed && <div className="export">
            <button className="action primary" onClick={download}>
              <FolderDown size={17}/>Baixar ZIP
            </button>
            <small role="status">{
              message || 'O ZIP contém o resumo, o checklist e o e-mail.'}</small>
          </div>}
        </ResultTabs>
      </div>
    </main>
  </>
}
