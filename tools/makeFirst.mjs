// Puts what the view from the entrance needs into one file, when the site is built
// (src/marquetry/drawn.ts). Only a real card knows what hides what, so a Mac opens the fair and
// writes the list down, and tools/keepShade.mjs keeps it for machines without one. They only
// gather the bytes. Needs the shapes of makeLibrary.mjs. HERE=1 makes a list without a card: that
// is for trying things out, as nothing hides anything there.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { readPieces } from '../src/marquetry/file.ts'
import { openLibrary } from '../src/marquetry/library.ts'
import { reader } from '../src/marquetry/kept.ts'
import { behindOf } from './door.mjs'
import { drawnFile } from './drawnFile.mjs'
import { digest, drawnBefore, firstMark, folder, laidAs, root } from './library.mjs'
import { stillFits } from './inOrder.mjs'
import { watcher } from './shown.mjs'
import { visit } from './visit.mjs'

// The door opens on a picture that is nowhere rougher than so many times what a scene may be shown with
// (`soft` in src/marquetry/chooser.ts): four dots of the screen. The rest comes while the pictures of the
// way in fade: first what is off by more than three, such as the rings in the scrolls of the low iron
// gates, 0.4 s after the door at 100 Mbit/s, and then the last touch.
const shown = [2, 1.5]
process.env.MARQUETRY = '1'
process.env.WITHOUT_FIRST = '1'
process.env.WITHOUT_PLACES = '1'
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
const read = (file) => (existsSync(file) ? JSON.parse(readFileSync(file)) : undefined)
/** The shaders that the door's list was counted with. */
const { shaders } = read(join(folder, 'shade/made.json')) ?? {}
/** What a Mac has kept, as `write` takes it, if it still holds. `ANEW=1` looks again all the same. */
function keptList() {
  const kept = read(join(drawnBefore, 'first.json'))
  if (process.env.ANEW || !stillFits(kept, { of, by, shaders })) return
  say('The list of the first view that is kept still holds.')
  return { ...kept, steps: kept.steps.map(([head, some, , much]) => [head, some, much]) }
}
const open = (before, other = {}) =>
  visit({
    module: '/tools/firstPage.js',
    call: 'handOver',
    before,
    word: 'first',
    say,
    // The page of a laptop, with as many dots as the scene ever draws while walking.
    width: 1440,
    height: 900,
    fine: 2,
    // It takes less than a minute on a Mac. Once it waited for itself, for ever.
    limit: card ? 180_000 : 0,
    ...other,
  })
async function look() {
  if (!card && !process.env.HERE) {
    const kept = join(drawnBefore, 'first.json')
    if (!existsSync(kept)) return missing('There is no list of the first view.')
    const told = JSON.parse(readFileSync(kept))
    // Then it may name a few steps too many or too few, which the page asks for by itself.
    if (told.by && told.by !== by) say('The list of the first view was made with other code.')
    const { pictures, halved, behind, covered, late } = told
    if (told.of === of)
      return {
        steps: told.steps.map(([head, some, , much]) => [head, some, much]),
        ...{ pictures, halved, behind, covered, late },
      }
    const steps = translated(told.steps)
    if (steps) return { steps, pictures, halved, behind, covered, late }
    return missing('The list of the first view is of other shapes, and is left out.')
  }
  return await open(card ? '' : pretending())
}
/**
 * Finds the ways of drawing that show nothing at the gate, so that the door needn't wait for them
 * (door.mjs), and adds them to the list. A visit of its own, as counting changes how the page draws.
 * `node tools/makeFirst.mjs --ways` does only this, for shapes and shaders that are there already.
 */
async function countWays() {
  delete process.env.WITHOUT_FIRST
  const told = await open(`window.again = true;${watcher()}`).catch((error) =>
    say(`The door waits for all ways of drawing. ${error.message}`),
  )
  if (!told?.shows) return
  const { shaders } = JSON.parse(readFileSync(join(folder, 'shade/made.json')))
  const kept = JSON.parse(readFileSync(join(folder, 'shade', shaders)))
  const behind = behindOf(kept.ahead, reader(kept), told.shows)
  say(`${behind.length} of ${kept.ahead.ways.length} ways of drawing show nothing at the gate`)
  const list = join(folder, 'first/steps.json')
  writeFileSync(list, JSON.stringify({ ...JSON.parse(readFileSync(list)), behind }))
}
/** The lists that a count adds to. Without a card also the one that is kept. */
const lists = () =>
  [join(folder, 'first/steps.json'), ...(card ? [] : [join(drawnBefore, 'first.json')])].filter((file) =>
    existsSync(file),
  )
const add = (change) => {
  for (const list of lists()) {
    const told = JSON.parse(readFileSync(list))
    writeFileSync(list, JSON.stringify({ ...told, ...change(told) }))
  }
}
/**
 * Finds what nobody sees from the entrance, for the door not to wait for it (coveredPage.js): the pictures
 * that hang only there, and the shapes that stand only there, further off than one walks in a moment, and
 * throw no shadow on anything one sees. Those come once they show, as all that is not at the gate, and
 * what the page has to know of them comes in a second half of the library's first file. Where
 * things stand decides, so this needs no card, only a quarter of an hour without one:
 * `node tools/makeFirst.mjs --covered`.
 */
async function countCovered() {
  // Once in some builds a file didn't load, and the door then waited for more than it has to.
  const twice = (before, other) =>
    open(before, other).catch((error) => (say(`Once more, as ${error.message}`), open(before, other)))
  const needed = lists().flatMap((file) => {
    const { pictures = [], covered = [] } = JSON.parse(readFileSync(file))
    return [...pictures, ...covered]
  })
  // The page keeps its own shapes for this, so it needs none of the library's.
  process.env.MARQUETRY = ''
  const told = await twice(`window.needed = ${JSON.stringify(needed)}; window.all = true`, {
    ...{ module: '/tools/coveredPage.js', word: 'covered', search: 'core=0' },
  }).catch((error) => say(`The door waits for what nobody sees too. ${error.message}`))
  process.env.MARQUETRY = '1'
  if (!told) return
  const { covered, hidden } = told
  add(({ pictures, covered: before = [] }) => ({
    // One that has come into view since the last count is needed again.
    pictures: [...new Set([...pictures, ...before])].filter((name) => !covered.includes(name)).sort(),
    covered,
  }))
  say(`${covered.length} pictures hang only on what nobody sees from the gate`)
  process.env.WITHOUT_FIRST = '1'
  const found = await twice(
    `${card ? '' : pretending()};window.outOfSight = ${JSON.stringify(hidden)}`,
    {
      module: '/tools/unseenPage.js',
    },
  ).catch((error) => say(`The door waits for shapes that nobody sees too. ${error.message}`))
  delete process.env.WITHOUT_FIRST
  if (!found) return
  const unseen = new Set(found.unseen)
  add(({ steps }) => ({
    steps: steps.filter(([, , mark]) => !unseen.has(mark && library.where(mark)?.[0])),
    // The library sends these behind the door (halfFiles.mjs).
    late: [...unseen].map((start) => marks.get(start)),
  }))
  say(`${unseen.size} of ${found.of} shapes neither show from the gate nor stand near it`)
  const list = join(folder, 'first/steps.json')
  if (!existsSync(list)) return
  const { steps, ...rest } = JSON.parse(readFileSync(list))
  await write({ ...rest, steps: steps.map(([head, some, , much]) => [head, some, much]) })
}
/** Both lists in one. */
function joined(one, other) {
  const all = new Map()
  for (const { steps } of [one, other])
    for (const [head, some, much] of steps) {
      if (!all.has(head)) all.set(head, new Map())
      const mine = all.get(head)
      some.forEach((s, i) => mine.set(s, Math.max(mine.get(s) ?? 0, much[i])))
    }
  const steps = [...all].map(([head, mine]) => {
    const some = [...mine.keys()].sort((a, b) => a - b)
    return [head, some, some.map((s) => mine.get(s))]
  })
  // As fine as either needed it.
  const halved = { ...one.halved }
  for (const [name, times] of Object.entries(other.halved))
    halved[name] = Math.min(times, halved[name] ?? Infinity)
  return { steps, pictures: [...new Set([...one.pictures, ...other.pictures])].sort(), halved }
}
async function write({ steps, pictures = [], halved = {}, behind = [], covered = [], late = [] }) {
  // An older one would lie beside it, or be taken for it.
  rmSync(join(folder, 'first'), { recursive: true, force: true })
  if (!steps) return
  mkdirSync(join(folder, 'first'), { recursive: true })
  // What is missed most comes first, so that a visitor soon sees all in its shape.
  const all = await drawnFile(
    library,
    steps.map(([head, some, much]) => [marks.get(head), some, much]),
    shown,
  )
  const file = `${digest(all).slice(0, 12)}.bin`
  writeFileSync(join(folder, 'first', file), all)
  writeFileSync(
    join(folder, 'first', 'steps.json'),
    JSON.stringify({
      of,
      by,
      shaders,
      laid: laidAs(),
      file,
      pictures,
      halved,
      behind,
      covered,
      late,
      steps: steps.map(([head, some, much]) => [head, some, marks.get(head), much]),
    }),
  )
  const many = steps.reduce((n, [, some]) => n + some.length, 0)
  say(
    `${steps.length} shapes, ${many} steps, ${pictures.length} pictures, ${(all.length / 1e6).toFixed(1)} MB`,
  )
}
if (process.argv.includes('--ways')) {
  await countWays()
  process.exit()
}
if (process.argv.includes('--covered')) {
  await countCovered()
  process.exit()
}
const kept = card && keptList()
const found = kept || ((await look()) ?? {})
await write(found)
if (card && !kept && found.steps) {
  // Once more with that file, as whoever visits will.
  delete process.env.WITHOUT_FIRST
  const missed = await open('window.again = true').catch((error) =>
    say(`The second round failed, and the list is that of the first. ${error.message}`),
  )
  if (missed?.steps) await write(joined(found, missed))
  await countCovered()
  await countWays()
}
process.exit()
