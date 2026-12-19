import { useEffect, useRef, useState } from 'react'
import { CircleAlert, CircleCheck, Copy, ExternalLink, KeyRound, Loader } from 'lucide-react'
import { testConnection } from '../services/meetingService'
import { keyFailures } from '../hooks/useGeminiLink'

const names = { screen: 'Campo desta tela (só esta sessão)', env: 'Variável de ambiente', file: 'Arquivo local' }
const short = { screen: 'chave da tela', env: 'chave da variável', file: 'chave do arquivo' }

function Command({ text }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }
  return <span className="command"><code>{text}</code>
    <button type="button" onClick={copy} aria-label={'Copiar ' + text}><Copy size={13}/>{copied ? 'Copiado' : 'Copiar'}</button>
  </span>
}

export default function GeminiStatus({ status, link, sessionKey, onKey, errorCode, open, setOpen, onRecheck, onClear, onTested }) {
  const box = useRef(null)
  const input = useRef(null)
  const [running, setRunning] = useState(false)
  const typed = sessionKey.trim()
  const found = { screen: Boolean(typed), env: Boolean(status?.sources?.env), file: Boolean(status?.sources?.file) }
  const inUse = Object.keys(names).find(name => found[name]) || ''
  const problem = keyFailures.includes(errorCode) || Boolean(link && !link.ok && keyFailures.includes(link.code))

  useEffect(() => {
    if (!open) return
    input.current?.focus({ preventScroll: true })
    function close(event) {
      if (event.key === 'Escape' || (event.type === 'mousedown' && !box.current?.contains(event.target))) setOpen(false)
    }
    document.addEventListener('keydown', close)
    document.addEventListener('mousedown', close)
    return () => {
      document.removeEventListener('keydown', close)
      document.removeEventListener('mousedown', close)
    }
  }, [open, setOpen])

  const when = link?.at && new Date(link.at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  const reason = { test: 'O Google aceitou a chave no teste.', generate: 'A última geração funcionou com esta chave.', saved: 'Esta chave já funcionou em ' + when + '.' }
  let tone, label, title, text
  if (status === undefined) [tone, label, title, text] = ['wait', 'verificando', 'Verificando…', 'Procurando a chave do Gemini.']
  else if (status === null) [tone, label, title, text] = ['bad', 'sem servidor', 'Servidor indisponível', 'Não foi possível verificar a chave. Confira se o CenaNotes está rodando com npm run dev.']
  else if (link?.ok) [tone, label, title, text] = ['ok', 'conectado', 'Conectado ao Gemini', reason[link.via] + ' Em uso: ' + names[inUse] + '.']
  else if (link && keyFailures.includes(link.code)) [tone, label, title, text] = ['bad', 'chave com problema', 'Chave recusada', link.message]
  else if (link) [tone, label, title, text] = ['warn', short[inUse], 'Não foi possível confirmar', link.message]
  else if (inUse) [tone, label, title, text] = ['warn', short[inUse], 'Chave encontrada', 'Em uso: ' + names[inUse] + '. Ela passa a contar como conectada assim que você gerar os materiais com sucesso ou clicar em Testar conexão.']
  else [tone, label, title, text] = ['bad', 'sem chave', 'Não conectado', 'Nenhuma chave foi encontrada. Informe a chave por uma das três formas abaixo.']
  const Icon = tone === 'ok' ? CircleCheck : tone === 'wait' ? Loader : CircleAlert

  async function run() {
    setRunning(true)
    const result = await testConnection(typed)
    setRunning(false)
    onTested(result)
  }

  return <div className="gemini-wrap" ref={box}>
    <button type="button" className={'chip ' + tone} aria-expanded={open} aria-controls="gemini-panel"
      onClick={() => { if (!open) onRecheck(); setOpen(!open) }}>
      <i aria-hidden="true"/> <KeyRound size={15}/> Gemini · {label}
    </button>
    {open && <div id="gemini-panel" className="gemini-panel" role="dialog" aria-label="Conexão com o Gemini">
      <div className={'conn ' + tone} role="status">
        <Icon size={20}/>
        <div><strong>{title}</strong><p>{text}</p></div>
      </div>
      <ul className="sources" aria-label="Formas de informar a chave">
        {Object.keys(names).map(name => <li key={name}>
          <span>{names[name]}</span>
          <span className={found[name] ? 'yes' : 'no'}>{found[name] ? 'chave encontrada' : 'sem chave'}{inUse === name && ' · em uso'}</span>
        </li>)}
      </ul>
      <small>Quando há mais de uma, vale a primeira da lista.</small>
      <label htmlFor="session-key">Colar a chave aqui (uso único)</label>
      <input id="session-key" ref={input} type="password" autoComplete="off" spellCheck={false} value={sessionKey}
        placeholder="Cole a chave do plano gratuito" onChange={event => onKey(event.target.value)}/>
      <small>{typed ? 'Fica só na memória desta página e some ao recarregar. Não é salva.' : 'Não é gravada no computador nem no navegador.'}</small>
      <div className="buttons">
        <button type="button" className="action" disabled={!inUse || running} onClick={run}>{running ? 'Testando…' : link?.ok ? 'Testar de novo' : 'Testar conexão'}</button>
        <button type="button" className="action" onClick={() => { onClear(); onRecheck() }}>Verificar novamente</button>
        {typed && <button type="button" className="example" onClick={() => onKey('')}>Esquecer chave</button>}
      </div>
      <details open={!inUse || problem}>
        <summary>Como obter e informar a chave</summary>
        <ol>
          <li>Crie a chave no <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio <ExternalLink size={12}/></a>, em um projeto <b>Free Tier</b> sem faturamento, e copie o texto da chave.</li>
        </ol>
        <h4>1. Colar aqui, uso único</h4>
        <p>Cole no campo acima. A chave some ao recarregar a página.</p>
        <h4>2. Variável de ambiente</h4>
        <p>No PowerShell, na pasta do projeto, antes de iniciar o servidor:</p>
        <Command text={'$env:CENANOTES_GEMINI_API_KEY="sua-chave"'}/>
        <Command text="npm run dev"/>
        <p>Vale só nessa janela do terminal. No macOS ou Linux, use <code>export CENANOTES_GEMINI_API_KEY=sua-chave</code>.</p>
        <h4>3. Arquivo local, fica guardada</h4>
        <p>Jeito fácil: no terminal da pasta do projeto, rode o comando e cole a chave.</p>
        <Command text="npm run setup:gemini"/>
        <p>Jeito manual: crie o arquivo <code>%USERPROFILE%\.cenanotes\gemini.env</code> com uma linha:</p>
        <Command text="GEMINI_API_KEY=sua-chave"/>
        <p>Depois clique em <b>Verificar novamente</b> e em <b>Testar conexão</b>. Não é preciso reiniciar o servidor. Nunca compartilhe a chave.</p>
      </details>
    </div>}
  </div>
}
