import { expect } from '@playwright/test'

export async function generateExample(page) {
  await page.goto('/')
  await page.getByRole('button', { name: /usar exemplo/i }).click()
  await page.getByRole('button', { name: /gerar materiais/i }).click()
  await expect(page.locator('.copy-text')).toBeVisible()
}

export const clipboard = page => page.evaluate(() => navigator.clipboard.readText())

// Respostas simuladas do servidor local, para testar sem chamar o Google.
export async function stubGenerate(page, status, body) {
  await page.route('**/api/generate', route =>
    route.request().method() === 'POST' ? route.fulfill({ status, json: body }) : route.fallback())
}

export const materials = { subject: 'Plano', sections: [['Resumo', ['Revisão do plano']]], tasks: ['Ana: revisar'], email: 'Assunto: Plano\n\nCorpo' }
