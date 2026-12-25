import { chromium } from 'playwright'
import { chrome } from './chrome.mjs'
import { preview } from 'vite'
import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import { sceneFile } from '../tools/site.mjs'

// Open the build as someone who was here a few hours ago. Their browser still
// holds the last release's files under every address that has not changed.
//   npm run build && node tests/stale.mjs [last release, or origin/main]
const last = process.argv[2] ?? 'origin/main'
const git = (...args) => execFileSync('git', args, { maxBuffer: 1 << 28 })
git('rev-parse', '--verify', last + '^{commit}')
const server = await preview({ base: '/paris-exposition/', preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch(chrome)
try {
  const page = await browser.newPage({ viewport: { width: 480, height: 300 }, reducedMotion: 'reduce' })
  const errors = [],
    held = [],
    asked = new Set()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  // The context also hears the workers.
  await page.context().route(url + '**', async (route) => {
    const found = sceneFile(route.request().url(), url)
    if (!found) return route.continue()
    asked.add(found.name)
    if (found.marked) return route.continue()
    held.push(found.name)
    try {
      await route.fulfill({ body: git('show', last + ':public/' + found.name) })
    } catch {
      await route.continue()
    }
  })
  await page.goto(url)
  const opened = await Promise.race([
    page
      .waitForFunction(
        () => document.querySelector('#poster.ready') && !document.querySelector('#outlook'),
        null,
        { timeout: 300000 },
      )
      .then(() => true),
    page
      .waitForFunction(() => /Unable to start/.test(document.body.innerText), null, { timeout: 300000 })
      .then(() => false),
  ])
  assert.ok(opened, 'the scene does not start with files of ' + last + '\n' + errors.join('\n'))
  assert.deepEqual(errors, [])
  assert.ok(asked.has('city/houses.bin'), 'the check no longer sees what the workers load')
  assert.deepEqual(held, [], 'addresses that do not change with their contents')
  console.log('Opens with the files of ' + last + ' still cached. ' + asked.size + ' files checked')
} finally {
  await browser.close()
  await server.close()
}
