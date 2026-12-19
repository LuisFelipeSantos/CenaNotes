import { expect, test } from '@playwright/test'
import { materials, stubGenerate } from './helpers.js'

const key = 'AIzaSyTESTE_ficticia_1234567890'

async function geminiMode(page) {
  await page.goto('/')
  await page.getByRole('button', { name: /usar exemplo/i }).click()
  await page.getByRole('button', { name: 'Gemini', exact: true }).click()
}

test('sem chave: selo avisa, Gerar fica bloqueado e o painel ensina as três formas', async ({ page }) => {
  await geminiMode(page)
  await expect(page.locator('.chip')).toContainText('sem chave')
  await expect(page.getByRole('button', { name: /gerar materiais/i })).toBeDisabled()
  await page.getByRole('button', { name: 'Informar chave' }).click()
  const panel = page.locator('#gemini-panel')
  await expect(panel.locator('.conn strong')).toHaveText('Não conectado')
  for (const text of ['npm run setup:gemini', 'CENANOTES_GEMINI_API_KEY', 'gemini.env', 'Colar aqui'])
    await expect(panel).toContainText(text)
  await expect(panel.locator('details')).toHaveAttribute('open', '')
})

test('chave na tela: libera, conecta após gerar e nunca fica salva no navegador', async ({ page }) => {
  await geminiMode(page)
  let sent
  await page.route('**/api/generate', route => {
    if (route.request().method() !== 'POST') return route.fallback()
    sent = route.request().postDataJSON()
    return route.fulfill({ json: materials })
  })
  await page.locator('.chip').click()
  await page.locator('#session-key').fill(key)
  await expect(page.locator('.chip')).toContainText('chave da tela')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /gerar materiais/i }).click()
  await expect(page.locator('.copy-text')).toBeVisible()
  expect(sent.apiKey).toBe(key)
  await expect(page.locator('.chip')).toContainText('conectado')
  const stored = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, document.cookie]))
  expect(stored).not.toContain('AIza')
})

test('chave recusada abre o painel com a explicação; limite gratuito aparece no formulário', async ({ page }) => {
  await geminiMode(page)
  await page.locator('.chip').click()
  await page.locator('#session-key').fill(key)
  await page.keyboard.press('Escape')
  await stubGenerate(page, 400, { error: 'O Google recusou a chave.', code: 'key_invalid' })
  await page.getByRole('button', { name: /gerar materiais/i }).click()
  await expect(page.locator('#gemini-panel .conn strong')).toHaveText('Chave recusada')
  await expect(page.locator('.chip')).toContainText('chave com problema')

  await page.keyboard.press('Escape')
  await page.unrouteAll()
  await stubGenerate(page, 429, { error: 'O limite gratuito do Gemini foi atingido.', code: 'quota' })
  await page.locator('#notes').fill('Outra nota')
  await page.getByRole('button', { name: /gerar materiais/i }).click()
  await expect(page.locator('form [role=alert]')).toHaveText('O limite gratuito do Gemini foi atingido.')
  await expect(page.locator('#gemini-panel')).toHaveCount(0)
})

test('o servidor real recusa chave com formato inválido sem chamar o Google', async ({ page }) => {
  await geminiMode(page)
  await page.locator('.chip').click()
  await page.locator('#session-key').fill('curta')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /gerar materiais/i }).click()
  await expect(page.locator('#gemini-panel .conn')).toContainText('A chave informada parece inválida')
})
