// Takes the pictures that mirrors show while one walks: what stands round each pool
// (src/renderer/around.ts) and opposite each few metres of shop windows (opposite.ts). A Mac's
// graphics card draws them in a few minutes, software takes half an hour for one pool.
// .github/workflows/mirrors.yml has a hosted Mac do it and sends the files.
//   node tools/makeMirrors.mjs [--gpu] [--pools|--windows] [--only=168,-183] [--all]
// The files go to .test/light-home, where pages on this machine find them, and their names to
// src/pools.json and src/streets.json. What hardly changed keeps its files. `--only` takes what
// lies within 12 m of a place, `--all` writes what didn't change too.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { openStage, tidy } from './stage.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const folder = join(root, '.test/light-home'),
  sending = join(root, '.test/pools-home'),
  home = 'https://paris-exhibition-shapes.simonlast.org/pools/'
const flag = (name) => process.argv.includes('--' + name)
const only = process.argv
  .find((a) => a.startsWith('--only='))
  ?.slice(7)
  .split(',')
  .map(Number)
const wanted = ({ x, z }) => !only || Math.hypot(x - only[0], z - only[1]) <= 12
for (const one of [folder, sending]) mkdirSync(one, { recursive: true })
const list = (name) => JSON.parse(readFileSync(join(root, 'src', name), 'utf8'))
const said = () => Math.round(process.uptime()) + ' s'

async function kept(name) {
  const file = join(folder, name + '.webp')
  if (existsSync(file)) return readFileSync(file)
  const got = await fetch(home + name + '.webp')
  if (got.ok) return Buffer.from(await got.arrayBuffer())
}
// Whether 0.4 % of the dots or more have another light or distance. Distances may stray by two
// steps. They lie in the first two numbers of a dot, in the last one, or nowhere.
async function changed(name, now, channels, far) {
  const file = name && (await kept(name))
  if (!file) return true
  const old = await sharp(file)[channels === 3 ? 'removeAlpha' : 'ensureAlpha']().raw().toBuffer()
  if (old.length !== now.length) return true
  const strays =
    far === 'first'
      ? (k) => Math.abs(256 * (old[k] - now[k]) + old[k + 1] - now[k + 1]) > 2
      : (k) =>
          (far === 'last' && Math.abs(old[k + 3] - now[k + 3]) > 2) ||
          [0, 1, 2].some((c) => Math.abs(old[k + c] - now[k + c]) > 24)
  let off = 0
  for (let k = 0; k < now.length; k += channels) if (strays(k)) off++
  return (channels * off) / now.length >= 0.004
}
let bytes = 0
function write(file) {
  const called = createHash('sha256').update(file).digest('hex').slice(0, 20)
  for (const one of [folder, sending]) writeFileSync(join(one, called + '.webp'), file)
  bytes += file.length
  return called
}
const came = new Map()
const given = (name) => {
  const all = Buffer.concat(came.get(name))
  came.delete(name)
  return all
}

const { page, close } = await openStage({
  width: 640,
  height: 400,
  gpu: flag('gpu'),
  first: () => {
    const none = () => {}
    window.renderProbe = { begin: none, end: none, frame: none, present: none, drawMirrors: true }
    // Counts what is on its way.
    window.asked = window.busy = 0
    for (const name of ['fetch', 'createImageBitmap']) {
      const plain = window[name].bind(window)
      window[name] = (...a) => {
        window.asked++
        window.busy++
        return plain(...a).finally(() => window.busy--)
      }
    }
  },
})
page.setDefaultTimeout(0)
await page.exposeFunction('keepPart', (name, text) => {
  if (!came.has(name)) came.set(name, [])
  came.get(name).push(Buffer.from(text, 'base64'))
})
const settled = async () => {
  await page.waitForLoadState('networkidle')
  for (let calm = 0; calm < 3;) {
    await page.waitForTimeout(150)
    calm = (await page.evaluate(() => window.busy)) > 0 ? 0 : calm + 1
  }
}
/** Looks round until nothing more comes: plants, statues and full pictures ask once seen. */
async function whole(look) {
  for (let asked = -1, n = 0; n < 6; n++) {
    await look()
    await settled()
    const now = await page.evaluate(() => window.asked)
    if (now === asked && n > 1) break
    asked = now
  }
}
await page.evaluate(() => import('/tools/mirrorsPage.js').then((m) => m.openFair(window.view)))
await tidy(page)
await settled()
console.log('open', said())

async function pools() {
  const known = new Map(list('pools.json').pools.map((pool) => [pool.name, pool]))
  const all = await page.evaluate(() => window.poolNames()),
    written = []
  for (const place of all) {
    const { name } = place,
      old = known.get(name)
    if (!wanted(place)) {
      if (old) written.push(old)
      continue
    }
    await whole(() => page.evaluate((name) => window.lookFromPool(name), name))
    const { seat, wide, high } = await page.evaluate((name) => window.takePool(name), name)
    const sight = given('sight'),
      far = given('far')
    const news =
      flag('all') || (await changed(old?.sight, sight, 3)) || (await changed(old?.far, far, 3, 'first'))
    if (!news) written.push(old)
    else {
      const raw = { raw: { width: wide, height: high, channels: 3 } }
      written.push({
        ...{ name, seat, light: 'walk' },
        sight: write(await sharp(sight, raw).webp({ quality: 84, smartSubsample: true }).toBuffer()),
        far: write(await sharp(far, raw).webp({ lossless: true, effort: 4 }).toBuffer()),
      })
    }
    console.log(name, news ? 'new' : 'as before', said())
  }
  written.sort((a, b) => a.name.localeCompare(b.name))
  writeFileSync(join(root, 'src/pools.json'), JSON.stringify({ pools: written }, null, 2) + '\n')
  console.log(`${written.length} of ${all.length} pools have their pictures`)
}

async function windows() {
  const before = list('streets.json').streets
  const all = await page.evaluate(() => window.windowSeats())
  // Those of one stretch stand together, so that it is looked round only once for them all.
  const cell = ({ x, z }) => `${Math.round(x / 14)},${Math.round(z / 14)}`
  const cells = Map.groupBy(all.filter(wanted), cell)
  const written = []
  let fresh = 0
  for (const spots of cells.values()) {
    await whole(() => page.evaluate((n) => window.lookFromWindow(n), spots[0].n))
    for (const { n, x, y, z, angle } of spots) {
      const old = before.find(
        ({ seat }) =>
          Math.hypot(seat[0] - x, seat[1] - y, seat[2] - z) < 0.05 && Math.cos(seat[3] - angle) > 0.9999,
      )
      const sides = []
      for (const k of [0, 1]) {
        const { wide, high } = await page.evaluate((half) => window.takeWindow(half), 2 * n + k)
        const picture = given('street')
        const news = flag('all') || (await changed(old?.sides[k], picture, 4, 'last'))
        if (news) fresh++
        sides[k] = news
          ? write(
              await sharp(picture, { raw: { width: wide, height: high, channels: 4 } })
                .webp({ quality: 82, alphaQuality: 100, exact: true, smartSubsample: true })
                .toBuffer(),
            )
          : old.sides[k]
      }
      const seat = [x, y, z, angle].map((v) => Math.round(v * 1e4) / 1e4)
      written.push({ n, seat, light: 'walk', sides })
    }
    console.log(`${written.length} windows`, said())
  }
  for (const spot of all)
    if (!wanted(spot)) {
      const old = before.find(
        ({ seat }) =>
          Math.hypot(seat[0] - spot.x, seat[1] - spot.y, seat[2] - spot.z) < 0.05 &&
          Math.cos(seat[3] - spot.angle) > 0.9999,
      )
      if (old) written.push({ ...old, n: spot.n })
    }
  written.sort((a, b) => a.n - b.n)
  const lines = written.map(({ n, ...one }) => '    ' + JSON.stringify(one))
  writeFileSync(join(root, 'src/streets.json'), `{\n  "streets": [\n${lines.join(',\n')}\n  ]\n}\n`)
  console.log(
    `${written.length} of ${all.length} stretches of windows have their pictures, ${fresh} halves are new`,
  )
}
if (!flag('windows')) await pools()
if (!flag('pools')) await windows()
console.log(`${(bytes / 1e6).toFixed(1)} MB of new pictures`)
await close()
process.exit()
