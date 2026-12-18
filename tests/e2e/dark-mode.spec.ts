import { expect, test } from '@playwright/test'

for (const palette of ['aurora', 'paper']) {
  test(`system dark mode keeps ${palette} utilities readable and follows the OS`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
    await page.addInitScript((storedPalette) => {
      localStorage.setItem('lernio-theme-prefs', JSON.stringify({ appearance: 'system', palette: storedPalette }))
      sessionStorage.setItem('lernio-cinematic-intro-v4', 'complete')
    }, palette)
    await page.goto('/')
    const root = page.locator('html')
    await expect(root).toHaveAttribute('data-palette', palette)
    await expect(root).toHaveClass(/\bdark\b/)
    await expect(root).toHaveCSS('color-scheme', 'dark')

    const colors = await page.evaluate(() => {
      const utility = document.createElement('div')
      const token = document.createElement('div')
      utility.className = 'bg-card text-foreground border border-border'
      token.style.cssText = 'background-color:var(--card);color:var(--foreground);border-color:var(--border);border-style:solid'
      document.body.append(utility, token)
      const read = (el: HTMLElement) => {
        const style = getComputedStyle(el)
        return [style.backgroundColor, style.color, style.borderTopColor]
      }
      const result = [read(utility), read(token)]
      utility.remove()
      token.remove()
      return result
    })
    expect(colors[0]).toEqual(colors[1])

    await page.reload()
    await expect(root).toHaveCSS('color-scheme', 'dark')
    await page.emulateMedia({ colorScheme: 'light' })
    await expect(root).not.toHaveClass(/\bdark\b/)
    await expect(root).toHaveCSS('color-scheme', 'light')
  })
}
