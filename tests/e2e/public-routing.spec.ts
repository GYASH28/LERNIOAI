import { expect, test } from '@playwright/test'

const publicPaths = ['/', '/sign-in', '/sign-up', '/forgot-password', '/privacy', '/terms', '/support']

for (const path of publicPaths) {
  test(`${path} stays public`, async ({ page }) => {
    const response = await page.goto(path)
    expect(response?.status()).toBeLessThan(400)
    await expect(page).not.toHaveURL(/\/sign-in\?callbackUrl=/)
  })
}

test('dashboard stays protected and redirects cleanly to sign in', async ({ page }) => {
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/\/sign-in\?callbackUrl=/)
  await expect(page.getByRole('heading', { name: /sign in to lernio/i })).toBeVisible()
})

test('manifest and sitemap stay public', async ({ request }) => {
  const manifest = await request.get('/manifest.webmanifest')
  expect(manifest.status()).toBeLessThan(400)

  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.status()).toBeLessThan(400)
})


test('Quest landing offers independent study hubs and functional section links', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /study hard.*play smarter/i })).toBeVisible()
  for (const [name, href] of [['Stack Attack!', 'https://stackds.onrender.com'], ['Object Quest', 'https://oopquest.onrender.com'], ['Bit Quest', 'https://dtmquest.onrender.com']]) {
    const card = page.locator('article').filter({ has: page.getByRole('heading', { name, exact: true }) })
    await expect(card.getByRole('link', { name: /open study hub/i })).toHaveAttribute('href', href)
  }
  for (const id of ['study-hubs', 'workspace', 'faq']) await expect(page.locator('#' + id)).toHaveCount(1)
})
