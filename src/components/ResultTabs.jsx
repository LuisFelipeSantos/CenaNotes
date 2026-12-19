import { Files, FileText, ListChecks, Mail, Check, Square } from 'lucide-react'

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

export default function ResultTabs({ materials, tab, onSelect }) {
  return <section className="card results">
    <h2><Files/> Materiais gerados</h2>
    <div className="tabs">
      {tabs.map(([name, Icon]) =>
        <button key={name} aria-pressed={tab === name} onClick={() => onSelect(name)}>
          <Icon size={17}/>{name}
        </button>
      )}
    </div>
    {!materials ? <EmptyState tab={tab}/> :
      <div className="output" aria-live="polite">
        {tab === 'Resumo' && <>
          <h3>{materials.subject}</h3>
          {materials.sections.map(([title, items]) => <div key={title}>
            <h4>{title}</h4>
            <ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul>
          </div>)}
        </>}
        {tab === 'Checklist' && (materials.tasks.length ?
          materials.tasks.map((task, index) => <div className="task" key={index}><Square size={17}/>{task}</div>) :
          'Nenhuma tarefa identificada. Use “Pendência:” no início da linha.')}
        {tab === 'E-mail' && materials.email}
      </div>}
  </section>
}