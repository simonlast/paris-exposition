// What each part of the light costs the card, on any published version and without a build: the
// text of its programs is changed on the way to the card, so that one function gives 1 at once,
// or a finish lays on one colour. The dots and triangles stay the same.
//   node tools/proof/parts.mjs [--url=https://…] [--at='moser:183.6,-182.9,1.62,268,-6;…']
//     [--less=sunShadow,throughAir] [--each=20] [--out=folder]
// `--at` takes places as x, z, height, yaw and pitch. Every place is timed as
// it is, and the first also without each part. `all` leaves out all finishes.
// `often` leaves nothing out, but finishes a dot for every triangle in it, as before once.ts.
// `--sun` times what the sun's shadow is made of instead (sunTrials.js), at every place, and
// counts the dots whose answer needs all looks. `--trials=nothing,rims lit` takes only those.
// `--plants` does the same for the garden plants where it is found out what shows (plantTrials.js).
// `--finishes` leaves out one finish after the other instead, at every place, in one visit each.
// `--price` asks what a finish costs however few dots it lays (`proofPrice` in finishes.js), as it is
// and with each of `--less`. Of these `skips` keeps every finish whole but goes past it at each dot,
// and `lists` reads fixed numbers by a choice and not from a list.
// Two leave the programs as they are and change what they read: with `faint` every picture gives only
// its smallest copy, so nothing is fetched from afar, and with `plain` none is read along its slope.
// `--dots=1359x882` has the page draw so many while it stands still, as it does in motion.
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
const price = process.argv.includes('--price')
const sun = process.argv.includes('--sun')
const garden = process.argv.includes('--plants')
const wanted = option('trials', (garden ? plantTrials : trials).join()).split(',')
const [across, down] = option('dots', '0x0').split('x').map(Number)
const dots = across * down
const out = option('out', '.test/parts')
mkdirSync(out, { recursive: true })

// Runs in the page before its own scripts.
function leaveOut(name) {
  window.partsCut = 0
  const make = GPUDevice.prototype.createShaderModule
  const dots = (code) => code.includes('@fragment') && !code.includes('@vertex')
  /** Goes past the finish at every dot, which nobody knows before the dot is there. */
  function skipping(code) {
    const finish = /\bfn joined_main\w*\(\s*\)\s*\{/
    const main = /(@fragment\s*\n?\s*fn main\()([^{]*)\{/
    if (!dots(code) || !finish.test(code) || !main.test(code)) return code
    window.partsCut++
    const place = code.match(main)[2].match(/@builtin\(position\)\s+(\w+)/)?.[1]
    return (
      code
        .replace(finish, (head) => `${head}if (goes_past) { return; }`)
        .replace(
          main,
          (_, head, rest) =>
            `${head}${place ? '' : '@builtin(position) place_here: vec4<f32>, '}${rest}{goes_past = ${place ?? 'place_here'}.x > -1.;`,
        ) + '\nvar<private> goes_past: bool;\n'
    )
  }
  /** Fixed numbers by a choice, so that no card can take them for something a dot has to carry. */
  function choosing(code) {
    const made = []
    let text = code.replace(
      /^const (list_\w+) = array<(.+), \d+u?>\((.*)\);$/gm,
      (_, list, kind, all) => {
        const parts = ['']
        let deep = 0
        for (const c of all) {
          if (c === '(') deep++
          else if (c === ')') deep--
          if (c === ',' && !deep) parts.push('')
          else parts[parts.length - 1] += c
        }
        made.push(list)
        const last = parts.pop()
        return `fn ${list}_at(i: i32) -> ${kind} {switch (i) {${parts
          .map((part, i) => `case ${i}: {return ${part};}`)
          .join('')}default: {return ${last};}}}`
      },
    )
    for (const list of made)
      text = text.replace(RegExp(`\\b${list}\\[(\\w+)\\]`, 'g'), `${list}_at(i32($1))`)
    if (made.length) window.partsCut++
    return text
  }
  if (name === 'skips' || name === 'lists') {
    const change = name === 'skips' ? skipping : choosing
    GPUDevice.prototype.createShaderModule = function (how) {
      return make.call(this, { ...how, code: change(how.code) })
    }
    return
  }
  const one =
    name === 'all' ? /\bfn joined_main\w*\(\s*\)\s*\{/g : RegExp(`\\bfn ${name}\\w*\\([^{]*\\{`, 'g')
  GPUDevice.prototype.createShaderModule = function (how) {
    let { code } = how
    if (name !== 'all' || dots(code))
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

/** Runs in the page before its own scripts. */
function readLess(how) {
  if (how === 'plain') {
    const make = GPUDevice.prototype.createSampler
    GPUDevice.prototype.createSampler = function (d) {
      return make.call(this, { ...d, maxAnisotropy: 1 })
    }
    return
  }
  const look = GPUTexture.prototype.createView
  GPUTexture.prototype.createView = function (d = {}) {
    const all = this.mipLevelCount
    // Views of one level are drawn into, or are lists of numbers.
    if (all < 5 || d.baseMipLevel || (d.mipLevelCount ?? all) < all) return look.call(this, d)
    return look.call(this, { ...d, baseMipLevel: all - 1, mipLevelCount: 1 })
  }
}

async function time(place, at, without) {
  const page = await context.newPage()
  page.setDefaultTimeout(300000)
  const faults = new Set()
  page.on('pageerror', (e) => faults.add(e.message.slice(0, 200)))
  page.on('console', (m) => m.type() === 'error' && faults.add(m.text().slice(0, 200)))
  try {
    await page.addInitScript(installPasses)
    const often = without === 'often',
      reads = without === 'faint' || without === 'plain'
    if (reads) await page.addInitScript(readLess, without)
    if (dots || often)
      await page.addInitScript(
        ([walkPixels, often]) => {
          window.renderProbe = { begin() {}, end() {}, ...(walkPixels && { walkPixels }), often }
        },
        [dots, often],
      )
    if (finishes || price) await page.addInitScript(installFinishes)
    if (garden) await page.addInitScript(installPlantTrial, without)
    else if (sun) await page.addInitScript(installTrial, [without, plants.source])
    else if (without && !often && !reads) await page.addInitScript(leaveOut, without)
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
    if (price) {
      const { pace, finishes, draws, ways } = await page.evaluate(() =>
        window.proofPrice(() => {
          window.dispatchEvent(new Event('picture'))
          return new Promise((d) => requestAnimationFrame(d))
        }),
      )
      say(
        place,
        `${finishes} finishes in ${draws.draws - draws.empty} draws that draw something, of ${draws.draws}.`,
        `Lit picture, all at the speed at which the last film takes ${pace.toFixed(2)}, and as timed:`,
      )
      for (const [name, ms, timed] of ways)
        console.log('        ', ms.toFixed(2).padStart(6), timed.toFixed(2).padStart(6), name)
    }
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
        const { ms, all, list, draws, empty, clear } = told[kind]
        say(
          place,
          `${ms.toFixed(1)} ms for ${list.length} ${name}, ${all.toFixed(1)} less without all. Without:`,
        )
        say(
          place,
          `${draws.empty} of ${draws.draws} draws by the card's own numbers draw nothing.`,
          `Without them ${empty.toFixed(2)} less, without all that is seen through ${clear.toFixed(2)}`,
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
