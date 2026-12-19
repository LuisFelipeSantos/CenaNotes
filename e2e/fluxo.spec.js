import { expect, test } from '@playwright/test'
import { strFromU8, unzipSync } from 'fflate'
import { readFile } from 'node:fs/promises'
import { clipboard, generateExample } from './helpers.js'

test('gera os três materiais a partir do exemplo', async ({ page }) => {
  await generateExample(page)
  await expect(page.locator('.output h3')).toHaveText('R2 — Configuração | Aurora Digital')
  await page.getByRole('tab', { name: 'Checklist' }).click()
  await expect(page.locator('.copy-text')).toContainText('*Pendências — R2 — Configuração | Aurora Digital*')
  await page.getByRole('tab', { name: 'E-mail' }).click()
  await expect(page.locator('.copy-text')).toContainText('Olá, pessoal!')
})

test('editar vale só para a aba; cancelar e Esc preservam o original', async ({ page }) => {
  await generateExample(page)
  const original = await page.locator('.copy-text').innerText()
  await page.getByRole('button', { name: 'Editar' }).click()
  await page.locator('dialog.editor textarea').fill('Rascunho descartado')
  await page.getByRole('button', { name: 'Cancelar' }).last().click()
  await expect.poll(() => page.locator('.copy-text').innerText()).toBe(original)

  await page.getByRole('button', { name: 'Editar' }).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog.editor')).not.toBeVisible()

  await page.getByRole('tab', { name: 'Checklist' }).click()
  await page.getByRole('button', { name: 'Editar' }).click()
  await expect(page.getByRole('button', { name: 'Salvar alterações' })).toBeDisabled()
  await page.locator('dialog.editor textarea').fill('Olá!\n• Item corrigido')
  await page.getByRole('button', { name: 'Salvar alterações' }).click()
  await expect(page.locator('.copy-text')).toHaveText('Olá!\n• Item corrigido')
  await page.getByRole('button', { name: 'Copiar para WhatsApp' }).click()
  expect(await clipboard(page)).toBe('Olá!\n• Item corrigido')

  await page.getByRole('tab', { name: 'Resumo' }).click()
  await expect.poll(() => page.locator('.copy-text').innerText()).toBe(original)
})

test('o ZIP traz os três arquivos iguais ao que está na tela', async ({ page }) => {
  await generateExample(page)
  await page.getByRole('tab', { name: 'E-mail' }).click()
  await page.getByRole('button', { name: 'Editar' }).click()
  await page.locator('dialog.editor textarea').fill('Assunto: X\n\nCorpo corrigido')
  await page.getByRole('button', { name: 'Salvar alterações' }).click()
  const screen = {}
  for (const [tab, name] of [['Resumo', 'Materiais.txt'], ['Checklist', 'Checklist.txt'], ['E-mail', 'Email.txt']]) {
    await page.getByRole('tab', { name: tab }).click()
    await page.getByRole('button', { name: /^Copiar/ }).click()
    screen[name] = await clipboard(page)
  }
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Baixar ZIP' }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^\d{4}-\d{2}-\d{2} - R2 — Configuração - Aurora Digital - .+\.zip$/)
  const zip = unzipSync(await readFile(await file.path()))
  const names = Object.keys(zip)
  expect(names).toHaveLength(3)
  for (const [name, text] of Object.entries(screen)) {
    const path = names.find(entry => entry.endsWith('/' + name))
    expect(strFromU8(zip[path])).toBe(text)
  }
  expect(screen['Email.txt']).toBe('Assunto: X\n\nCorpo corrigido')
})

test('mudar as notas esconde o resultado e Nova reunião limpa a tela', async ({ page }) => {
  await generateExample(page)
  await page.locator('#notes').fill('Outra anotação')
  await expect(page.getByRole('button', { name: 'Baixar ZIP' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Nova reunião' }).click()
  await page.getByRole('button', { name: 'Iniciar nova reunião' }).click()
  await expect(page.locator('#notes')).toHaveValue('')
})

test('abas funcionam pelo teclado', async ({ page }) => {
  await generateExample(page)
  await page.getByRole('tab', { name: 'Resumo' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Checklist' })).toBeFocused()
  await expect(page.getByRole('tab', { name: 'Checklist' })).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('End')
  await expect(page.getByRole('tab', { name: 'E-mail' })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Resumo' })).toBeFocused()
})

test('lê o rascunho de anotações do Google Meet sem usar o Gemini', async ({ page }) => {
  const notes = await readFile(new URL('../tests/fixtures/meet-ficticio.txt', import.meta.url), 'utf8')
  await page.goto('/')
  await page.locator('#notes').fill(notes)
  await page.getByRole('button', { name: /gerar materiais/i }).click()
  await expect(page.locator('.detected')).toContainText('Google Meet')
  await expect(page.locator('.output h3')).toHaveText('Implantação R1 | Padaria Sol Nascente')
  for (const title of ['Objetivo', 'Pontos da reunião', 'Decisões', 'Pendências', 'Próxima reunião'])
    await expect(page.locator('.output h4', { hasText: title })).toBeVisible()
  await page.getByRole('tab', { name: 'Checklist' }).click()
  await expect(page.locator('.copy-text')).toContainText('• Marina Alves: Enviar as fotos dos produtos em boa resolução (até qui, 10/12)')
  await page.getByRole('tab', { name: 'E-mail' }).click()
  await expect(page.locator('.copy-text')).toContainText('Olá, Marina e Paulo!')
  await expect(page.locator('.copy-text')).toContainText('Próxima call: Quinta-feira, 10/12')
})
