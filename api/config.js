import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { parseEnv } from 'node:util'

// Variável própria do app: GEMINI_API_KEY é usada por outras ferramentas e poderia ser uma chave paga.
export const envName = 'CENANOTES_GEMINI_API_KEY'
export const envFile = () => join(homedir(), '.cenanotes', 'gemini.env')
export const validKey = key => /^[A-Za-z0-9_-]{20,}$/.test(key)

// Impressão curta (12 caracteres do hash) para a tela saber se a chave mudou. Não permite recuperar a chave.
export const fingerprint = key => createHash('sha256').update(key).digest('hex').slice(0, 12)

// Prioridade: variável de ambiente do processo e, depois, o arquivo na pasta do usuário.
export async function readKey(env = process.env, read = readFile, file = envFile()) {
  const fromEnv = env[envName]?.trim()
  if (fromEnv) return { key: fromEnv, source: 'env' }
  const config = await read(file, 'utf8').catch(() => '')
  const key = parseEnv(config).GEMINI_API_KEY?.trim()
  return key ? { key, source: 'file' } : { key: '', source: '' }
}

// Diz quais formas de chave existem (sem ler o valor para fora): variável de ambiente e arquivo.
export async function listKeys(env = process.env, read = readFile, file = envFile()) {
  const config = await read(file, 'utf8').catch(() => '')
  return { env: Boolean(env[envName]?.trim()), file: Boolean(parseEnv(config).GEMINI_API_KEY?.trim()) }
}

// Troca só a linha da chave e preserva o restante do arquivo.
export function withKey(config, key) {
  const lines = config.split(/\r?\n/).filter(line => line.trim() && !/^\s*GEMINI_API_KEY\s*=/.test(line))
  return [...lines, 'GEMINI_API_KEY=' + key].join('\n') + '\n'
}
