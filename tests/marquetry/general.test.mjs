import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync, readdirSync } from 'node:fs'

// Marquetry draws any scene. It must neither reach into the exposition nor know its names.
const folder = 'src/marquetry/'
const files = readdirSync(folder).filter((f) => f.endsWith('.ts'))
const textOf = (path) => readFileSync(path, 'utf8')
/** What a file takes from elsewhere, workers and types included. */
const taken = (text) =>
  [
    ...text.matchAll(/^\s*(?:import|export)\b[^'"]*?\bfrom\s*['"]([^'"]+)/gm),
    ...text.matchAll(/^\s*import\s*['"]([^'"]+)/gm),
    ...text.matchAll(/\bimport\(\s*['"]([^'"]+)/g),
    ...text.matchAll(/\bnew URL\(\s*['"]([^'"]+)/g),
  ].map((m) => m[1])
const packages = /^(three|meshoptimizer|naga-wasm|@webgpu\/glslang)(\/|$)/

// Words of a place name that say nothing about the fair.
const common = new Set(
  'Avenue Bureau Cour Entrance Gate Grand Group House Palace Pavilion Petit Place Pont Poste Shop Terrace Tour Water'.split(
    ' ',
  ),
)
const names = new Set(
  JSON.parse(textOf('src/places.json'))
    .flatMap(({ name }) => name.match(/\p{Lu}\p{L}{3,}/gu) ?? [])
    .filter((word) => !common.has(word)),
)
for (const word of ['Paris', '1925', 'exposition', 'exhibition', 'pavilion', 'DELZA', 'Seine'])
  names.add(word)
/** Names of the fair in a text, and numbers of its photographs. */
const known = (text) => [
  ...new Set([
    ...(text.match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => names.has(word)),
    ...(text.match(/\bA\d{5}S?\b/g) ?? []),
  ]),
]

test('the library takes nothing from outside its own folder', () => {
  assert.ok(files.length > 15)
  for (const file of files)
    for (const from of taken(textOf(folder + file)))
      assert.ok(
        /^\.\/[\w.]+$/.test(from) || packages.test(from),
        `${folder}${file} takes something from ${from}`,
      )
})
test('the library knows no name of the fair', () => {
  assert.deepEqual(known('A sheet for Belgique, as in A45501S'), ['Belgique', 'A45501S'])
  for (const file of files) assert.deepEqual(known(textOf(folder + file)), [], folder + file)
})
test('the example has nothing to do with the fair, and one door to the library', () => {
  const own = 'examples/marquetry/'
  for (const file of readdirSync(own)) {
    const text = textOf(own + file)
    assert.deepEqual(known(text), [], own + file)
    for (const from of taken(text))
      assert.ok(/^\.\/|^three/.test(from) || file === 'stage.ts', `${own}${file} takes ${from}`)
  }
})
// The door still stands outside the library, and this is what holds it there. The list
// may only become shorter: once it is empty, the door can move in.
test('nothing new ties the door to the fair', () => {
  const door = textOf('src/renderer/joined.ts')
  const ties = taken(door).filter((from) => !packages.test(from) && !from.startsWith('../marquetry/'))
  assert.deepEqual(ties.sort(), [
    '../geometry/numbers.ts',
    './blend.ts',
    './cast.ts',
    './profiling.ts',
    './roster.ts',
  ])
  assert.deepEqual(known(door), ['DELZA'])
})
