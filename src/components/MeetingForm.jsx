import { useState } from 'react'
import { ArrowRight, NotebookPen, FileInput, Building2 } from 'lucide-react'
import { example } from '../data/mockMeeting'

export default function MeetingForm({ onGenerate }) {
  const [form, setForm] = useState({ client: '', type: '', notes: '' })

  function update(event) {
    const { name, value } = event.target
    setForm({ ...form, [name]: value })
  }

  return <form className="card" onSubmit={event => {
    event.preventDefault()
    onGenerate(form)
  }}>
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
      <button type="button" className="example" onClick={() => {
        if (Object.values(form).every(value => !value.trim()) || window.confirm('Substituir os dados atuais pelo exemplo?')) setForm(example)
      }}><FileInput size={15}/> Usar exemplo</button>
    </div>
    <textarea id="notes" name="notes" value={form.notes} onChange={update}
      placeholder={'Cole ou digite suas anotações aqui…\n\nObjetivo: …\nPendência: …\nPróximo passo: …'}/>
    <small>Comece cada tarefa com “Pendência:” em uma nova linha.</small>
    <button className="generate" disabled={!form.notes.trim()}>Gerar Materiais <ArrowRight size={19}/></button>
  </form>
}
