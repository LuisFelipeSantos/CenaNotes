import { useState } from 'react'
import { ArrowRight, NotebookPen, FileInput, Building2 } from 'lucide-react'

export default function MeetingForm({ demo, keyMissing, onOpenKey, template, setTemplate, include, setInclude, mode, onMode, busy, error, form, setForm, onGenerate, onExample }) {

  const [notice, setNotice] = useState('')

  function storeTemplate(remove) {
    try {
      if (remove) {
        localStorage.removeItem('cenanotes.emailTemplate')
        setTemplate('')
        setInclude(false)
      } else {
        localStorage.setItem('cenanotes.emailTemplate', template)
      }
      setNotice(remove ? 'Modelo apagado.' : 'Modelo salvo neste navegador.')
    } catch {
      setNotice('Não foi possível alterar o armazenamento deste navegador.')
    }
  }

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
    {!demo && <div className="tabs modes" role="group" aria-label="Modo de geração">
      <button type="button" aria-pressed={mode === 'local'} onClick={() => onMode('local')}>Local</button>
      <button type="button" aria-pressed={mode === 'gemini'} onClick={() => onMode('gemini')}>Gemini</button>
    </div>}
    {keyMissing && <p className="key-hint" role="status">
      Falta a chave do Gemini. <button type="button" className="example" onClick={onOpenKey}>Informar chave</button>
    </p>}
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
      placeholder={'Cole aqui o rascunho de anotações do Google Meet ou digite suas notas, uma por linha…\n\nObjetivo: …\nPendência: …\nPróximo passo: …'}/>
    {!demo && <div className="template">
      <label htmlFor="email-template">E-mail modelo (opcional)</label>
      <textarea id="email-template" value={template} maxLength={12000}
        placeholder="Cole um e-mail de exemplo sem dados pessoais. O Gemini poderá seguir o tom e a estrutura."
        onChange={event => { setTemplate(event.target.value); setNotice('') }}/>
      <div className="buttons">
        <button type="button" className="action" disabled={!template.trim()} onClick={() => storeTemplate(false)}>Salvar modelo</button>
        <button type="button" className="example" onClick={() => storeTemplate(true)}>Apagar modelo</button>
      </div>
      <small role="status">{notice || 'O modelo salvo fica disponível para quem usa este perfil do navegador.'}</small>
    </div>}
    {mode === 'gemini' && template.trim() && <label className="share-template">
      <input type="checkbox" checked={include} onChange={event => setInclude(event.target.checked)}/>
      Enviar também o e-mail modelo ao Gemini ao gerar
    </label>}
    {mode === 'local' ?
      <small>Aceita o rascunho do Gemini no Meet ou notas com “Pendência:”, “Tarefa [nome]:” e “Decisão:”.</small> :
      <small>Ao gerar, cliente, tipo e notas serão enviados ao Google. No plano gratuito, use apenas dados fictícios ou anonimizados, sem informações confidenciais.</small>}
    <button className="generate" disabled={!form.notes.trim() || keyMissing}>{busy ? 'Gerando materiais…' : 'Gerar Materiais'} <ArrowRight size={19}/></button>
    </fieldset>
    {error && <p role="alert">{error}</p>}
    <small>As notas e os resultados são descartados ao recarregar.</small>
  </form>
}
