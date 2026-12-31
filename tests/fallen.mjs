// What a visitor sees when the card fails: never an empty page. The scene is a stand-in that fails as
// asked, so this needs a browser but neither the fair nor a card.
//   npm run test:fallen
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { createServer } from 'vite'
import { noCard, noWebGPU } from '../src/marquetry/support.ts'
import { openBrowser } from './marquetry/browser.mjs'

mkdirSync('.test/fallen', { recursive: true })
const browser = await openBrowser()
const server = await createServer({
  cacheDir: '.test/perf/vite-fallen',
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
const never = 'new Promise(() => {})'
const cases = [
  // name, what the scene does each time the page opens, how often it opens, what is said then
  ['no WebGPU', `throw Error('${noWebGPU}')`, 1, /current Chrome, Edge or Safari/],
  ['no card', `throw Error('${noCard}')`, 2, /didn't start/],
  ['no scene', `throw Error('A file is missing')`, 2, /couldn't be opened/],
  [
    'card lost',
    `canvas.dispatchEvent(new Event('webglcontextlost')); await ${never}`,
    2,
    /stopped twice/,
  ],
]
try {
  for (const [name, does, times, says] of cases) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 750 } })
    let opened = 0
    await page.route('**/src/app/world.ts*', (r) => {
      opened++
      return r.fulfill({
        contentType: 'text/javascript',
        body: `export async function world(canvas) { ${does} }`,
      })
    })
    await page.goto(server.resolvedUrls.local[0])
    const poster = page.locator('#poster.fell:not(.gone)')
    await poster.waitFor({ timeout: 60_000 })
    assert.match(await poster.innerText(), says, name)
    assert.match(await poster.innerText(), /Try again/, name)
    assert.equal(opened, times, `${name}: opened ${opened} times`)
    const front = await page.evaluate(() => !!document.elementFromPoint(600, 375).closest('#poster'))
    assert.ok(front, `${name}: something covers the poster`)
    await page.waitForTimeout(1000)
    await page.screenshot({ path: `.test/fallen/${name.replaceAll(' ', '-')}.png` })
    // A press opens the page anew.
    await poster.click()
    await page.waitForFunction(() => !document.querySelector('#poster.fell'))
    await poster.waitFor({ timeout: 60_000 })
    assert.equal(opened, times + 1, `${name}: a press opens the page once more`)
    console.log('right ', name)
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
