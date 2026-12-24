// Puts what the view from the entrance needs into one file, when the site is built
// (src/marquetry/first.ts). Only a real card knows what hides what, so a Mac opens the fair and
// writes the list down, and tools/keepShade.mjs keeps it for machines without one. They only
// gather the bytes. Needs the shapes of makeLibrary.mjs. HERE=1 makes a list without a card: that
// is for trying things out, as nothing hides anything there.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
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
const library = await openLibrary(async () => start)
const places = library.all()
const of = digest(JSON.stringify(places))
// Machines differ in the last bit of a sum now and then, and one shape more or less moves all that
// come behind it. So a list that is kept tells each shape by its mark as well.
const marks = new Map(library.named().map(([mark, where]) => [where[0], mark]))
function translated(steps) {
  // Two marks may tell of one shape, which then needs the steps of both.
  const found = new Map()
  for (const [, some, mark] of steps) {
    const where = mark && library.where(mark)
    if (!where) continue
    const { begin } = readPieces(library.at(where).head)
    if (some.every((s) => s + 1 < begin.length))
      found.set(where[0], [...new Set([...(found.get(where[0]) ?? []), ...some])].sort((a, b) => a - b))
  }
  say(`The list of the Mac is of other shapes. ${found.size} of its ${steps.length} are here.`)
  return found.size > 0.9 * steps.length ? [...found] : undefined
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
    if (told.of === of) return { steps: told.steps, pictures }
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
  const long = library.packed
  const byHead = new Map(places.map((where) => [where[0], where]))
  const wanted = new Map()
  for (const [head, some] of steps) {
    const where = byHead.get(head)
    const { at, begin } = readPieces(library.at(where).head)
    for (const s of some)
      for (const [file, block] of library.blocksOf(where, at[begin[s]], at[begin[s + 1]]))
        wanted.set(`${file} ${block}`, [file, block])
  }
  const read = new Map()
  const blocks = [...wanted.values()]
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map(([file, block]) => {
      if (!read.has(file)) read.set(file, readFileSync(join(folder, files[file])))
      const from = long[file].slice(0, block).reduce((a, b) => a + b, 0)
      return [file, block, read.get(file).subarray(from, from + long[file][block])]
    })
  const all = writeFirst(new Map(steps), blocks)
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
      steps: steps.map(([head, some]) => [head, some, marks.get(head)]),
    }),
  )
  const many = steps.reduce((n, [, some]) => n + some.length, 0)
  say(
    `${steps.length} shapes, ${many} steps, ${blocks.length} blocks, ${pictures.length} pictures, ${(all.length / 1e6).toFixed(1)} MB`,
  )
}
process.exit()
