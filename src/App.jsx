import { useRef, useState } from 'react'
import { example } from './data/mockMeeting'
import { ShieldCheck, Plus, FolderDown } from 'lucide-react'
import MeetingForm from './components/MeetingForm'
import ResultTabs from './components/ResultTabs'
import { generateMaterials } from './services/meetingService'
import { saveMeeting } from './services/saveMeeting'
import './App.css'

const blank = { client: '', type: '', notes: '' }

export default function App() {
  const dialog = useRef(null)
  const [useExample, setUseExample] = useState(false)
  const [form, setForm] = useState(blank)
  const [meeting, setMeeting] = useState(null)
  const [done, setDone] = useState([])
  const [tab, setTab] = useState('Resumo')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const changed = meeting && Object.keys(form).some(key => form[key] !== meeting.form[key])

  function generate() {
    if (!meeting || changed) {
      const materials = generateMaterials(form)
      setMeeting({ form, materials })
      setDone(materials.tasks.map(() => false))
      setMessage('')
    }
    setTab('Resumo')
  }

  function toggle(index) {
    setDone(previous => previous.map((checked, i) => i === index ? !checked : checked))
    setMessage('')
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
    setDone([])
    setMessage('')
    setTab('Resumo')
  }

  async function save(zip) {
    setSaving(true)
    try {
      setMessage(await saveMeeting(meeting.materials, done, zip))
    } catch (error) {
      if (error.name === 'AbortError') setMessage('Salvamento cancelado. Seus dados continuam na tela.')
      else if (zip) setMessage('Não foi possível baixar o ZIP. Confira as permissões de download.')
      else setMessage('Não foi possível gravar nessa pasta. Escolha uma subpasta com permissão de escrita ou clique em “Baixar ZIP”.')
    } finally {
      setSaving(false)
    }
  }

  return <>
    <dialog ref={dialog} aria-labelledby="confirm-title" aria-describedby="confirm-text">
      <h2 id="confirm-title">{useExample ? 'Usar dados de exemplo?' : 'Iniciar nova reunião?'}</h2>
      <p id="confirm-text">As notas e os materiais atuais serão removidos da tela. Os arquivos já salvos continuarão na pasta.</p>
      <div className="buttons">
        <button className="action" onClick={() => dialog.current.close()}>Cancelar</button>
        <button className="action primary" onClick={reset}>{useExample ? 'Usar exemplo' : 'Iniciar nova reunião'}</button>
      </div>
    </dialog>
    <header><div className="wrap row">
      <strong className="brand"><img src="/favicon.svg" width="38" alt="" />CenaNotes</strong>
      <span className="local"><ShieldCheck size={16}/> Processamento local</span>
    </div></header>
    <main className="wrap">
      <div className="row heading">
        <h1>Assistente de reuniões</h1>
        <button className="action" disabled={saving} onClick={() => confirmChange(false)}><Plus size={17}/>Nova reunião</button>
      </div>
      <p>Transforme suas anotações em um resumo, um checklist e um e-mail de follow-up.</p>
      <div className="workspace" inert={saving}>
        <MeetingForm form={form} setForm={setForm} onGenerate={generate} onExample={() => confirmChange(true)}/>
        <ResultTabs materials={meeting?.materials} done={done} onToggle={toggle}
          tab={tab} onSelect={setTab}>
          {meeting && <div className="export">
            <div className="buttons">
            <button className="action primary" disabled={changed || saving} onClick={() => save(false)}>
              <FolderDown size={17}/>{saving ? 'Salvando…' : 'Salvar reunião'}
            </button>
            {window.showDirectoryPicker && <button className="action" disabled={changed || saving}
              onClick={() => save(true)}>Baixar ZIP</button>}
            </div>
            <small role="status">{changed ? 'As notas ou os dados mudaram. Gere os materiais novamente antes de salvar.' :
              message || (window.showDirectoryPicker ? 'Escolha onde criar a pasta ou baixe os três documentos em ZIP.' :
                'Neste navegador, a pasta será baixada como ZIP. Extraia o arquivo para abrir os documentos.')}</small>
          </div>}
        </ResultTabs>
      </div>
    </main>
  </>
}
