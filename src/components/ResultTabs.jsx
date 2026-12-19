import { useRef } from 'react'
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

export default function ResultTabs({ materials, onSave, children, tab, onSelect, busy, sectionRef }) {
  const buttons = useRef({})
  const files = materials && documents(materials)
  const options = {
    Resumo: ['Materiais.txt', 'Copiar resumo'],
    Checklist: ['Checklist.txt', 'Copiar para WhatsApp'],
    'E-mail': ['Email.txt', 'Copiar e-mail'],
  }
  const [file, label] = options[tab]
  const ids = name => 'tab-' + name.normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase()

  // Setas, Home e End trocam de aba, como em um controle de abas nativo.
  function keys(event) {
    const names = tabs.map(([name]) => name)
    const index = names.indexOf(tab)
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: names.length - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    const name = names[(next + names.length) % names.length]
    onSelect(name)
    buttons.current[name]?.focus()
  }
  return <section className="card results" ref={sectionRef} aria-labelledby="results-title" aria-busy={busy}>
    <h2 id="results-title" tabIndex={-1}><Files/> Materiais gerados</h2>
    <div className="tabs" role="tablist" aria-label="Materiais" onKeyDown={keys}>
      {tabs.map(([name, Icon]) =>
        <button key={name} type="button" role="tab" id={ids(name)} aria-selected={tab === name} aria-controls="results-panel"
          tabIndex={tab === name ? 0 : -1} ref={node => { buttons.current[name] = node }} onClick={() => onSelect(name)}>
          <Icon size={17} aria-hidden="true"/>{name}
        </button>
      )}
    </div>
    <div id="results-panel" role="tabpanel" aria-labelledby={ids(tab)} className="panel">
    {children}
    {busy ? <p className="loading" role="status">Gerando materiais…</p> : !materials ? <EmptyState tab={tab}/> :
      <div className="output" aria-live="polite">
        {materials.source === 'meet' && <p className="detected">Rascunho de anotações do Google Meet reconhecido. Confira as pendências e decisões antes de enviar.</p>}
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
    </div>
  </section>
}
