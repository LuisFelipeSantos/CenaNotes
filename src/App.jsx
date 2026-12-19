import { useRef, useState } from 'react'
import { example } from './data/mockMeeting'
import { ShieldCheck, Plus, FolderDown } from 'lucide-react'
import MeetingForm from './components/MeetingForm'
import ResultTabs from './components/ResultTabs'
import GeminiStatus from './components/GeminiStatus'
import ThemeToggle from './components/ThemeToggle'
import { useGeminiStatus } from './hooks/useGeminiStatus'
import { keyFailures, useGeminiLink } from './hooks/useGeminiLink'

import { generateMaterials } from './services/meetingService'
import { downloadMeeting } from './services/downloadMeeting'
import { demo, repository, version } from './config'
import './App.css'

const blank = { client: '', type: '', notes: '' }

export default function App() {
  const dialog = useRef(null)
  const results = useRef(null)
  const [template, setTemplate] = useState(() => {
    try { return localStorage.getItem('cenanotes.emailTemplate') || '' }
    catch { return '' }
  })
  const [include, setInclude] = useState(false)
  const [sessionKey, setSessionKey] = useState('')
  const [keyOpen, setKeyOpen] = useState(false)
  const [errorCode, setErrorCode] = useState('')
  const [useExample, setUseExample] = useState(false)
  const [form, setForm] = useState(blank)
  const [meeting, setMeeting] = useState(null)
  const [tab, setTab] = useState('Resumo')
  const [message, setMessage] = useState('')
  const [mode, setMode] = useState('local')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [status, recheck] = useGeminiStatus(mode === 'gemini')
  const { link, markOk, markBad, clear } = useGeminiLink(status, sessionKey)
  const keyMissing = mode === 'gemini' && status?.configured === false && !sessionKey.trim()
  const keyError = mode === 'gemini' && keyFailures.includes(errorCode)
  const emailTemplate = mode === 'gemini' && include ? template.trim() : ''
  const changed = meeting && (meeting.emailTemplate !== emailTemplate || mode !== meeting.mode || Object.keys(form).some(key => form[key] !== meeting.form[key]))

  async function generate() {
    if (busy) return
    setTab('Resumo')
    if (meeting && !changed) return
    setBusy(true)
    setError('')
    setErrorCode('')
    try {
      const materials = await generateMaterials({ ...form, emailTemplate }, mode, mode === 'gemini' ? sessionKey.trim() : '')
      setMeeting({ form, materials, mode, emailTemplate })
      setMessage('')
      if (mode === 'gemini') markOk('generate')
      // Em uma coluna (celular e tablet em pé), o resultado fica abaixo do formulário: leva a pessoa até ele.
      requestAnimationFrame(() => {
        const section = results.current
        if (!section || section.getBoundingClientRect().top < window.innerHeight * 0.6) return
        const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        section.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
        section.querySelector('h2')?.focus({ preventScroll: true })
      })
    } catch (err) {
      const code = err instanceof TypeError || err instanceof SyntaxError ? 'server' : err.code || ''
      setErrorCode(code)
      if (mode === 'gemini' && keyFailures.includes(code)) { markBad(err.message, code, 'generate'); setKeyOpen(true); recheck() }
      setError(err instanceof TypeError || err instanceof SyntaxError ?
        'Servidor indisponível. Confira se o CenaNotes está rodando com npm run dev.' : err.message)
    } finally {
      setBusy(false)
    }
  }

  function changeKey(value) {
    setSessionKey(value)
    clear()
    setError('')
    setErrorCode('')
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
    <a className="skip" href="#notes" onClick={event => { event.preventDefault(); document.getElementById('notes')?.focus() }}>Pular para as notas</a>
    <header><div className="wrap row">
      <strong className="brand"><img src={import.meta.env.BASE_URL + 'favicon.svg'} width="38" alt="" /><span className="brand-name">CenaNotes</span></strong>
      <div className="tools">
        <ThemeToggle/>
        {mode === 'local' ? <span className="local"><ShieldCheck size={16} aria-hidden="true"/><span className="wide">Processamento local</span><span className="narrow">Local</span></span> :
          <GeminiStatus status={status} link={link} sessionKey={sessionKey} onKey={changeKey} errorCode={errorCode}
            open={keyOpen} setOpen={setKeyOpen} onRecheck={recheck} onClear={clear}
            onTested={result => result.ok ? markOk('test') : markBad(result.error, result.code, 'test')}/>}
      </div>
    </div></header>
    <main className="wrap" id="conteudo">
      {demo && <p className="demo-note" role="note">
        <b>Demonstração.</b> Tudo roda no seu navegador e nada é enviado. O modo Gemini funciona só quando o CenaNotes roda no seu computador. <a href={repository + '#como-usar-no-seu-computador'}>Veja como instalar</a>.
      </p>}
      <div className="row heading">
        <h1>Assistente de reuniões</h1>
        <button className="action" disabled={busy} onClick={() => confirmChange(false)}><Plus size={17}/>Nova reunião</button>
      </div>
      <p>Transforme suas anotações em um resumo, um checklist e um e-mail de follow-up.</p>
      <div className="workspace">
        <MeetingForm demo={demo} keyMissing={keyMissing} onOpenKey={() => { recheck(); setKeyOpen(true) }} template={template} setTemplate={setTemplate} include={include} setInclude={setInclude}
          mode={mode} busy={busy} error={keyError ? '' : error} onMode={value => {
          setMode(value)
          setError('')
          setErrorCode('')
        }} form={form} setForm={setForm} onGenerate={generate} onExample={() => confirmChange(true)}/>
        <ResultTabs materials={materials} onSave={saveEdit} busy={busy} sectionRef={results}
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
    <footer className="wrap footer">
      <span>CenaNotes v{version}</span>
      <a href={repository}>Código no GitHub</a>
      <a href={repository + '/releases'}>Versões</a>
    </footer>
  </>
}
