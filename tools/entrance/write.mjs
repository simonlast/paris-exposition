// Opens the fair as a visitor and writes down one picture at the moment when the door has opened, with
// all that the card needs for it. On a Mac, as software can't draw the fair.
//   node tools/entrance/write.mjs <address of the site> <folder for the record> [--wait=0]
import { closeSync, mkdirSync, openSync, writeFileSync, writeSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { closed, openBrowser } from './browser.mjs'

const [address, folder] = process.argv.slice(2)
/** Milliseconds after the door, for a record of more than a visitor has by then. */
const wait = +(process.argv.find((a) => a.startsWith('--wait='))?.slice(7) ?? 0)
mkdirSync(join(folder, 'rest'), { recursive: true })
const file = openSync(join(folder, 'all'), 'w')
let grown = 0
const server = createServer((ask, answer) => {
  for (const what of ['origin', 'headers', 'private-network'])
    answer.setHeader(`access-control-allow-${what}`, what === 'private-network' ? 'true' : '*')
  if (ask.method === 'OPTIONS') return answer.end()
  const name = ask.url.slice(1)
  const all = []
  ask.on('data', (some) => all.push(some))
  ask.on('end', () => {
    const from = grown
    if (name === 'all')
      for (const some of all) {
        writeSync(file, some)
        grown += some.length
      }
    else writeFileSync(join(folder, name), Buffer.concat(all))
    answer.end(String(from))
  })
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const browser = await openBrowser()
const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
page.setDefaultTimeout(600_000)
page.on('pageerror', (e) => console.log(e.message))
await page.addInitScript(() => {
  const none = () => {}
  window.renderProbe = {
    begin: none,
    end: none,
    frame: none,
    present: none,
    mark: none,
    asVisited: true,
  }
})
await page.addInitScript({ path: new URL('record.js', import.meta.url).pathname })
await page.goto(address, { waitUntil: 'commit' })
await page.waitForSelector('#poster.ready')
await page.click('#poster')
await page.waitForSelector('#outlook', { state: 'detached' })
await page.waitForTimeout(wait)
// What stands still is not chosen anew, so it goes ahead a little.
await page.keyboard.down('ArrowUp')
const told = await page.evaluate(async (home) => {
  const send = async (name, bytes) =>
    (await fetch(home + name, { method: 'POST', body: new Blob([bytes]) })).text()
  window.renderProbe.anew = true
  for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame)
  await window.__rec.take(1)
  const picture = await window.__rec.picture()
  await send('picture.raw', picture.bytes)
  const told = await window.__rec.pack(send)
  window.__rec.over = false
  return { ...told, width: picture.width, height: picture.height }
}, `http://127.0.0.1:${server.address().port}/`)
// And what it looks like once one stands still, to compare with.
await page.keyboard.up('ArrowUp')
await page.waitForTimeout(4000)
await page.evaluate(async (home) => {
  const send = async (name, bytes) =>
    (await fetch(home + 'rest/' + name, { method: 'POST', body: new Blob([bytes]) })).text()
  await window.__rec.take(1)
  await send('picture.raw', (await window.__rec.picture()).bytes)
  await window.__rec.pack(send, false)
}, `http://127.0.0.1:${server.address().port}/`)
await closed(browser)
closeSync(file)
console.log(
  `${told.objects} things, ${told.MB.toFixed(0)} MB, ${told.width} by ${told.height}, not written down: ${told.fails.join(', ')}`,
)
process.exit()
