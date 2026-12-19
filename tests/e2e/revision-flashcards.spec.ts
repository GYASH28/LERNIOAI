import { expect, test, type Page } from '@playwright/test'

const email = process.env.LERNIO_TEST_EMAIL
const secondEmail = process.env.LERNIO_TEST_SECOND_EMAIL
const password = process.env.LERNIO_TEST_PASSWORD
const secondPassword = process.env.LERNIO_TEST_SECOND_PASSWORD ?? password

async function signIn(page: Page, account: string, credential: string) {
  await page.goto('/sign-in?callbackUrl=%2Frevision')
  await page.getByLabel('Email').fill(account)
  await page.getByLabel('Password').fill(credential)
  await page.getByRole('button', { name: /^sign in$/i }).click()
  await expect(page.getByRole('tab', { name: 'Flashcards' })).toBeVisible({ timeout: 60_000 })
  expect(await page.evaluate(async () => (await (await fetch('/api/auth/session')).json()).user?.email)).toBe(account)
}

async function signOut(page: Page) {
  const success = await page.evaluate(async () => {
    const { csrfToken } = await (await fetch('/api/auth/csrf')).json()
    return (await fetch('/api/auth/signout', {
      method: 'POST', body: new URLSearchParams({ csrfToken, json: 'true', callbackUrl: '/sign-in' }),
    })).ok
  })
  expect(success).toBe(true)
}

test('browses, rates, edits and resumes a lesson deck on the same browser', async ({ page, isMobile }, testInfo) => {
  test.skip(!email || !password, 'Requires a local test student')
  test.setTimeout(240_000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  if (isMobile) await page.setViewportSize({ width: 320, height: 640 })
  await signIn(page, email!, password!)
  const deck = page.getByRole('region', { name: 'Lesson flashcards' })
  const choose = async (semester: string, subject: string, unit: string) => {
    await deck.getByRole('combobox', { name: 'Semester', exact: true }).selectOption(semester)
    await deck.getByRole('combobox', { name: 'Subject', exact: true }).selectOption(subject)
    await deck.getByRole('combobox', { name: 'Unit', exact: true }).selectOption(unit)
  }
  await choose('4', 'R23CI1603', '1')
  await expect(deck.getByRole('link', { name: /open lesson/i })).toHaveAttribute('href', '/materials/lesson/R23CI1603/python-runtime-and-first-program')
  await choose('3', 'R23CP6404', '3')
  await expect(deck.getByText(/no lessons are available/i)).toBeVisible()
  await expect(deck.getByRole('button', { name: 'Create card' })).toBeDisabled()
  await choose('5', 'R23CI2609', '4')
  expect(await page.evaluate(async () => (await fetch('/api/revision/deck')).headers.get('cache-control'))).toBe('private, no-store')
  const deckLesson = deck.getByRole('link', { name: /open lesson/i })
  await expect(deckLesson).toHaveAttribute('href', '/materials/lesson/R23CI2609/iot-layered-communication')
  await expect(deck.getByRole('heading', { name: /ordered stream/i })).toBeVisible()

  const reveal = deck.getByRole('button', { name: 'Reveal answer' })
  await expect(deck.getByRole('group', { name: 'Rate your recall' })).toHaveCount(0)
  if (isMobile) await reveal.tap()
  else {
    await reveal.focus()
    await page.keyboard.press('Enter')
  }
  await expect(deck.getByRole('button', { name: 'Again' })).toBeFocused()
  await expect(deck.getByText(/TCP delivers bytes in order/)).toBeVisible()
  await deck.getByRole('button', { name: 'Again' }).click()
  await expect(deck.getByText(/next review/i)).toBeVisible()
  await expect(deck.getByRole('button', { name: 'Due cards (0)' })).toBeVisible()

  await deck.getByRole('button', { name: 'Create card' }).click()
  await expect(deck.getByRole('textbox', { name: 'Prompt', exact: true })).toBeFocused()
  await deck.getByRole('textbox', { name: 'Prompt', exact: true }).fill('My transport recall question')
  await deck.getByRole('textbox', { name: 'Answer', exact: true }).fill('TCP is an ordered byte stream.')
  await deck.getByRole('button', { name: 'Save card' }).click()
  await expect(deck.getByRole('heading', { name: 'My transport recall question' })).toBeVisible()
  await deck.getByRole('button', { name: 'Edit card' }).click()
  await deck.getByRole('textbox', { name: 'Answer', exact: true }).fill('TCP orders bytes. Frame messages in the application.')
  await deck.getByRole('button', { name: 'Save card' }).click()
  await reveal.click()
  await expect(deck.getByText('TCP orders bytes. Frame messages in the application.')).toBeVisible()

  await page.reload()
  await expect(deck.getByRole('combobox', { name: 'Semester', exact: true })).toHaveValue('5')
  await expect(deck.getByRole('combobox', { name: 'Subject', exact: true })).toHaveValue('R23CI2609')
  await expect(deck.getByRole('combobox', { name: 'Unit', exact: true })).toHaveValue('4')
  await expect(deck.getByText('TCP orders bytes. Frame messages in the application.')).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0)
  await deck.getByRole('region', { name: 'Study card' }).scrollIntoViewIfNeeded()
  await page.screenshot({ path: testInfo.outputPath('lesson-deck.png'), animations: 'disabled' })

  const twoDaysLater = await page.evaluate(() => Date.now() + 2 * 24 * 60 * 60 * 1000)
  await page.clock.setFixedTime(new Date(twoDaysLater))
  await page.reload()
  await deck.getByRole('button', { name: 'Due cards (1)' }).click()
  await expect(deck.getByRole('heading', { name: /ordered stream/i })).toBeVisible()
  await reveal.click()
  await deck.getByRole('button', { name: 'Good' }).click()
  await expect(deck.getByText(/no cards are due/i)).toBeVisible()

  await deck.getByRole('button', { name: 'My cards' }).click()
  await deckLesson.click()
  await expect(page).toHaveURL(/\/materials\/lesson\/R23CI2609\/iot-layered-communication$/, { timeout: 90_000 })
  await expect(page.getByRole('heading', { name: 'From radio frames to application messages' })).toBeVisible()

  await page.goto('/revision')
  await choose('3', 'R23CP2402', '4')
  await deck.getByRole('button', { name: 'All cards' }).click()
  if (!isMobile) {
    await reveal.focus()
    await page.keyboard.press('ArrowRight')
    await expect(deck.getByText(/Card 2 of/)).toBeVisible()
    await page.keyboard.press('ArrowLeft')
  }
  await deckLesson.click()
  await expect(page).toHaveURL(/\/materials\/lesson\/R23CP2402\/stacks$/, { timeout: 90_000 })
  await page.getByRole('tab', { name: 'Videos' }).click()
  const video = page.getByRole('tabpanel', { name: 'Videos' }).locator('video')
  await expect(video).toBeVisible()
  await expect.poll(() => video.evaluate(node => (node as HTMLVideoElement).readyState), { timeout: 20_000 }).toBeGreaterThan(0)
  await page.getByText('Transcript and chapter links').click()
  await page.getByRole('button', { name: /^0:06/ }).click()
  await expect.poll(() => video.evaluate(node => Math.round((node as HTMLVideoElement).currentTime))).toBe(6)
  await page.reload()
  await page.getByRole('tab', { name: 'Videos' }).click()
  await expect(page.getByText(/resumed at 0:06/i)).toBeVisible()
})

test('keeps personal cards private when two students use one browser', async ({ page }) => {
  test.skip(!email || !password || !secondEmail || !secondPassword, 'Requires two local test students')
  test.setTimeout(240_000)
  await signIn(page, email!, password!)
  const deck = page.getByRole('region', { name: 'Lesson flashcards' })
  await deck.getByRole('button', { name: 'Create card' }).click()
  await deck.getByRole('textbox', { name: 'Prompt', exact: true }).fill('Only the first student sees this card')
  await deck.getByRole('textbox', { name: 'Answer', exact: true }).fill('Unique answer')
  await deck.getByRole('button', { name: 'Save card' }).click()
  await expect(deck.getByRole('heading', { name: 'Only the first student sees this card' })).toBeVisible()

  await signOut(page)
  expect(await page.evaluate(async () => (await fetch('/api/revision/deck')).status)).toBe(401)
  await signIn(page, secondEmail!, secondPassword!)
  await deck.getByRole('button', { name: 'My cards' }).click()
  await expect(deck.getByText(/no personal cards/i)).toBeVisible()

  await signOut(page)
  await signIn(page, email!, password!)
  await expect(deck.getByRole('heading', { name: 'Only the first student sees this card' })).toBeVisible()
})

test('lesson handoff selects the exact deck and deleting a personal card clears its history', async ({ page }) => {
  test.skip(!email || !password, 'Requires a local student')
  test.setTimeout(100_000)
  await signIn(page, email!, password!)
  await page.goto('/materials/lesson/R23CP2402/stacks?mode=quick')
  await page.getByRole('link', { name: /Open this lesson’s flashcard deck/ }).click()
  const deck = page.getByRole('region', { name: 'Lesson flashcards' })
  await expect(deck.getByRole('combobox', { name: 'Lesson', exact: true })).toHaveValue('stacks')
  await expect(deck.getByRole('combobox', { name: 'Subject', exact: true })).toHaveValue('R23CP2402')
  await expect(deck.getByRole('combobox', { name: 'Unit', exact: true })).toHaveValue('4')
  await deck.getByRole('combobox', { name: 'Unit', exact: true }).selectOption('5')
  await deck.getByRole('combobox', { name: 'Lesson', exact: true }).selectOption('queues')
  await expect(deck.getByRole('link', { name: /Open lesson/ })).toHaveAttribute('href', '/materials/lesson/R23CP2402/queues')
  await deck.getByRole('button', { name: 'Create card' }).click()
  await deck.getByLabel('Prompt').fill('What gets served first?')
  await deck.getByLabel('Answer').fill('The first item in the queue.')
  await deck.getByRole('button', { name: 'Save card' }).click()
  await deck.getByRole('button', { name: 'Reveal answer' }).click()
  await deck.getByRole('button', { name: 'Good' }).click()
  await expect(deck.getByText(/Next review/)).toBeVisible()
  page.once('dialog', dialog => dialog.dismiss())
  await deck.getByRole('button', { name: 'Delete card' }).click()
  await expect(deck.getByRole('heading', { name: /served first/ })).toBeVisible()
  page.once('dialog', dialog => dialog.accept())
  await deck.getByRole('button', { name: 'Delete card' }).click()
  await page.reload()
  await expect(deck.getByText(/No personal cards/)).toBeVisible()
  await expect(deck.getByRole('combobox', { name: 'Lesson', exact: true })).toHaveValue('queues')
  const saved = await page.evaluate(() => {
    const key = Object.keys(localStorage).find(name => name.includes('lernio.lesson-deck.v1'))
    const value = JSON.parse(localStorage.getItem(key!)!)
    return [value.cards.length, Object.keys(value.reviews).length]
  })
  expect(saved).toEqual([0, 0])
})
