// What each part of the light costs the card, on any published version and without a build: the
// text of its programs is changed on the way to the card, so that one function gives 1 at once,
// or a finish lays on one colour. The dots and triangles stay the same.
//   node tools/proof/parts.mjs [--url=https://…] [--at='moser:183.6,-182.9,1.62,268,-6;…']
//     [--less=sunShadow,throughAir] [--each=20] [--out=folder]
// `--at` takes places as x, z, height, yaw and pitch. Every place is timed as
// it is, and the first also without each part. `all` leaves out all finishes.
// `--sun` times what the sun's shadow is made of instead (sunTrials.js), at every place, and
// counts the dots whose answer needs all looks. `--trials=nothing,rims lit` takes only those.
// `--plants` does the same for the garden plants where it is found out what shows (plantTrials.js).
// `--finishes` leaves out one finish after the other instead, at every place, in one visit each.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { installFinishes } from './finishes.js'
import { installPasses } from './passes.js'
import { installPlantTrial, plantTrials } from './plantTrials.js'
import { installTrial, plants, trials } from './sunTrials.js'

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
const sun = process.argv.includes('--sun')
const garden = process.argv.includes('--plants')
const wanted = option('trials', (garden ? plantTrials : trials).join()).split(',')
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
    // The page's own text with the change of src/renderer/shadow.ts, as a build would have it.
    if (without === 'new text') {
      await page.route('**/assets/world-*.js', async (r) => {
        const answer = await r.fetch()
        let text = await answer.text()
        const holds = text.match(/float sunSame[^]*?within>\$\{(.+?)\[1\]/)[1]
        const edges = text.match(/vec3 far=1\.-vec3\([^]*?\$\{(.+?)\[0\]/)[1]
        for (const pair of JSON.parse(readFileSync(new URL('newText.json', import.meta.url), 'utf8'))) {
          const [old, now] = pair.map((t) => t.replaceAll('@W', edges).replaceAll('@E', holds))
          if (text.split(old).length !== 2) say('fault: no place for', old.slice(0, 200))
          text = text.replace(old, () => now)
        }
        await r.fulfill({ response: answer, body: text })
      })
    }
    if (finishes) await page.addInitScript(installFinishes)
    if (garden) await page.addInitScript(installPlantTrial, without)
    else if (sun) await page.addInitScript(installTrial, [without === 'new text' ? undefined : without, plants.source])
    else if (without) await page.addInitScript(leaveOut, without)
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
    for (const [name, ms] of rows.slice(0, without && !garden ? 5 : 30))
      if (ms > 0.05) console.log('        ', ms.toFixed(2).padStart(6), name)
  } finally {
    for (const fault of faults) say('fault:', fault)
    await page.close()
  }
}
/** The share of dots that differ between two pictures. */
async function differ(...paths) {
  const page = await context.newPage()
  try {
    return await page.evaluate(
      async (pictures) => {
        const [a, b] = await Promise.all(
          pictures.map(async (base) => {
            const picture = await createImageBitmap(await (await fetch(base)).blob())
            const canvas = new OffscreenCanvas(picture.width, picture.height)
            const paint = canvas.getContext('2d')
            paint.drawImage(picture, 0, 0)
            return paint.getImageData(0, 0, picture.width, picture.height).data
          }),
        )
        let dots = 0
        for (let i = 0; i < a.length; i += 4)
          if (Math.max(...[0, 1, 2].map((k) => Math.abs(a[i + k] - b[i + k]))) > 2) dots++
        return (4 * dots) / a.length
      },
      paths.map((path) => 'data:image/png;base64,' + readFileSync(path).toString('base64')),
    )
  } finally {
    await page.close()
  }
}
if (sun || garden) {
  for (const [place, at] of places) {
    for (const trial of [undefined, ...wanted, undefined])
      await time(place, at, trial).catch((e) => say(place, trial, 'failed:', e.message))
    const [lit, dark] = ['rims lit', 'rims dark'].map((name) => join(out, `${place}-${name}.png`))
    if (existsSync(lit) && existsSync(dark))
      say(place, `${(100 * (await differ(lit, dark))).toFixed(1)} % of the dots need all looks`)
  }
  await browser.close()
  process.exit()
}
for (const [place, at] of places) await time(place, at).catch((e) => say(place, 'failed:', e.message))
for (const name of finishes ? [] : less)
  await time(...places[0], name).catch((e) => say(places[0][0], name, 'failed:', e.message))
// The first one again, as a machine may slow down.
if (!finishes) await time(...places[0]).catch((e) => say('failed:', e.message))
await browser.close()
process.exit()
