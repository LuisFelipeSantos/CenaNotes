import { ArrowRight, NotebookPen, FileInput, Building2 } from 'lucide-react'

export default function MeetingForm({ mode, onMode, busy, error, form, setForm, onGenerate, onExample }) {

  function update(event) {
    const { name, value } = event.target
    setForm({ ...form, [name]: value })
  }

  return <form className="card" onSubmit={event => {
    event.preventDefault()
    onGenerate()
  }}>
    <fieldset disabled={busy} className="meeting-fields">
    <h2><NotebookPen/> Dados da reunião</h2>
    <div className="fields">
      <label>Cliente
        <span className="input"><Building2 size={17}/>
          <input name="client" value={form.client} onChange={update} placeholder="Nome da empresa"/>
        </span>
      </label>
      <label>Tipo de reunião (opcional)
        <input name="type" value={form.type} onChange={update} placeholder="Ex.: Treinamento"/>
      </label>
    </div>
    <div className="row">
      <label htmlFor="notes">Notas da reunião</label>
      <button type="button" className="example" onClick={onExample}><FileInput size={15}/> Usar exemplo</button>
    </div>
    <textarea id="notes" name="notes" value={form.notes} onChange={update}
      placeholder={'Cole ou digite suas anotações aqui…\n\nObjetivo: …\nPendência: …\nPróximo passo: …'}/>
    <div className="tabs modes" role="group" aria-label="Modo de geração">
      <button type="button" aria-pressed={mode === 'local'} onClick={() => onMode('local')}>Local</button>
      <button type="button" aria-pressed={mode === 'gemini'} onClick={() => onMode('gemini')}>Gemini</button>
    </div>
    {mode === 'local' ?
      <small>Use uma linha por tarefa com “Pendência:” ou “Tarefa [nome]:”.</small> :
      <small>Ao gerar, cliente, tipo e notas serão enviados ao Google. No plano gratuito, use apenas dados fictícios ou anonimizados, sem informações confidenciais.</small>}
    <button className="generate" disabled={!form.notes.trim()}>{busy ? 'Gerando materiais…' : 'Gerar Materiais'} <ArrowRight size={19}/></button>
    </fieldset>
    {error && <p role="alert">{error}</p>}
    <small>Nada é salvo automaticamente. Ao recarregar, os dados da tela serão perdidos.</small>
  </form>
}
