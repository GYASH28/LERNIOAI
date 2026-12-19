import { expect, test } from '@playwright/test'

test('students can change semester across profile, settings and study routes', async ({ page, baseURL }) => {
  test.skip(!baseURL || !['localhost', '127.0.0.1'].includes(new URL(baseURL!).hostname), 'Only use a local fixture')
  test.skip(!process.env.LERNIO_TEST_EMAIL || !process.env.LERNIO_TEST_PASSWORD, 'Needs a test student')
  test.setTimeout(120000)
  await page.goto('/sign-in?callbackUrl=%2Fprofile')
  await page.getByLabel('Email').fill(process.env.LERNIO_TEST_EMAIL!)
  await page.getByLabel('Password').fill(process.env.LERNIO_TEST_PASSWORD!)
  await page.getByRole('button', { name: /^sign in$/i }).click()
  const term = page.getByRole('combobox', { name: 'Current semester' })
  await expect(term).toHaveValue('3', { timeout: 25000 })
  // Chromium sends secure session cookies to loopback. The request client does not.
  const profile = () => page.evaluate(async () => {
    const response = await fetch('/api/user')
    if (!response.ok) throw Error('Profile request failed: ' + response.status)
    return (await response.json()).data
  })
  const patch = (semesterNumber: number) => page.evaluate(async semesterNumber =>
    (await fetch('/api/user', { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ semesterNumber }) })).status, semesterNumber)
  const original = await profile()
  try {
    expect(await patch(7)).toBe(400)
    await term.selectOption('4')
    await page.route('**/api/user', route => route.fulfill({ status: 503, json: { ok: false } }), { times: 1 })
    const save = page.getByRole('button', { name: 'Save Profile' })
    await save.click()
    await expect(page.getByText('Could not save. Check your details and try again.')).toBeVisible()
    await expect(save).toBeEnabled()
    await save.click()
    await expect(page.getByText(/Semester 4 saved/)).toBeVisible()
    await page.reload()
    await expect(term).toHaveValue('4')
    expect(await profile()).toMatchObject({ semesterNumber: 4, id: original.id, departmentCode: original.departmentCode })
    await page.goto('/practice')
    await expect(page.getByText('Semester 4 / Self-check')).toBeVisible()
    await page.goto('/materials')
    await page.getByRole('button', { name: 'My semester · 4' }).click()
    await expect(page.getByRole('combobox', { name: 'Semester' })).toHaveValue('4')
    await expect(page.locator('.catalog-term')).toHaveCount(1)
    for (const code of ['R23CP2406', 'R23CP2407', 'R23CP2408']) {
      await expect(page.locator('.catalog-term').getByText(code, { exact: true })).toBeVisible()
    }
    await page.goto('/revision')
    await expect(page.getByRole('combobox', { name: 'Semester', exact: true })).toHaveValue('4')
    await page.goto('/dashboard')
    const greeting = page.getByRole('main').locator('.desk-greeting')
    await expect(greeting).toHaveCount(1)
    await expect(greeting).toBeVisible()
    await expect(greeting).toContainText('Semester 4')
    await page.getByRole('link', { name: 'Change semester' }).click()
    await expect(term).toHaveValue('4')
    await term.selectOption('3')
    await page.getByRole('button', { name: 'Save semester' }).click()
    await expect(page.getByText(/Semester 3 saved/)).toBeVisible()
    await page.reload()
    await expect(term).toHaveValue('3')
    expect((await profile()).semesterNumber).toBe(3)
  } finally {
    await patch(original.semesterNumber)
  }
})
