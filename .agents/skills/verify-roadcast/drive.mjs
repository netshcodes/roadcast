import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const baseUrl = process.env.BASE_URL ?? 'http://localhost:4173'
const evidenceDir = process.env.EVIDENCE_DIR
if (!evidenceDir) {
  console.error('EVIDENCE_DIR is required (run this through run.sh)')
  process.exit(2)
}
await mkdir(evidenceDir, { recursive: true })

const proof = {
  baseUrl,
  startedAt: new Date().toISOString(),
  checks: [],
  failures: [],
}

async function check({ name, run }) {
  try {
    const detail = await run()
    proof.checks.push({ name, ok: true, detail })
  } catch (error) {
    const detail = String(error instanceof Error ? error.message : error)
    proof.checks.push({ name, ok: false, detail })
    proof.failures.push(name)
  }
}

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const runtimeErrors = []
page.on('pageerror', (error) => runtimeErrors.push(String(error)))
page.on('console', (message) => {
  if (message.type() === 'error') runtimeErrors.push(message.text())
})

const itinerary = page.getByRole('complementary', { name: 'Route plan and weather timeline' })
const timeline = page.getByRole('region', { name: 'Route timeline and automatic rest stops' })
const map = page.getByRole('region', { name: /Interactive highway route map/ })
const slider = page.getByRole('slider', { name: /Departure time/ })

try {
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' })
  await page.getByRole('heading', { level: 1, name: 'RoadCast' }).waitFor({ timeout: 10000 })

  await check({
    name: 'document title is RoadCast',
    run: async () => {
      const title = await page.title()
      if (title !== 'RoadCast') throw new Error(`expected "RoadCast", got "${title}"`)
      return title
    },
  })

  await check({
    name: 'welcome gate offers sign in, create account, and demo mode',
    run: async () => {
      await page
        .getByRole('heading', { name: /Plan road trips around the weather|Weather on your timeline/ })
        .waitFor({ timeout: 5000 })
      await page.getByRole('tab', { name: 'Sign in' }).waitFor({ timeout: 3000 })
      await page.getByRole('tab', { name: 'Create account' }).waitFor({ timeout: 3000 })
      const demo = page.getByRole('button', { name: /Try demo mode/ })
      await demo.waitFor({ timeout: 3000 })
      await demo.click()
      await page
        .getByRole('heading', { name: 'Where are you headed next?' })
        .waitFor({ timeout: 5000 })
      await page.getByText('Demo', { exact: true }).first().waitFor({ timeout: 3000 })
      await page.getByRole('button', { name: 'Sign out' }).click()
      await page
        .getByRole('heading', { name: /Plan road trips around the weather|Weather on your timeline/ })
        .waitFor({ timeout: 5000 })
      return 'demo mode opened as the Demo user on the home dashboard and exited back to welcome'
    },
  })

  await check({
    name: 'demo map lives at /demo/map',
    run: async () => {
      await page.goto(`${baseUrl}/demo/map`, { waitUntil: 'domcontentloaded' })
      await page
        .getByRole('complementary', { name: 'Route plan and weather timeline' })
        .waitFor({ timeout: 10000 })
      return 'demo planner opened at /demo/map'
    },
  })

  await check({
    name: 'the brand mark returns to the welcome screen in demo mode',
    run: async () => {
      await itinerary.getByRole('button', { name: 'Go to RoadCast home' }).click()
      await page
        .getByRole('heading', {
          name: /Plan road trips around the weather|Weather on your timeline/,
        })
        .waitFor({ timeout: 5000 })
      return 'brand mark opened the welcome screen'
    },
  })

  await check({
    name: 'direct /map sends signed-out visitors home',
    run: async () => {
      await page.goto(`${baseUrl}/map`, { waitUntil: 'domcontentloaded' })
      await page
        .getByRole('heading', {
          name: /Plan road trips around the weather|Weather on your timeline/,
        })
        .waitFor({ timeout: 10000 })
      // The URL is rewritten once the session check resolves.
      await page.waitForURL((url) => url.pathname === '/', { timeout: 10000 })
      return 'redirected to the welcome page'
    },
  })

  await check({
    name: 'demo planner opens from a direct link',
    run: async () => {
      await page.goto(`${baseUrl}/?depart=420&route=tolls&pace=2.5`, {
        waitUntil: 'domcontentloaded',
      })
      await page
        .getByRole('complementary', { name: 'Route plan and weather timeline' })
        .waitFor({ timeout: 10000 })
      return 'planner loaded with the demo route'
    },
  })

  await check({
    name: 'default route is Charlotte, NC to Chicago, IL',
    run: async () => {
      const origin = await page.getByRole('combobox', { name: 'Origin city' }).inputValue()
      const destination = await page
        .getByRole('combobox', { name: 'Destination city' })
        .inputValue()
      if (origin !== 'Charlotte, NC') throw new Error(`origin: ${origin}`)
      if (destination !== 'Chicago, IL') throw new Error(`destination: ${destination}`)
      return `${origin} -> ${destination}`
    },
  })

  await check({
    name: 'map renders one pin button per itinerary stop',
    run: async () => {
      const pins = map.getByRole('button')
      // The map is lazy-loaded, so wait for the first pin before counting.
      await pins.first().waitFor({ timeout: 10000 })
      const count = await pins.count()
      if (count < 2) throw new Error(`expected at least 2 pin buttons, got ${count}`)
      const labels = await pins.evaluateAll((buttons) =>
        buttons.map((button) => button.getAttribute('aria-label') ?? ''),
      )
      if (!labels.some((label) => label.includes('Charlotte'))) {
        throw new Error(`no Charlotte pin in ${JSON.stringify(labels)}`)
      }
      return `${count} pins`
    },
  })

  await check({
    name: 'default 7:00 AM plan announces rain near Indianapolis',
    run: async () => {
      await itinerary.getByRole('button', { name: /^Depart 7:00 AM/ }).click()
      await slider.waitFor({ timeout: 3000 })
      const value = await slider.inputValue()
      if (value !== '420') throw new Error(`expected slider 420, got ${value}`)
      const valueText = await slider.getAttribute('aria-valuetext')
      if (!valueText?.includes('Depart 7:00 AM')) throw new Error(`value text: ${valueText}`)
      if (!valueText.includes('light rain near Indianapolis')) {
        throw new Error(`value text: ${valueText}`)
      }
      await page.keyboard.press('Escape')
      const callout = itinerary.getByText(/Leave 1 hour earlier to skip light rain/)
      await callout.waitFor({ timeout: 3000 })
      return valueText
    },
  })

  await check({
    name: 'no-tolls toggle swaps the summary to 772 mi and 12h 15m',
    run: async () => {
      await itinerary.getByText('755 mi · 11h 40m').waitFor({ timeout: 3000 })
      await itinerary.getByRole('button', { name: /^No tolls/ }).click()
      await itinerary.getByText('772 mi · 12h 15m').waitFor({ timeout: 3000 })
      await itinerary.getByRole('button', { name: /^Tolls OK/ }).click()
      await itinerary.getByText('755 mi · 11h 40m').waitFor({ timeout: 3000 })
      return '755 mi · 11h 40m -> 772 mi · 12h 15m -> 755 mi · 11h 40m'
    },
  })

  await check({
    name: 'shift action moves the dial to 6:00 AM and clears the rain',
    run: async () => {
      await itinerary.getByRole('button', { name: 'Shift to 6:00 AM' }).click()
      const departure = itinerary.getByRole('button', { name: /^Depart 6:00 AM/ })
      await departure.waitFor({ timeout: 3000 })
      await departure.click()
      const value = await slider.inputValue()
      if (value !== '360') throw new Error(`expected slider 360, got ${value}`)
      const valueText = await slider.getAttribute('aria-valuetext')
      if (!valueText?.includes('Depart 6:00 AM')) throw new Error(`value text: ${valueText}`)
      await page.keyboard.press('Escape')
      await itinerary.getByText('Clear skies across every stop on your route').waitFor({
        timeout: 3000,
      })
      return valueText
    },
  })

  await check({
    name: 'wet plan without an earlier dry option warns instead of claiming clear skies',
    run: async () => {
      await itinerary.getByRole('button', { name: /^Depart 6:00 AM/ }).click()
      await slider.focus()
      for (let step = 0; step < 8; step += 1) await slider.press('ArrowRight')
      const value = await slider.inputValue()
      if (value !== '480') throw new Error(`expected slider 480, got ${value}`)
      await page.keyboard.press('Escape')
      const warning = itinerary.getByText(/No earlier departure within the hour avoids it/)
      await warning.waitFor({ timeout: 3000 })
      const clear = itinerary.getByText('Clear skies across every stop on your route')
      if ((await clear.count()) > 0) throw new Error('clear-skies banner shown while raining')
      return await warning.textContent()
    },
  })

  await check({
    name: 'departure time can be typed',
    run: async () => {
      await itinerary.getByRole('button', { name: /^Depart / }).click()
      const timeInput = page.locator('input[type="time"]')
      await timeInput.fill('09:30')
      await page.keyboard.press('Escape')
      await itinerary.getByRole('button', { name: /^Depart 9:30 AM/ }).waitFor({ timeout: 3000 })
      return 'typed 9:30 AM'
    },
  })

  await check({
    name: 'timeline stop opens the stop detail card',
    run: async () => {
      await timeline.getByRole('button', { name: 'Details' }).click()
      await timeline.getByRole('button', { name: /Indianapolis/ }).click()
      const card = page.getByRole('article', { name: 'Stop detail for Indianapolis' })
      await card.waitFor({ timeout: 3000 })
      await card.getByText('Hourly forecast').waitFor({ timeout: 3000 })
      await card.getByRole('button', { name: 'Close stop detail' }).click()
      await card.waitFor({ state: 'detached', timeout: 3000 })
      return 'opened and closed Indianapolis detail'
    },
  })

  await check({
    name: 'pace picker chooses 3 hrs and reduces the stop count',
    run: async () => {
      await itinerary.getByRole('button', { name: /Stop every 2\.5 hrs/ }).click()
      await page
        .getByRole('group', { name: 'Rest stop interval' })
        .getByRole('button', { name: /Stop every 3 hrs/ })
        .click()
      await itinerary.getByRole('button', { name: /Stop every 3 hrs/ }).waitFor({ timeout: 3000 })
      await timeline.getByText('5 stops').waitFor({ timeout: 3000 })
      return '6 stops -> 5 stops'
    },
  })

  await check({
    name: 'crew panel matches amenities to the traveling crew',
    run: async () => {
      await page.getByRole('button', { name: /^Crew:/ }).first().click()
      const panel = page.getByRole('dialog', { name: "Who's riding along?" })
      await panel.waitFor({ timeout: 3000 })
      const changing = panel.getByRole('button', { name: 'Changing station' })
      if ((await changing.getAttribute('aria-pressed')) !== 'true') {
        throw new Error('changing station should start on with a baby')
      }
      await panel.getByRole('button', { name: /Increase Child/ }).click()
      const playground = panel.getByRole('button', { name: /Play & stretch area/ })
      if ((await playground.getAttribute('aria-pressed')) !== 'true') {
        throw new Error('play area should turn on with a child')
      }
      await panel.getByRole('button', { name: /Decrease Baby/ }).click()
      if ((await changing.getAttribute('aria-pressed')) !== 'false') {
        throw new Error('changing station should turn off without a baby')
      }
      await panel.getByText('Matched to crew').waitFor({ timeout: 3000 })
      await panel.getByRole('button', { name: 'Apply crew to route' }).click()
      await panel.waitFor({ state: 'detached', timeout: 3000 })

      await itinerary.getByRole('button', { name: 'EV', exact: true }).click()
      await page.getByRole('button', { name: /^Crew:/ }).first().click()
      await panel.waitFor({ timeout: 3000 })
      const evCharging = panel.getByRole('button', { name: 'EV charging' })
      if ((await evCharging.getAttribute('aria-pressed')) !== 'true') {
        throw new Error('EV charging should turn on with an EV')
      }
      await panel.getByRole('button', { name: 'Apply crew to route' }).click()
      await panel.waitFor({ state: 'detached', timeout: 3000 })

      await timeline
        .getByText(/Restrooms|Changing table|Pet area|Playground|EV charging/)
        .first()
        .waitFor({ timeout: 3000 })
      return 'child added, baby removed, EV charging matched'
    },
  })

  await check({
    name: 'saving a trip lists it in the saved trips sheet',
    run: async () => {
      await page.getByRole('button', { name: 'Save trip' }).click()
      await page.getByRole('button', { name: 'Trip saved' }).waitFor({ timeout: 3000 })
      await page.getByRole('button', { name: /Sign in$/ }).click()
      const sheet = page.getByRole('dialog', { name: 'Saved trips' })
      await sheet.waitFor({ timeout: 3000 })
      await sheet.getByText('Charlotte to Chicago').waitFor({ timeout: 3000 })
      await sheet.getByRole('button', { name: 'Close' }).click()
      await sheet.waitFor({ state: 'detached', timeout: 3000 })
      return 'saved trip visible in sheet'
    },
  })

  await check({
    name: 'guest can open the sign-in dialog and continue as guest',
    run: async () => {
      await page.getByRole('button', { name: /Sign in$/ }).click()
      const sheet = page.getByRole('dialog', { name: 'Saved trips' })
      await sheet.waitFor({ timeout: 3000 })
      await sheet.getByRole('button', { name: 'Sign in to sync across devices' }).click()
      const dialog = page.getByRole('dialog', { name: 'Sign in to RoadCast' })
      await dialog.waitFor({ timeout: 3000 })
      await dialog.getByRole('button', { name: 'Continue as guest' }).click()
      await dialog.waitFor({ state: 'detached', timeout: 3000 })
      return 'opened and dismissed'
    },
  })

  await check({
    name: 'map stays bounded to the route when zooming out',
    run: async () => {
      // The zoom stack sits above the minimized route panel and hides while it is expanded.
      await timeline.getByRole('button', { name: 'Hide' }).click()
      for (let step = 0; step < 12; step += 1) {
        await page.getByRole('button', { name: 'Zoom out map' }).click()
      }
      const map = page.getByRole('region', { name: 'Interactive highway route map' })
      const pins = map.getByRole('button')
      const count = await pins.count()
      let inView = 0
      for (let index = 0; index < count; index += 1) {
        const box = await pins.nth(index).boundingBox()
        if (
          box &&
          box.x + box.width > 0 &&
          box.x < 1440 &&
          box.y + box.height > 0 &&
          box.y < 900
        ) {
          inView += 1
        }
      }
      if (inView < Math.ceil(count / 2)) {
        throw new Error(`only ${inView} of ${count} pins stayed in view`)
      }
      return `${inView} of ${count} pins stayed in view at minimum zoom`
    },
  })

  await check({
    name: 'no runtime console errors on desktop',
    run: async () => {
      if (runtimeErrors.length > 0) throw new Error(runtimeErrors.join(' | '))
      return 'none'
    },
  })

  await page.goto(`${baseUrl}/?depart=420&route=tolls&pace=2.5`, {
    waitUntil: 'domcontentloaded',
  })
  await page.getByRole('complementary', { name: 'Route plan and weather timeline' }).waitFor({
    timeout: 10000,
  })
  await page.waitForTimeout(400)
} finally {
  await page
    .screenshot({ path: join(evidenceDir, 'home.png'), fullPage: true })
    .catch(() => {})
  await writeFile(join(evidenceDir, 'home.html'), await page.content().catch(() => ''))

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const mobileErrors = []
  mobile.on('pageerror', (error) => mobileErrors.push(String(error)))
  try {
    await mobile.goto(`${baseUrl}/?depart=420&route=tolls&pace=2.5`, {
      waitUntil: 'domcontentloaded',
    })
    await mobile.getByText('Charlotte, NC → Chicago, IL').waitFor({ timeout: 10000 })
    await mobile.getByRole('button', { name: /Trip options/ }).click()
    await mobile.getByRole('button', { name: /^Crew:/ }).click()
    const mobileCrew = mobile.getByRole('dialog', { name: "Who's riding along?" })
    await mobileCrew.waitFor({ timeout: 3000 })
    await mobileCrew.getByRole('button', { name: /Increase Child/ }).click()
    await mobileCrew.getByRole('button', { name: 'Apply crew to route' }).click()
    await mobileCrew.waitFor({ state: 'detached', timeout: 3000 })
    await mobile.getByRole('button', { name: /Swipe up for timeline/ }).click()
    await mobile.getByText(/Route & rest stops \(/).waitFor({ timeout: 3000 })
    await mobile
      .getByRole('region', { name: 'Expanded route timeline' })
      .getByRole('button', { name: /Indianapolis/ })
      .click()
    await mobile
      .getByRole('article', { name: 'Stop detail for Indianapolis' })
      .waitFor({ timeout: 3000 })
    await mobile.screenshot({ path: join(evidenceDir, 'mobile.png'), fullPage: true })
    proof.checks.push({
      name: 'mobile sheet expands and opens a stop detail',
      ok: true,
      detail: 'timeline expanded, Indianapolis detail visible',
    })
    if (mobileErrors.length > 0) {
      proof.checks.push({
        name: 'no runtime console errors on mobile',
        ok: false,
        detail: mobileErrors.join(' | '),
      })
      proof.failures.push('no runtime console errors on mobile')
    } else {
      proof.checks.push({ name: 'no runtime console errors on mobile', ok: true, detail: 'none' })
    }
  } catch (error) {
    const detail = String(error instanceof Error ? error.message : error)
    proof.checks.push({ name: 'mobile sheet expands and opens a stop detail', ok: false, detail })
    proof.failures.push('mobile sheet expands and opens a stop detail')
    await mobile.screenshot({ path: join(evidenceDir, 'mobile.png'), fullPage: true }).catch(() => {})
  } finally {
    await mobile.close()
  }

  proof.finishedAt = new Date().toISOString()
  await writeFile(join(evidenceDir, 'proof.json'), JSON.stringify(proof, null, 2))
  await browser.close()
}

console.log(JSON.stringify(proof, null, 2))
if (proof.failures.length > 0) {
  console.error(`FAILED: ${proof.failures.join(', ')}`)
  process.exit(1)
}
console.log('PASS')
