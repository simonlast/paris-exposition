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
  JSON.parse(textOf('src/world/places.json'))
    .flatMap(({ name }) => name.match(/\p{Lu}\p{L}{3,}/gu) ?? [])
    .filter((word) => !common.has(word)),
)
for (const word of ['Paris', '1925', 'exposition', 'fair', 'exhibition', 'pavilion', 'DELZA', 'Seine'])
  names.add(word)
// Whose houses stood there. Other peoples are free to come into a text about drawing.
for (const word of 'Greek Belgian Polish Japanese Danish Swedish Dutch Italian Austrian Czech Turkish Soviet'.split(
  ' ',
))
  names.add(word)
/** One certain place, where any scene has many or none: "the bridge", but not "a bridge". */
const certain =
  /\bthe (?:\w+ )?(?:bridge|entrance|gate|court|courtyard|esplanade|river|city|fountain|embankment|trees?|lawns?|statues?)\b/gi
/** Names of the fair in a text, its own places, and numbers of its photographs. */
const known = (text) => [
  ...new Set([
    ...(text.match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => names.has(word)),
    ...(text.match(/\bA\d{5}S?\b/g) ?? []),
    ...(text.match(certain) ?? []),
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
  assert.deepEqual(known('45 at the Greek house'), ['Greek'])
  assert.deepEqual(known('a tree on a bridge, or the trees of the city'), ['the trees', 'the city'])
  for (const file of files) assert.deepEqual(known(textOf(folder + file)), [], folder + file)
})
test('the example has nothing to do with the fair, and one way into the library', () => {
  const own = 'examples/marquetry/'
  for (const file of readdirSync(own)) {
    const text = textOf(own + file)
    assert.deepEqual(known(text), [], own + file)
    for (const from of taken(text))
      assert.ok(/^\.\/|^three/.test(from) || file === 'stage.ts', `${own}${file} takes ${from}`)
  }
})
