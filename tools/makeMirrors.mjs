// Takes the pictures that mirrors show while one walks: what stands round each pool
// (src/renderer/around.ts) and opposite each few metres of shop windows (opposite.ts). A Mac's
// graphics card draws them in a few minutes, software takes half an hour for a pool and twenty
// seconds for a window. .github/workflows/mirrors.yml does it and sends the files.
//   node tools/makeMirrors.mjs [--gpu] [--pools|--windows] [--only=168,-183] [--all] [--part=0/6]
//   node tools/makeMirrors.mjs --join
// The files go to .test/light-home, where pages on this machine find them, and their names to
// src/baked/pools.json and src/baked/streets.json. What hardly changed keeps its files. `--only` takes what
// lies within 12 m of a place, `--all` writes what didn't change too. With `--part` it takes its
// share, goes on where it was if the browser was lost, and `--join` makes the two lists of all
// parts that lie in .test/pools-home.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { openStage, tidy } from './stage.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const folder = path.join(root, '.test/light-home'),
  sending = path.join(root, '.test/pools-home'),
  home = 'https://paris-exhibition-shapes.simonlast.org/pools/'
const flag = (name) => process.argv.includes('--' + name)
const only = process.argv
  .find((a) => a.startsWith('--only='))
  ?.slice(7)
  .split(',')
  .map(Number)
const wanted = ({ x, z }) => !only || Math.hypot(x - only[0], z - only[1]) <= 12
for (const one of [folder, sending]) mkdirSync(one, { recursive: true })
// This machine's share of the work, and what of it is done.
const part = process.argv.find((a) => a.startsWith('--part='))?.slice(7)
const [mine, parts] = (part ?? '0/1').split('/').map(Number)
const share = (all) => all.filter((_, i) => Math.floor((i * parts) / all.length) === mine)
const kind = ['pools', 'windows'].find(flag) ?? 'all'
const notes = path.join(sending, `${kind}-${mine}.json`)
const done =
  part && existsSync(notes) ? JSON.parse(readFileSync(notes, 'utf8')) : { pools: [], windows: [] }
const note = () => writeFileSync(notes, JSON.stringify(done))
const list = (name) => JSON.parse(readFileSync(path.join(root, 'src/baked', name), 'utf8'))
const said = () => Math.round(process.uptime()) + ' s'

async function kept(name) {
  const file = path.join(folder, name + '.webp')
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
  for (const one of [folder, sending]) writeFileSync(path.join(one, called + '.webp'), file)
  bytes += file.length
  return called
}
const came = new Map()
const given = (name) => {
  const all = Buffer.concat(came.get(name))
  came.delete(name)
  return all
}

let page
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
    if (now === asked) break
    asked = now
  }
}
const same = (a, b) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.05 && Math.cos(a[3] - b[3]) > 0.9999

async function pools() {
  const known = new Map(list('pools.json').pools.map((pool) => [pool.name, pool]))
  for (const { name } of share(done.all.pools.filter(wanted))) {
    if (done.pools.some((pool) => pool.name === name)) continue
    await whole(() => page.evaluate((name) => window.lookFromPool(name), name))
    let picture
    for (let n = 0; n < 3; n++) {
      // Once more if the sides asked for something that nobody had seen who looked round there.
      const asked = await page.evaluate(() => window.asked)
      picture = await page.evaluate((name) => window.takePool(name), name)
      await settled()
      if ((await page.evaluate(() => window.asked)) === asked) break
      if (n < 2) came.clear()
    }
    const { seat, wide, high } = picture
    const sight = given('sight'),
      far = given('far'),
      old = known.get(name)
    const news =
      flag('all') || (await changed(old?.sight, sight, 3)) || (await changed(old?.far, far, 3, 'first'))
    const raw = { raw: { width: wide, height: high, channels: 3 } }
    done.pools.push(
      news
        ? {
            ...{ name, seat, light: 'walk' },
            sight: write(await sharp(sight, raw).webp({ quality: 84, smartSubsample: true }).toBuffer()),
            far: write(await sharp(far, raw).webp({ lossless: true, effort: 4 }).toBuffer()),
          }
        : old,
    )
    note()
    console.log(name, news ? 'new' : 'as before', said())
  }
}

async function windows() {
  const before = list('streets.json').streets
  // Those of one stretch stand together, so that it is looked round only once for them all.
  const cell = ({ x, z }) => `${Math.round(x / 14)},${Math.round(z / 14)}`
  const cells = [...Map.groupBy(done.all.windows.filter(wanted), cell).values()].sort(
    ([a], [b]) => Math.round(a.z / 60) - Math.round(b.z / 60) || a.x - b.x,
  )
  for (const spots of share(cells)) {
    if (done.windows.some(({ n }) => n === spots.at(-1).n)) continue
    await whole(() => page.evaluate((n) => window.lookFromWindow(n), spots[0].n))
    for (const { n, x, y, z, angle } of spots) {
      const seat = [x, y, z, angle]
      const old = before.find((one) => same(one.seat, seat))
      const sides = []
      for (const k of [0, 1]) {
        const { wide, high } = await page.evaluate((half) => window.takeWindow(half), 2 * n + k)
        const picture = given('street')
        const news = flag('all') || (await changed(old?.sides[k], picture, 4, 'last'))
        const street = sharp(picture, { raw: { width: wide, height: high, channels: 4 } })
        const how = { quality: 82, alphaQuality: 100, exact: true, smartSubsample: true }
        sides[k] = news ? write(await street.webp(how).toBuffer()) : old.sides[k]
      }
      done.windows.push({ n, seat: seat.map((v) => Math.round(v * 1e4) / 1e4), light: 'walk', sides })
    }
    note()
    console.log(`${done.windows.length} windows`, said())
  }
}

/** Makes the lists. What no part has taken keeps what it had, and what is gone goes. */
function join() {
  const parts = readdirSync(sending)
    .filter((file) => file.endsWith('.json'))
    .map((file) => JSON.parse(readFileSync(path.join(sending, file), 'utf8')))
  const { all } = parts[0]
  const taken = (kind) => parts.flatMap((part) => part[kind])
  const [newPools, oldPools] = [taken('pools'), list('pools.json').pools]
  const pools = all.pools.flatMap(
    ({ name }) =>
      newPools.find((pool) => pool.name === name) ?? oldPools.find((pool) => pool.name === name) ?? [],
  )
  const [newOnes, oldOnes] = [taken('windows'), list('streets.json').streets]
  const streets = all.windows.flatMap(({ n, x, y, z, angle }) => {
    const { seat, light, sides } =
      newOnes.find((one) => one.n === n) ?? oldOnes.find((one) => same(one.seat, [x, y, z, angle])) ?? {}
    return seat ? [{ seat, light, sides }] : []
  })
  const save = (name, of, lines) =>
    writeFileSync(
      path.join(root, 'src/baked', name),
      `{\n  "${of}": [\n${lines.map((one) => '    ' + JSON.stringify(one)).join(',\n')}\n  ]\n}\n`,
    )
  save('pools.json', 'pools', pools)
  save('streets.json', 'streets', streets)
  console.log(
    `${pools.length} of ${all.pools.length} pools and ${streets.length} of ${all.windows.length} stretches of windows have their pictures`,
  )
}

if (flag('join')) {
  join()
  process.exit()
}
const stage = await openStage({
  width: 640,
  height: 400,
  gpu: flag('gpu'),
  first: () => {
    const none = () => {}
    window.renderProbe = { begin: none, end: none, frame: none, present: none }
    // Whoever looks round here would wait for the mirrors of every pool nearby.
    Object.assign(window.renderProbe, { drawMirrors: true, withoutMirrors: true })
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
page = stage.page
page.setDefaultTimeout(0)
await page.exposeFunction('keepPart', (name, text) => {
  if (!came.has(name)) came.set(name, [])
  came.get(name).push(Buffer.from(text, 'base64'))
})
await page.evaluate(() => import('/tools/mirrorsPage.js').then((m) => m.openFair(window.view)))
await tidy(page)
await settled()
console.log('open', said())
done.all = {
  pools: await page.evaluate(() => window.poolNames()),
  windows: await page.evaluate(() => window.windowSeats()),
}
if (!flag('windows')) await pools()
if (!flag('pools')) await windows()
console.log(`${(bytes / 1e6).toFixed(1)} MB of new pictures`)
await stage.close()
if (!part) {
  join()
  rmSync(notes)
}
process.exit()
