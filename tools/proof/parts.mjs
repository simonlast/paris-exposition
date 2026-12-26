// What each part of the light costs the card, on any published version and without a build: the
// text of its programs is changed on the way to the card, so that one function gives 1 at once,
// or a finish lays on one colour. The dots and triangles stay the same.
//   node tools/proof/parts.mjs [--url=https://…] [--at='moser:183.6,-182.9,1.62,268,-6;…']
//     [--less=sunShadow,throughAir] [--each=20] [--out=folder]
// `--at` takes places as x, z, height, yaw and pitch. Every place is timed as
// it is, and the first also without each part. `all` leaves out all finishes.
// `--finishes` leaves out one finish after the other instead, at every place, in one visit each.
import { chromium } from 'playwright'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { installFinishes } from './finishes.js'
import { installPasses } from './passes.js'

const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value
const site = option('url', 'https://simonlast.org/paris-exposition/')
const places = option(
  'at',
  'moser:183.6,-182.9,1.62,268,-6;bridge:0,14,1.72,0,4;entrance:0,-190,1.62,180,3',
)
  .split(';')
  .map((text) => text.split(':'))
const less = option(
  'less',
  'sunShadow,stairLine,siteLight,indirectLight,floorLight,throughAir,getIBLRadiance,all',
)
  .split(',')
  .filter(Boolean)
const finishes = process.argv.includes('--finishes')
const out = option('out', '.test/parts')
mkdirSync(out, { recursive: true })

// Runs in the page before its own scripts.
function leaveOut(name) {
  window.partsCut = 0
  const make = GPUDevice.prototype.createShaderModule
  const one =
    name === 'all' ? /\bfn joined_main\w*\(\s*\)\s*\{/g : RegExp(`\\bfn ${name}\\w*\\([^{]*\\{`, 'g')
  GPUDevice.prototype.createShaderModule = function (how) {
    let { code } = how
    if (name !== 'all' || (code.includes('@fragment') && !code.includes('@vertex')))
      code = code.replace(one, (head) => {
        window.partsCut++
        const gives = head.match(/->\s*([^{]+?)\s*\{$/)?.[1]
        return `${head}if (true) { return ${gives ? gives + '(1)' : ''}; }`
      })
    return make.call(this, { ...how, code })
  }
}
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
  args: [
    '--enable-unsafe-webgpu',
    '--use-angle=metal',
    '--ignore-gpu-blocklist',
    // Exact times of the card's passes.
    '--enable-webgpu-developer-features',
  ],
})
const context = await browser.newContext({
  viewport: { width: 1512, height: 982 },
  deviceScaleFactor: 2,
})
const middle = (list) => list.toSorted((a, b) => a - b)[list.length >> 1] ?? 0
const began = Date.now()
const say = (...text) => console.log(((Date.now() - began) / 60000).toFixed(1).padStart(5), ...text)

async function time(place, at, without) {
  const page = await context.newPage()
  page.setDefaultTimeout(300000)
  const faults = new Set()
  page.on('pageerror', (e) => faults.add(e.message.slice(0, 200)))
  page.on('console', (m) => m.type() === 'error' && faults.add(m.text().slice(0, 200)))
  try {
    await page.addInitScript(installPasses)
    if (finishes) await page.addInitScript(installFinishes)
    if (without) await page.addInitScript(leaveOut, without)
    // An address that the page can't read opens the entrance without a word.
    await page.goto(`${site}#0,${at},0`, { waitUntil: 'commit' })
    await page.waitForSelector('#poster.ready, #poster.gone')
    if (await page.locator('#poster:not(.gone)').count()) await page.click('#poster')
    await page.waitForTimeout(1000 * +option('each', 25))
    const [, x, z] = new URL(page.url()).hash.slice(1).split(',').map(Number)
    const [wantedX, wantedZ] = at.split(',').map(Number)
    if (!(Math.hypot(x - wantedX, z - wantedZ) < 1)) throw Error(`the page stands at ${x}, ${z}`)
    const told = await page.evaluate(async () => {
      // Standing still, the page draws only when something is new.
      const next = () => {
        window.dispatchEvent(new Event('picture'))
        return new Promise((d) => requestAnimationFrame(d))
      }
      const all = [],
        frames = []
      let before = await next()
      for (let i = 0; i < 60; i++) {
        const now = await next()
        frames.push(now - before)
        before = now
      }
      for (let i = 0; i < 40; i++) {
        await next()
        all.push((await window.proofPasses(next)) ?? [])
      }
      const canvas = [...document.querySelectorAll('canvas')].sort((a, b) => b.width - a.width)[0]
      return { all, frames, cut: window.partsCut, size: [canvas.width, canvas.height] }
    })
    if (finishes) {
      const told = await page.evaluate(() =>
        window.proofFinishes(() => {
          window.dispatchEvent(new Event('picture'))
          return new Promise((d) => requestAnimationFrame(d))
        }),
      )
      say(
        place,
        `card ${told.card.toFixed(1)} ms, all at the speed at which the last film takes ${told.pace.toFixed(2)}`,
      )
      for (const [kind, name] of [
        ['lit', 'finishes'],
        ['bare', 'bare draws'],
      ]) {
        const { ms, all, list } = told[kind]
        say(
          place,
          `${ms.toFixed(1)} ms for ${list.length} ${name}, ${all.toFixed(1)} less without all. Without:`,
        )
        for (const { id, own, ms } of list.slice(0, 40))
          console.log('        ', ms.toFixed(2).padStart(6), String(id).padStart(4), own.join(' '))
      }
    }
    await page.screenshot({ path: join(out, `${place}-${without ?? 'plain'}.png`) })
    const passes = new Map()
    for (const frame of told.all) {
      const sums = new Map()
      for (const { name, own } of frame) sums.set(name, (sums.get(name) ?? 0) + own)
      for (const [name, ms] of sums) passes.set(name, [...(passes.get(name) ?? []), ms])
    }
    const rows = [...passes]
      // A pass that not every frame has counts by its share.
      .map(([name, list]) => [name, middle(list) * Math.min(1, list.length / told.all.length)])
      .sort((a, b) => b[1] - a[1])
    const card = middle(told.all.map((frame) => frame.reduce((sum, { own }) => sum + own, 0)))
    say(
      place,
      without ? 'without ' + without : 'as it is',
      `card ${card.toFixed(1)} ms, a frame each ${middle(told.frames).toFixed(1)},`,
      told.size.join(' × '),
      without ? `${told.cut} programs changed` : '',
    )
    for (const [name, ms] of rows.slice(0, without ? 5 : 30))
      if (ms > 0.05) console.log('        ', ms.toFixed(2).padStart(6), name)
  } finally {
    for (const fault of faults) say('fault:', fault)
    await page.close()
  }
}
for (const [place, at] of places) await time(place, at).catch((e) => say(place, 'failed:', e.message))
for (const name of finishes ? [] : less)
  await time(...places[0], name).catch((e) => say(places[0][0], name, 'failed:', e.message))
// The first one again, as a machine may slow down.
if (!finishes) await time(...places[0]).catch((e) => say('failed:', e.message))
await browser.close()
process.exit()
