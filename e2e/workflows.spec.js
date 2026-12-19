import { test, expect } from '@playwright/test'
import path from 'node:path'
const screenshotDir = process.env.SCREENSHOT_DIR || 'docs/screenshots'

test('demo lifecycle, responsive navigation and persistence', async ({ page }) => {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  const button = (name) => page.getByRole('button', { name, exact: true }).first()
  const shot = async (name) => {
    await page.waitForTimeout(550)
    await page.screenshot({ path: path.join(screenshotDir, name + '.png') })
  }
  await page.setViewportSize({ width: 1440, height: 980 })
  await page.goto('/')
  await expect(button('Explore demo')).toBeVisible()
  await shot('landing')
  await button('Explore demo').click()
  const total = page.locator('.stat b').first()
  await expect(total).toHaveText('25')
  await shot('dashboard')
  await button('Add application').click()
  await page.getByLabel('Company', { exact: true }).fill('Test Ocean')
  await page.getByLabel('Job title', { exact: true }).fill('Engineer')
  await button('Save application').click()
  await expect(total).toHaveText('26')
  await page.getByText('Test Ocean', { exact: true }).first().click()
  await button('Edit').click()
  await page.getByText('Job details', { exact: true }).click()
  const editorControls = page.locator('dialog .field :is(input, select):visible')
  const heights = await editorControls.evaluateAll((controls) =>
    controls.map((control) => control.offsetHeight),
  )
  expect([...new Set(heights)]).toEqual([40])
  await page.getByLabel('Job title', { exact: true }).fill('Platform designer')
  await button('Save changes').click()
  await expect(page.getByText('Platform designer')).toBeVisible()
  await page.getByRole('link', { name: 'Pipeline' }).click()
  const move = page.getByLabel('Move Test Ocean')
  await move.selectOption('Offer')
  await expect(page.getByText('Moved to Offer')).toBeVisible()
  await page.reload()
  await expect(move).toHaveValue('Offer')
  await shot('pipeline')
  await page.getByRole('link', { name: 'Overview' }).click()
  await expect(page.locator('.stat b').nth(4)).toHaveText('3')
  await page.getByText('Test Ocean', { exact: true }).first().click()
  await button('Delete').click()
  await button('Confirm delete').click()
  await expect(total).toHaveText('25')
  await button('Notifications').click()
  await button('Mark all as read').click()
  await expect(button('Mark all as read')).toBeDisabled()
  await button('Close').click()
  await button('Dark mode').click()
  await page.reload()
  await expect(button('Dark mode')).toHaveAttribute('aria-pressed', 'true')
  await shot('dark')
  await button('Light mode').click()
  for (const width of [820, 390]) {
    await page.setViewportSize({ width, height: 900 })
    for (const title of [
      'Applications',
      'Calendar',
      'Analytics',
      'Settings',
      'Pipeline',
      'Overview',
    ]) {
      await button('Open menu').click()
      await page.getByRole('link', { name: title, exact: true }).click()
      await expect(page.locator('.top strong')).toHaveText(title.toLowerCase())
      await page.waitForTimeout(260)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        title,
      ).toBeLessThanOrEqual(width)
      if (title === 'Overview' || title === 'Applications') await shot(title + width)
    }
  }
  expect(errors).toEqual([])
})
test('explicit theme overrides the device and keeps chart labels readable after reload', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/')
  const light = page.getByRole('button', { name: 'Light mode' })
  const dark = page.getByRole('button', { name: 'Dark mode' })
  const label = page.locator('.recharts-cartesian-axis-tick-value').first()
  const panel = page.locator('.charts .panel').first()
  await expect(light).toHaveAttribute('aria-pressed', 'true')
  await expect(panel).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(label).toHaveCSS('fill', 'rgb(86, 97, 122)')
  await dark.click()
  await expect(panel).toHaveCSS('background-color', 'rgb(25, 29, 36)')
  await expect(label).toHaveCSS('fill', 'rgb(178, 187, 204)')
  await light.click()
  await expect(light).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(light).toHaveAttribute('aria-pressed', 'true')
  await expect(panel).toHaveCSS('background-color', 'rgb(255, 255, 255)')
})
test('pointer drag and rollback on a failed status request', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Explore demo').click()
  await expect(page.locator('.stat b').first()).toHaveText('25')
  await page.getByRole('link', { name: 'Pipeline' }).click()
  const grip = page.locator('.job').filter({ hasText: 'Figma' }).locator('.handle')
  await grip.waitFor()
  const box = await grip.boundingBox(),
    target = await page.locator('.column').nth(1).boundingBox()
  await page.mouse.move(box.x + 8, box.y + 8)
  await page.mouse.down()
  await page.mouse.move(target.x + 195, box.y + 8, { steps: 20 })
  await page.mouse.up()
  await expect(page.getByText('Moved to Applied')).toBeVisible()
  await page.reload()
  const select = page.getByLabel('Move Figma')
  await expect(select).toHaveValue('Applied')
  await page.route('**/status', (route) =>
    route.fulfill({ status: 503, json: { error: 'Test outage' } }),
  )
  await select.selectOption('Interview')
  await expect(page.getByText('Test outage')).toBeVisible()
  await expect(select).toHaveValue('Applied')
})
test('Analytics handles empty date ranges and restores demo data', async ({ page }) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  await page.getByText('Explore demo').click()
  await expect(page.locator('.stat b').first()).toHaveText('25')
  await page.getByRole('link', { name: 'Analytics' }).click()
  const submissions = page.getByText(/of 23 submitted applications/).first()
  await expect(submissions).toBeVisible()
  await page.getByLabel('To', { exact: true }).fill('2000-01-01')
  await expect(page.getByText('No submitted applications').first()).toBeVisible()
  await page.getByRole('button', { name: 'All time' }).click()
  await expect(submissions).toBeVisible()
  expect(errors).toEqual([])
})
test('registration, scheduling, export, sign out and login', async ({ page }) => {
  const email = crypto.randomUUID() + '@example.org',
    password = crypto.randomUUID()
  const field = (label) => page.getByLabel(label, { exact: true })
  await page.goto('/register')
  await field('Full name').fill('Jamie Lee')
  await field('Email').fill(email)
  await field('Password').fill(password)
  await field('Confirm password').fill(password)
  await page.getByText('Create account', { exact: true }).click()
  await expect(page.locator('.stat b').first()).toHaveText('0')
  await page.getByRole('link', { name: 'Analytics' }).click()
  await expect(page.getByText('No submitted applications').first()).toBeVisible()
  await page.getByRole('link', { name: 'Overview' }).click()
  await page.getByRole('button', { name: 'Add application' }).first().click()
  await field('Company').fill('Maple')
  await field('Job title').fill('Designer')
  await page.getByText('Dates & interviews').click()
  await field('Interview time').fill('2030-04-07T16:30')
  await page.getByText('Save application').click()
  await expect(page.locator('.stat b').first()).toHaveText('1')
  await page.locator('aside').getByRole('link', { name: 'Calendar' }).click()
  await page.getByText('Maple').first().click()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByText('Dates & interviews').click()
  await expect(field('Interview time')).toHaveValue('2030-04-07T16:30')
  await page.getByText('Cancel').click()
  await page.getByRole('link', { name: 'Analytics' }).click()
  const download = page.waitForEvent('download')
  await page.getByText('Export CSV').click()
  expect((await download).suggestedFilename()).toBe('applications.csv')
  await page.locator('aside').getByText('Log out').click()
  await page.getByText('Log in', { exact: true }).first().click()
  await field('Email').fill(email)
  await field('Password').fill(password)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.locator('.stat b').first()).toHaveText('1')
})
test('phone landing, preview filters and expired session recovery', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  await page.locator('.stat').filter({ hasText: 'Interviews' }).click()
  await expect(page.getByText('Interview · Clear filter')).toBeVisible()
  await page.getByText('7D', { exact: true }).click()
  await expect(page.getByText('7D', { exact: true })).toHaveClass('selected')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await page.getByText('Explore demo').click()
  await expect(page.locator('.stat b').first()).toHaveText('25')
  await page.context().clearCookies()
  await page.getByRole('button', { name: 'Add application' }).first().click()
  await page.getByLabel('Company', { exact: true }).fill('Example')
  await page.getByLabel('Job title', { exact: true }).fill('Dev')
  await page.getByText('Save application').click()
  await expect(page).toHaveURL(/login$/)
  await expect(page.getByText('Welcome back')).toBeVisible()
})

test('calendar lists page by ten and pipeline stages page independently by five', async ({
  page,
}) => {
  const password = crypto.randomUUID()
  const registration = await page.request.post('/api/auth/register', {
    headers: { 'X-PlacementTrack': '1' },
    data: {
      name: 'Sam Lee',
      email: crypto.randomUUID() + '@example.org',
      password,
      confirm: password,
    },
  })
  expect(registration.ok()).toBeTruthy()
  const today = await page.evaluate(() => new Date().toLocaleDateString('sv-SE'))
  for (let i = 1; i <= 22; i++) {
    const response = await page.request.post('/api/applications', {
      headers: { 'X-PlacementTrack': '1' },
      data: {
        company: 'Example ' + i,
        title: 'Developer',
        priority: 'Medium',
        status: i <= 11 ? 'Applied' : 'Saved',
        date: today,
        followUp: today,
      },
    })
    expect(response.ok()).toBeTruthy()
  }
  const turn = async (area, direction = 'Next') =>
    area.getByRole('button', { name: direction + ' page' }).click()
  await page.goto('/applications')
  const applications = page.getByRole('navigation', { name: 'Applications pagination' })
  await turn(applications)
  await expect(applications.getByText('2 / 3')).toBeVisible()
  await page.getByLabel('Search applications').fill('Example')
  await expect(applications.getByText('1 / 3')).toBeVisible()
  await page.goto('/calendar')
  const month = page.getByRole('region', { name: 'Month tasks' })
  const agenda = page.getByRole('region', { name: 'Agenda & overdue' })
  await expect(month.locator('.event')).toHaveCount(10)
  await turn(month)
  await expect(month.getByText('2 / 3')).toBeVisible()
  await expect(agenda.getByText('1 / 3')).toBeVisible()
  await turn(agenda)
  await turn(agenda)
  await expect(agenda.locator('.event')).toHaveCount(2)
  await expect(agenda.getByRole('button', { name: 'Next page' })).toBeDisabled()
  await page.getByText('+20 more').click()
  await expect(page.locator('.tasks').first().locator('.event')).toHaveCount(10)
  await page.getByText('All month').click()
  await expect(month.getByText('1 / 3')).toBeVisible()
  await page.getByLabel('Next month').click()
  await expect(month.getByText('No events scheduled.')).toBeVisible()
  await expect(agenda.getByText('3 / 3')).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await turn(agenda, 'Previous')
  await expect(agenda.locator('.event')).toHaveCount(10)
  await page.goto('/pipeline')
  const column = (name) => page.getByRole('region', { name, exact: true })
  const applied = column('Applied')
  const saved = column('Saved')
  await expect(applied.locator('.job')).toHaveCount(5)
  await expect(page.getByLabel('All statuses')).toHaveCSS('height', '40px')
  await expect(page.locator('.toolbar .search')).toHaveCSS('height', '40px')
  await turn(applied)
  await expect(applied.getByText('2 / 3')).toBeVisible()
  await turn(applied)
  await expect(applied.locator('.job')).toHaveCount(1)
  await expect(saved.locator('.job')).toHaveCount(5)
  await page.getByLabel('Search applications').fill('Example')
  await expect(applied.getByText('1 / 3')).toBeVisible()
  await turn(applied)
  await turn(applied)
  await applied.locator('select').selectOption('Interview')
  await expect(page.getByText('Moved to Interview')).toBeVisible()
  await expect(applied.locator('.job')).toHaveCount(5)
  await expect(applied.getByText('2 / 2')).toBeVisible()
  await expect(applied.getByRole('button', { name: 'Next page' })).toBeDisabled()
  await turn(saved)
  await turn(saved)
  await expect(saved.locator('.job')).toHaveCount(1)
})

test('navigation stays at the top while scrolling on desktop and mobile', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/')
  const landing = page.locator('.landing > header')
  await landing.getByRole('link', { name: 'Features' }).click()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  expect((await landing.boundingBox()).y).toBe(0)
  expect((await page.locator('#features').boundingBox()).y).toBeGreaterThanOrEqual(
    (await landing.boundingBox()).height,
  )
  await page.getByText('Explore demo').click()
  await expect(page.locator('.stat b').first()).toHaveText('25')
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 720 })
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
    expect((await page.locator('.top').boundingBox()).y).toBe(0)
    await page.getByRole('button', { name: 'Profile menu' }).click()
    await expect(page.getByText('Profile & settings')).toBeInViewport()
    await page.keyboard.press('Escape')
  }
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(page.getByRole('link', { name: 'Applications' })).toBeInViewport()
  await page.getByRole('button', { name: 'Close menu' }).click()
})
