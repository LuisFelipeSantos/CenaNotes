import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { generateExample } from './helpers.js'

const screens = [
  ['celular pequeno', 320, 640], ['iPhone', 390, 844], ['celular deitado', 844, 390], ['tablet', 768, 1024],
  ['notebook', 1366, 768], ['monitor', 1920, 1080], ['monitor ultra', 2560, 1440],
]

const wcag = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']
async function axe(page, include) {
  // Espera a animação de troca de cores terminar antes de medir o contraste.
  await page.waitForTimeout(300)
  const builder = new AxeBuilder({ page }).withTags(wcag)
  const { violations } = await (include ? builder.include(include) : builder).analyze()
  return violations.map(item => `${item.id}: ${item.nodes.map(node => node.target.join(' ')).join(', ')}`)
}

for (const [name, width, height] of screens) {
  test(`${name} (${width}x${height}): sem rolagem lateral e sem elementos vazando`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await generateExample(page)
    for (const tab of ['Resumo', 'Checklist', 'E-mail']) {
      await page.getByRole('tab', { name: tab }).click()
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
      expect(overflow, `rolagem lateral na aba ${tab}`).toBe(false)
    }
    await page.getByRole('button', { name: 'Gemini', exact: true }).click()
    await page.locator('.chip').click()
    const box = await page.locator('#gemini-panel').boundingBox()
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(width)
  })
}

test('no celular, gerar leva até o resultado', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await generateExample(page)
  await expect(page.locator('#results-title')).toBeFocused()
  await expect(page.locator('#results-title')).toBeInViewport()
})

test('padrão claro mesmo com o aparelho no escuro; escuro fica lembrado', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByRole('button', { name: 'Usar tema escuro' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('button', { name: 'Usar tema claro' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

for (const theme of ['claro', 'escuro']) {
  test(`acessibilidade WCAG 2.2 AA no tema ${theme}`, async ({ page }) => {
    await generateExample(page)
    if (theme === 'escuro') await page.getByRole('button', { name: 'Usar tema escuro' }).click()
    expect(await axe(page)).toEqual([])
    await page.getByRole('button', { name: 'Editar' }).click()
    expect(await axe(page, 'dialog.editor')).toEqual([])
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Gemini', exact: true }).click()
    await page.locator('.chip').click()
    expect(await axe(page, 'header')).toEqual([])
  })
}
