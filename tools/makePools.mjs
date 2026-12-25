// Takes the pictures of what stands round each pool, which its water mirrors while one walks
// (src/renderer/around.ts). A Mac's graphics card draws them in a few minutes, software takes
// half an hour for one. .github/workflows/pools.yml has a hosted Mac do it and sends the files.
//   node tools/makePools.mjs [--gpu] [--only=168,-183] [--all]
// The files go to .test/light-home, where pages on this machine find them, and their names to
// src/pools.json. A pool round which nothing changed keeps its files. `--only` takes the pools
// within 12 m of a place, `--all` writes those that didn't change too.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { openStage, tidy } from './stage.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const list = join(root, 'src/pools.json'),
  folder = join(root, '.test/light-home'),
  sending = join(root, '.test/pools-home')
const only = process.argv
  .find((a) => a.startsWith('--only='))
  ?.slice(7)
  .split(',')
  .map(Number)
for (const one of [folder, sending]) mkdirSync(one, { recursive: true })
const known = JSON.parse(readFileSync(list, 'utf8'))
const before = new Map(known.pools.map((pool) => [pool.name, pool]))

async function kept(name) {
  const file = join(folder, name + '.webp')
  if (existsSync(file)) return readFileSync(file)
  const got = await fetch(known.home + name + '.webp')
  if (got.ok) return Buffer.from(await got.arrayBuffer())
}
// The share of dots whose light or distance is another. Distances may stray by two steps.
async function changed(name, now, far) {
  const file = await kept(name)
  if (!file) return 1
  const old = await sharp(file).removeAlpha().raw().toBuffer()
  if (old.length !== now.length) return 1
  let off = 0
  for (let k = 0; k < now.length; k += 3)
    if (far) {
      if (Math.abs(256 * (old[k] - now[k]) + old[k + 1] - now[k + 1]) > 2) off++
    } else if (Math.max(...[0, 1, 2].map((c) => Math.abs(old[k + c] - now[k + c]))) > 24) off++
  return (3 * off) / now.length
}
const came = new Map(),
  written = []
async function write({ name, seat, light, wide, high }) {
  const [sight, far] = ['sight', 'far'].map((one) => Buffer.concat(came.get(`${name}-${one}`)))
  came.clear()
  const old = before.get(name)
  if (old && !process.argv.includes('--all')) {
    const off = await Promise.all([changed(old.sight, sight, false), changed(old.far, far, true)])
    if (Math.max(...off) < 0.004) return void (written.push(old), console.log(`${name}: as before`))
  }
  const raw = { raw: { width: wide, height: high, channels: 3 } }
  const files = await Promise.all([
    sharp(sight, raw).webp({ quality: 84, smartSubsample: true }).toBuffer(),
    sharp(far, raw).webp({ lossless: true, effort: 4 }).toBuffer(),
  ])
  const names = files.map((file) => {
    const called = createHash('sha256').update(file).digest('hex').slice(0, 20)
    for (const one of [folder, sending]) writeFileSync(join(one, called + '.webp'), file)
    return called
  })
  written.push({ name, seat, light, sight: names[0], far: names[1] })
  console.log(`${name}: ${files.map((file) => (file.length / 1e6).toFixed(2)).join(' and ')} MB`)
}

const { page, close } = await openStage({
  width: 640,
  height: 400,
  gpu: process.argv.includes('--gpu'),
  first: () => {
    const none = () => {}
    window.renderProbe = { begin: none, end: none, frame: none, present: none, drawPools: true }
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
const said = () => Math.round(process.uptime()) + ' s'
const settled = async () => {
  await page.waitForLoadState('networkidle')
  for (let calm = 0; calm < 3;) {
    await page.waitForTimeout(150)
    calm = (await page.evaluate(() => window.busy)) > 0 ? 0 : calm + 1
  }
}
await page.evaluate(() => import('/tools/poolsPage.js').then((m) => m.openFair(window.view)))
await tidy(page)
await settled()
console.log('open', said())
const all = await page.evaluate(() => window.poolNames())
for (const { name, x, z } of all) {
  if (only && Math.hypot(x - only[0], z - only[1]) > 12) continue
  // Again until nothing more comes: plants, statues and full pictures ask for themselves once seen.
  for (let asked = -1, n = 0; n < 6; n++) {
    await page.evaluate((name) => window.lookFrom(name), name)
    await settled()
    const now = await page.evaluate(() => window.asked)
    if (now === asked && n > 1) break
    asked = now
  }
  await write(await page.evaluate((name) => window.takePool(name), name))
  console.log(said())
}
// Pools that were not asked for keep what they have. Those that are gone or moved lose theirs.
for (const { name } of all)
  if (before.has(name) && !written.some((w) => w.name === name)) written.push(before.get(name))
written.sort((a, b) => a.name.localeCompare(b.name))
writeFileSync(list, JSON.stringify({ ...known, pools: written }, null, 2) + '\n')
console.log(`${written.length} of ${all.length} pools have their pictures`)
await close()
process.exit()
