// Takes the pictures of what stands round each pool, which its water mirrors while one walks
// (src/renderer/around.ts). Run it on a Mac after the build whose fair it shows, and commit
// tools/pools. A pool round which nothing changed keeps its files. In software (HERE=1) a pool
// takes many minutes: only for trying things out.
//   MARQUETRY=1 npm run build && node tools/makePools.mjs [--only=-172,-183] [--all]
// `--only` takes the pools within 12 m of a place, `--all` writes those that didn't change too.
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { root } from './library.mjs'
import { kept, list, poolsKept } from './pools.mjs'
import { visit } from './visit.mjs'

const only = process.argv
  .find((a) => a.startsWith('--only='))
  ?.slice(7)
  .split(',')
  .map(Number)
const mac = process.platform === 'darwin'
if (!mac && !process.env.HERE) throw Error('Only a Mac draws this in good time')
process.env.MARQUETRY = '1'
process.env.LIBRARY ??= 'near'
mkdirSync(kept, { recursive: true })
const before = new Map(poolsKept().map((pool) => [pool.name, pool]))
const came = new Map()
const raw = ({ wide, high }) => ({ raw: { width: wide, height: high, channels: 3 } })
// Dots whose light or distance is another. Distances may stray by two steps.
async function differs(name, picture, one) {
  const old = await sharp(join(kept, `${name}-${one}.webp`))
    .removeAlpha()
    .raw()
    .toBuffer()
  const now = came.get(`${name}-${one}`)
  if (old.length !== now.length) return 1
  let off = 0
  for (let k = 0; k < now.length; k += 3)
    if (one === 'far') {
      if (Math.abs(256 * (old[k] - now[k]) + old[k + 1] - now[k + 1]) > 2) off++
    } else if (Math.max(...[0, 1, 2].map((c) => Math.abs(old[k + c] - now[k + c]))) > 24) off++
  return (3 * off) / now.length
}
const written = []
async function write(picture) {
  const { name, seat, light } = picture
  const old = before.get(name)
  if (old && !process.argv.includes('--all')) {
    const off = Math.max(
      ...(await Promise.all(['sight', 'far'].map((one) => differs(name, picture, one)))),
    )
    if (off < 0.004) {
      written.push(old)
      return console.log(`${name}: as before`)
    }
  }
  await Promise.all([
    sharp(came.get(name + '-sight'), raw(picture))
      .webp({ quality: 84, smartSubsample: true })
      .toFile(join(kept, name + '-sight.webp')),
    sharp(came.get(name + '-far'), raw(picture))
      .webp({ lossless: true, effort: 4 })
      .toFile(join(kept, name + '-far.webp')),
  ])
  written.push({ name, seat, light })
  const [a, b] = ['sight', 'far'].map((one) =>
    (statSync(join(kept, `${name}-${one}.webp`)).size / 1e6).toFixed(2),
  )
  console.log(`${name}: ${a} and ${b} MB`)
}
let busy = Promise.resolve()
const { all } = await visit({
  keep: (name, text) => {
    const at = name.indexOf('{')
    if (at < 0)
      return void came.set(
        name,
        Buffer.concat([came.get(name) ?? Buffer.alloc(0), Buffer.from(text, 'base64')]),
      )
    const picture = JSON.parse(name)
    return (busy = write(picture).then(() =>
      ['sight', 'far'].forEach((one) => came.delete(`${picture.name}-${one}`)),
    ))
  },
  module: '/tools/poolsPage.js',
  call: 'allPools',
  before: `const none = () => {}
window.renderProbe = { begin: none, end: none, frame: none, present: none, unseen: true, drawPools: true }
window.wanted = ${JSON.stringify({ only })}
${mac ? '' : readFileSync(join(root, 'tools/soft.js'), 'utf8')}`,
  word: 'pools',
  say: console.log,
  width: 640,
  height: 400,
})
await busy
// Pools that were not asked for keep what they have. Those that are gone or moved lose theirs.
const names = new Set(all)
for (const pool of before.values())
  if (names.has(pool.name) && !written.some(({ name }) => name === pool.name)) written.push(pool)
written.sort((a, b) => a.name.localeCompare(b.name))
writeFileSync(list, `[\n${written.map((pool) => '  ' + JSON.stringify(pool)).join(',\n')}\n]\n`)
for (const file of readdirSync(kept))
  if (file.endsWith('.webp') && !written.some(({ name }) => file.startsWith(name + '-')))
    rmSync(join(kept, file))
console.log(`${written.length} of ${all.length} pools have their pictures`)
process.exit()
