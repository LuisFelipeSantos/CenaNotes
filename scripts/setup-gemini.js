import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { stdin, stdout } from 'node:process'
import { envFile, envName, validKey, withKey } from '../api/config.js'

const [major, minor] = process.versions.node.split('.').map(Number)
if (major < 22 || (major === 22 && minor < 12)) {
  console.error(`Use Node.js 22.12 ou superior. Versão atual: ${process.version}.`)
  process.exit(1)
}

// A chave é digitada sem eco. Com entrada redirecionada (pipe), lê o texto inteiro.
function ask(question) {
  stdout.write(question)
  return new Promise(resolve => {
    stdin.setEncoding('utf8')
    let value = ''
    if (!stdin.isTTY) {
      stdin.on('data', chunk => { value += chunk })
      stdin.on('end', () => resolve(value.trim()))
      return
    }
    stdin.setRawMode(true)
    stdin.resume()
    function onData(chunk) {
      for (const char of chunk) {
        if (char === '\r' || char === '\n') {
          stdin.setRawMode(false)
          stdin.pause()
          stdin.off('data', onData)
          stdout.write('\n')
          return resolve(value.trim())
        }
        if (char === '\u0003') process.exit(130)
        if (char === '\u007f' || char === '\b') value = value.slice(0, -1)
        else value += char
      }
    }
    stdin.on('data', onData)
  })
}

const file = envFile()
const current = await readFile(file, 'utf8').catch(() => '')
console.log('CenaNotes · configuração do Gemini (plano gratuito)')
console.log('Crie a chave em https://aistudio.google.com/apikey, em um projeto Free Tier sem faturamento.')
if (/^\s*GEMINI_API_KEY\s*=/m.test(current)) console.log('Já existe uma chave salva. Uma nova chave a substituirá.')
if (process.env[envName]) console.log(`Aviso: ${envName} está definida e tem prioridade sobre o arquivo.`)

const key = await ask('Cole a chave (Enter vazio cancela): ')
if (!key) {
  console.log('Nada alterado.')
} else if (!validKey(key)) {
  console.error('A chave parece inválida: use apenas letras, números, "-" e "_", com ao menos 20 caracteres. Nada foi salvo.')
  process.exit(1)
} else {
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, withKey(current, key), { mode: 0o600 })
  if (process.platform !== 'win32') await chmod(file, 0o600)
  console.log(`Chave salva em ${file}.`)
  console.log('Não é preciso reiniciar o servidor. Nunca compartilhe esse arquivo.')
}
