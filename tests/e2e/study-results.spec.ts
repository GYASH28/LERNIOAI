import { expect, test } from '@playwright/test'

test('tutor fallback, targeted practice and recent rounds connect', async ({page}) => {
  test.skip(!process.env.LERNIO_TEST_EMAIL || !process.env.LERNIO_TEST_PASSWORD, 'Requires a local test student')
  test.setTimeout(120_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/api/ai/status', route => route.fulfill({ json: { ok: true, data: { available: false } } }))
  await page.goto('/sign-in?callbackUrl=%2Ftutor')
  await page.getByLabel('Email').fill(process.env.LERNIO_TEST_EMAIL!)
  await page.getByLabel('Password').fill(process.env.LERNIO_TEST_PASSWORD!)
  await page.getByRole('button',{name:/^sign in$/i}).click()
  const search = page.getByRole('searchbox', {name:'Search lesson notes'})
  await search.fill('stacks')
  await search.press('Enter')
  await expect(page.getByRole('searchbox', { name: 'Search subjects and lessons' })).toHaveValue('stacks')
  await page.goto('/tutor')
  await page.getByRole('link', { name: 'Watch how stacks work' }).click()
  await expect(page.getByRole('tabpanel', { name: 'Videos' }).locator('video')).toBeVisible()

  await page.goto('/analytics')
  await page.getByRole('button', {name:/Data Structures/i}).first().click()
  await expect(page.locator('.question-subject').first()).toHaveAttribute('data-requested', 'true')
  const quiz = page.waitForResponse(res => res.url().includes('/api/quiz/generate?'))
  await page.locator('.question-subject').first().click()
  const body = await (await quiz).json()
  const questions = body.data?.questions ?? body.questions
  expect(questions).toHaveLength(5)
  for (const [i, question] of questions.entries()) {
    const choice = i === 0 ? (question.answer + 1) % question.options.length : question.answer
    await page.locator('main button.w-full').nth(choice).click()
    await page.getByRole('button',{name:i === 4 ? 'Finish' : /Next/}).click()
  }
  await expect(page.getByRole('link', {name:'See recent scores'})).toBeVisible()
  await page.getByRole('button',{name:'Retry missed (1)'}).click()
  await expect(page.getByText('Question 1 / 1')).toBeVisible()
  await page.goto('/exams')
  await page.getByRole('button',{name:/Quick Quiz/}).click()
  await page.locator('.question-subject').first().click()
  for (let i=0; i<5; i++) {
    await page.locator('main button.w-full').first().click()
    await page.getByRole('button',{name:i === 4 ? 'Submit Exam' : /Next/}).click()
  }
  await page.getByRole('link',{name:'See recent scores'}).click()
  const recent = page.locator('section').filter({has:page.getByRole('heading',{name:'Recent scores'})}).last()
  await expect(recent.getByRole('link').first()).toContainText('Timed exam')
  await expect(recent.getByRole('link').nth(1)).toContainText('4/5')
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
})
