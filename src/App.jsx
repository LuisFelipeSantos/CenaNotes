import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import MeetingForm from './components/MeetingForm'
import ResultTabs from './components/ResultTabs'
import { generateMaterials } from './services/meetingService'
import './App.css'

export default function App() {
  const [materials, setMaterials] = useState(null)
  const [tab, setTab] = useState('Resumo')

  function handleGenerate(meeting) {
    setMaterials(generateMaterials(meeting))
    setTab('Resumo')
  }

  return <>
    <header><div className="wrap row">
      <strong className="brand"><img src="/favicon.svg" width="38" alt="" />CenaNotes</strong>
      <span className="local"><ShieldCheck size={16}/> Processamento local</span>
    </div></header>
    <main className="wrap">
      <h1>Assistente de reuniões</h1>
      <p>Transforme suas notas de implantação em um resumo, um checklist e um e-mail de follow-up.</p>
      <div className="workspace">
        <MeetingForm onGenerate={handleGenerate} />
        <ResultTabs materials={materials} tab={tab} onSelect={setTab} />
      </div>
    </main>
  </>
}