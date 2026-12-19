import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { strFromU8, unzipSync } from 'fflate'
import { readFile } from 'node:fs/promises'

// Testa o site de demonstração já gerado, servido como arquivos estáticos (como no GitHub Pages).
// Só roda quando DEMO_URL é informada; o workflow de publicação faz isso antes de publicar.
const url = process.env.DEMO_URL
test.skip(!url, 'Defina DEMO_URL para testar o site de demonstração.')

for (const [width, height] of [[390, 844], [1366, 900]]) {
  test(`demonstração estática em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    const failed = []
    const api = []
    page.on('response', response => { if (response.status() >= 400) failed.push(response.status() + ' ' + response.url()) })
    page.on('request', request => { if (request.url().includes('/api/')) api.push(request.url()) })
    await page.goto(url)
    await expect(page.locator('.demo-note')).toContainText('Demonstração')
    await expect(page.getByRole('button', { name: 'Gemini', exact: true })).toHaveCount(0)
    await expect(page.locator('#email-template')).toHaveCount(0)
    expect(await page.locator('.brand img').evaluate(image => image.naturalWidth)).toBeGreaterThan(0)
    await expect(page.locator('.footer')).toContainText(/CenaNotes v\d+\.\d+\.\d+/)

    await page.getByRole('button', { name: /usar exemplo/i }).click()
    await page.getByRole('button', { name: /gerar materiais/i }).click()
    await expect(page.locator('.output h3')).toHaveText('R2 — Configuração | Aurora Digital')
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Baixar ZIP' }).click()
    const zip = unzipSync(await readFile(await (await download).path()))
    expect(Object.keys(zip)).toHaveLength(3)
    expect(strFromU8(zip[Object.keys(zip).find(name => name.endsWith('Checklist.txt'))])).toContain('*Pendências')

    for (const theme of ['claro', 'escuro']) {
      if (theme === 'escuro') await page.getByRole('button', { name: 'Usar tema escuro' }).click()
      await page.waitForTimeout(300)
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
      expect(violations.map(item => item.id), `acessibilidade no tema ${theme}`).toEqual([])
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
    expect(failed).toEqual([])
    expect(api).toEqual([])
  })
}
