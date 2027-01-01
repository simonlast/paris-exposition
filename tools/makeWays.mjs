// Writes down which ways of drawing the fair needs, when the site is built, so that the card
// makes them while a visitor's files load (src/marquetry/ahead.ts). Nothing is drawn for it:
// see pretend.js. Needs the shapes of makeLibrary.mjs, and the shadow map and shaders of
// makeShade.mjs, which it adds to.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { answersOf, keep, reader } from '../src/marquetry/kept.ts'
import { calmly, digest, drawers, folder, root } from './library.mjs'
import { visit } from './visit.mjs'

process.env.MARQUETRY = '1'
process.env.WITHOUT_WAYS = '1'
const list = join(folder, 'shade/made.json')
const made = JSON.parse(readFileSync(list))
const begun = Date.now()
const say = (text) => console.log(`${((Date.now() - begun) / 1000).toFixed(0)} s: ${text}`)
const told = JSON.parse(
  await visit({
    search: 'gpu&core=new' + calmly,
    module: '/tools/waysPage.js',
    call: 'handOver',
    before: readFileSync(join(root, 'tools/pretend.js'), 'utf8'),
    word: 'ways',
    say,
  }),
)
// What only the shadow map needed stays.
const before = JSON.parse(readFileSync(join(folder, 'shade', made.shaders)))
const all = new Map()
for (const kept of [before, told.walk]) {
  const read = reader(kept)
  for (const name of Object.keys(kept.shaders)) all.set(name, read(name))
}
const put = (shaders, ahead, answers) => {
  const text = JSON.stringify(keep(shaders, ahead, answers))
  const file = `shaders-${digest(text).slice(0, 12)}.json`
  writeFileSync(join(folder, 'shade', file), text)
  say(`${ahead.ways.length} ways of drawing, ${(text.length / 1e6).toFixed(1)} MB with their shaders`)
  return file
}
const known = answersOf(told.walk),
  answered = new Set(known.map(([name]) => name))
const shaders = put(all, told.walk.ahead, known)
// What only photographs need, or only saves time, comes after the opening, in a file that needs no other.
const { layouts, ways, door } = told.all.ahead
const early = new Set(told.walk.ahead.ways.map((way) => JSON.stringify(way)))
const unknown = (way) => !early.has(JSON.stringify(way))
const rest = ways.filter(unknown)
const read = reader(told.all)
const names = new Set(
  rest.flatMap(({ vertex, fragment }) => [vertex, fragment ?? vertex]).map((s) => s.module),
)
for (const name of Object.keys(told.all.shaders)) if (!all.has(name)) names.add(name)
const later = put(
  [...names].map((name) => [name, read(name)]),
  { layouts, ways: rest, door: ways.slice(0, door).filter(unknown).length },
  answersOf(told.all).filter(([name]) => !answered.has(name)),
)
writeFileSync(list, JSON.stringify({ ...made, shaders, later, ways: drawers() }))
process.exit()
