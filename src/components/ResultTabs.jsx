import { documents } from '../services/downloadMeeting'
import CopyText from './CopyText'
import { Files, FileText, ListChecks, Mail, Check } from 'lucide-react'

const tabs = [['Resumo', FileText], ['Checklist', ListChecks], ['E-mail', Mail]]

function EmptyState({ tab }) {
  const descriptions = {
    Resumo: 'o resumo da reunião',
    Checklist: 'a lista de pendências',
    'E-mail': 'o e-mail de follow-up',
  }
  return <div className="empty">
    <div className="art" aria-hidden="true">
      <div className="sheet"><i/><i/><i/><i/></div><Check size={35}/>
    </div>
    <h3>Seu material aparecerá aqui</h3>
    <p>Preencha as notas e clique em <b>Gerar Materiais</b> para ver {descriptions[tab]}.</p>
  </div>
}

export default function ResultTabs({ materials, onSave, children, tab, onSelect }) {
  const files = materials && documents(materials)
  const options = {
    Resumo: ['Materiais.txt', 'Copiar resumo'],
    Checklist: ['Checklist.txt', 'Copiar para WhatsApp'],
    'E-mail': ['Email.txt', 'Copiar e-mail'],
  }
  const [file, label] = options[tab]
  return <section className="card results">
    <h2><Files/> Materiais gerados</h2>
    <div className="tabs">
      {tabs.map(([name, Icon]) =>
        <button key={name} aria-pressed={tab === name} onClick={() => onSelect(name)}>
          <Icon size={17}/>{name}
        </button>
      )}
    </div>
    {children}
    {!materials ? <EmptyState tab={tab}/> :
      <div className="output" aria-live="polite">
        <CopyText key={tab} tab={tab} text={files[file]} label={label} onSave={onSave}>
          {tab === 'Resumo' && !materials.edits?.Resumo && <>
            <h3>{materials.subject}</h3>
            {materials.sections.map(([title, items]) => <div key={title}>
              <h4>{title}</h4>
              <ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul>
            </div>)}
          </>}
        </CopyText>
      </div>}
  </section>
}
