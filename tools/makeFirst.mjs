// Puts what the view from the entrance needs into one file, when the site is built
// (src/marquetry/first.ts). Only a real card knows what hides what, so a Mac opens the fair and
// writes the list down, and tools/keepShade.mjs keeps it for machines without one. They only
// gather the bytes. Needs the shapes of makeLibrary.mjs. HERE=1 makes a list without a card: that
// is for trying things out, as nothing hides anything there.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'
import { readPieces } from '../src/marquetry/file.ts'
import { writeFirst } from '../src/marquetry/first.ts'
import { openLibrary } from '../src/marquetry/library.ts'
import { digest, drawnBefore, firstMark, folder, laidAs, root } from './library.mjs'
import { visit } from './visit.mjs'

process.env.MARQUETRY = '1'
process.env.WITHOUT_FIRST = '1'
// So that the page asks for full pictures as a visitor's does (tools/smallPictures.mjs).
process.env.SMALL_PICTURES = '1'
const begun = Date.now()
const say = (text) => console.log(`${((Date.now() - begun) / 1000).toFixed(0)} s: ${text}`)
const files = readdirSync(folder)
  .filter((file) => file.endsWith('.bin'))
  .sort()
const start = new Uint8Array(gunzipSync(readFileSync(join(folder, files[0]))))
const packed = new Map()
const fileOf = (i) => {
  if (!packed.has(i)) packed.set(i, readFileSync(join(folder, files[i])))
  return packed.get(i)
}
const library = await openLibrary(async (i) => (i ? new Uint8Array(gunzipSync(fileOf(i))) : start), {
  spans: async (i, from, to) => new Uint8Array(fileOf(i).subarray(from, to)),
  unpack: async (bytes) => new Uint8Array(gunzipSync(bytes)),
})
const places = library.all()
const of = digest(JSON.stringify(places))
// Machines differ in the last bit of a sum now and then, and one shape more or less moves all that
// come behind it. So a list that is kept tells each shape by its mark as well.
const marks = new Map(library.named().map(([mark, where]) => [where[0], mark]))
function translated(steps) {
  // Two marks may tell of one shape, which then needs the steps of both.
  const found = new Map()
  for (const [, some, mark, much] of steps) {
    const where = mark && library.where(mark)
    if (!where) continue
    const { begin } = readPieces(library.at(where).head)
    if (!some.every((s) => s + 1 < begin.length)) continue
    const all = found.get(where[0]) ?? new Map()
    some.forEach((s, i) => all.set(s, Math.max(all.get(s) ?? 0, much[i])))
    found.set(where[0], all)
  }
  say(`The list of the Mac is of other shapes. ${found.size} of its ${steps.length} are here.`)
  return found.size > 0.9 * steps.length
    ? [...found].map(([where, all]) => {
        const steps = [...all.keys()].sort((a, b) => a - b)
        return [where, steps, steps.map((s) => all.get(s))]
      })
    : undefined
}
// Without a list a visitor waits several seconds longer, and nothing else tells.
function missing(why) {
  if (process.env.CI)
    throw Error(`${why} On a Mac: MARQUETRY=1 npm run build && node tools/keepShade.mjs`)
  say(why)
}
const by = firstMark()

// Without a card, nothing is drawn, and what only serves to draw is left out.
function pretending() {
  const [pretend, rest] = readFileSync(join(root, 'tools/pretend.js'), 'utf8').split(
    '// Nor does anyone',
  )
  if (!rest) throw Error('Cannot tell drawing from choosing in tools/pretend.js')
  return `${pretend}
    for (const name of ['writeTexture', 'copyExternalImageToTexture']) GPUQueue.prototype[name] = none
    const begin = GPUCommandEncoder.prototype.beginComputePass
    GPUCommandEncoder.prototype.beginComputePass = function (what) {
      const pass = begin.call(this, what)
      if (/corners|whole|what hides|mark|how many|gather/.test(what?.label))
        pass.dispatchWorkgroups = pass.dispatchWorkgroupsIndirect = none
      return pass
    }`
}
const card = process.platform === 'darwin'
async function look() {
  if (!card && !process.env.HERE) {
    const kept = join(drawnBefore, 'first.json')
    if (!existsSync(kept)) return missing('There is no list of the first view.')
    const told = JSON.parse(readFileSync(kept))
    if (told.by && told.by !== by)
      return missing('The list of the first view was made otherwise, and is left out.')
    const { pictures } = told
    if (told.of === of)
      return { steps: told.steps.map(([head, some, , much]) => [head, some, much]), pictures }
    const steps = translated(told.steps)
    if (steps) return { steps, pictures }
    return missing('The list of the first view is of other shapes, and is left out.')
  }
  return await visit({
    module: '/tools/firstPage.js',
    call: 'handOver',
    before: card ? '' : pretending(),
    word: 'first',
    say,
    // The page of a laptop, with as many dots as the scene ever draws while walking.
    width: 1440,
    height: 900,
    fine: 2,
  })
}
const { steps, pictures = [] } = (await look()) ?? {}
// An older one would lie beside it, or be taken for it.
rmSync(join(folder, 'first'), { recursive: true, force: true })
if (steps) {
  mkdirSync(join(folder, 'first'), { recursive: true })
  const byHead = new Map(places.map((where) => [where[0], where]))
  const cuttings = []
  for (const [head, some, much] of steps) {
    const where = byHead.get(head)
    const { head: numbers, source } = library.at(where)
    const { at, begin } = readPieces(numbers)
    for (const [i, step] of some.entries()) {
      const [from, to] = [at[begin[step]], at[begin[step + 1]]]
      // What lies in the first file, or in one without blocks, comes with that.
      if (from === to || !library.blocksOf(where, from, to).length) continue
      cuttings.push({ where: head, step, much: much[i], bytes: await source(from, to) })
    }
  }
  // What is missed most comes first, so that on a slow line a visitor soon sees all in its shape.
  cuttings.sort((a, b) => b.much - a.much)
  const pack = (bytes) => gzipSync(bytes, { level: 9 })
  const all = writeFirst(new Map(steps.map(([head, some]) => [head, some])), cuttings, pack)
  const file = `${digest(all).slice(0, 12)}.bin`
  writeFileSync(join(folder, 'first', file), all)
  writeFileSync(
    join(folder, 'first', 'steps.json'),
    JSON.stringify({
      of,
      by,
      laid: laidAs(),
      file,
      pictures,
      steps: steps.map(([head, some, much]) => [head, some, marks.get(head), much]),
    }),
  )
  const many = steps.reduce((n, [, some]) => n + some.length, 0)
  say(
    `${steps.length} shapes, ${many} steps, ${pictures.length} pictures, ${(all.length / 1e6).toFixed(1)} MB`,
  )
}
process.exit()
