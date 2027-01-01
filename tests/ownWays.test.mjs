// The fair is drawn one way: shapes in levels, chosen by how many dots they are off on the screen
// (docs/one-way-of-drawing.md). This counts the places in the code that still draw or choose by a rule of
// their own. The list in ownWays.json may only get shorter: a new place fails, and so does a line that is
// no longer true. After taking one out: node tests/ownWays.test.mjs --shorter
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

const root = new URL('../', import.meta.url)
const listed = new URL('ownWays.json', import.meta.url)
// The core itself, old pictures, and what only loads.
const leftOut = /^src\/(marquetry|archive|loading)\//

export const rules = {
  'levels of its own (LOD, Tiers, Crowd)': /new (T\.LOD|Tiers|Crowd)\(/g,
  'copies chosen by the page': /(?<!part)\.count = /g,
  'does something of its own when drawn': /\.onBefore(Render|Shadow) = /g,
  'draws a part of a shape': /\.setDrawRange\(/g,
  'a second shape for mirrors or shadows': /\.layers\.set\(reflected\w+(\(\w*\))?\)/g,
  'put away by the page': /\.layers\.(disable\(|mask = 0\b)/g,
  'cut out by a picture': /alphaTest: /g,
  'other quality while moving': /\bmirrorScaleMoving\b|\bstill \? /g,
}

// What has the same text but chooses no level: the page would draw the same things without it.
export const noLevel = {
  'src/renderer/steady.ts': [
    'draws a part of a shape',
    'the rectangles of the picture that a last step goes over',
  ],
  'src/renderer/alike.ts': [
    'draws a part of a shape',
    'a copy without colours takes over what the shape says',
  ],
  'src/renderer/finish/motes.ts': [
    'copies chosen by the page',
    'how much dust is in the air, set in the look',
  ],
  'src/renderer/staticBatches.ts': ['put away by the page', 'one picture drawn over several frames'],
  'src/renderer/packAway.ts': ['other quality while moving', 'how fast the next place is unpacked'],
  'src/places/pomone/pomone.ts': [
    'cut out by a picture',
    'five flat sheets of two triangles behind a door',
  ],
  'src/renderer/pictures.ts': ['other quality while moving', 'how fast pictures go to the card'],
}

/** How often each rule's text stands in each file. `files` are pairs of a name and its text. */
export function count(files) {
  const found = {}
  for (const [name, pattern] of Object.entries(rules)) {
    found[name] = {}
    for (const [file, text] of files) {
      const code = text.replace(/^\s*(\/\/|\*|\/\*).*$/gm, '')
      if (noLevel[file]?.[0] === name) continue
      const many = [...code.matchAll(pattern)].length
      if (many) found[name][file] = many
    }
  }
  return found
}

/** What there is more of than the list allows, and what the list still has though it is gone. */
export function compare(found, list) {
  const more = [],
    gone = []
  for (const name in rules)
    for (const file of new Set([...Object.keys(found[name]), ...Object.keys(list[name] ?? {})])) {
      const now = found[name][file] ?? 0,
        had = list[name]?.[file] ?? 0
      if (now > had) more.push(`${file}: ${name}, ${now} for ${had}`)
      if (now < had) gone.push(`${file}: ${name}, ${now} for ${had}`)
    }
  return { more, gone }
}

const files = readdirSync(new URL('src/', root), { recursive: true })
  .map((f) => 'src/' + f.replaceAll('\\', '/'))
  .filter((f) => f.endsWith('.ts') && !leftOut.test(f))
  .sort()
  .map((f) => [f, readFileSync(new URL(f, root), 'utf8')])
const found = count(files)

if (process.argv.includes('--shorter')) {
  const { more } = compare(found, JSON.parse(readFileSync(listed, 'utf8')))
  if (more.length) {
    console.error('The list may only get shorter:\n' + more.join('\n'))
    process.exit(1)
  }
  writeFileSync(listed, JSON.stringify(found, null, 2) + '\n')
  process.exit(0)
}

test('nothing new draws or chooses its detail by a rule of its own', () => {
  const { more } = compare(found, JSON.parse(readFileSync(listed, 'utf8')))
  assert.deepEqual(more, [], 'use the shared way, see docs/one-way-of-drawing.md')
})
test('the list has only what is still there', () => {
  const { gone } = compare(found, JSON.parse(readFileSync(listed, 'utf8')))
  assert.deepEqual(gone, [], 'well done: node tests/ownWays.test.mjs --shorter')
})
test('a new place is found, comments are not', () => {
  const before = count([['a.ts', '// new T.LOD()\nmesh.count = 3']])
  const after = count([['a.ts', 'mesh.count = 3\nconst l = new T.LOD()']])
  assert.deepEqual(compare(after, before).more, ['a.ts: levels of its own (LOD, Tiers, Crowd), 1 for 0'])
  assert.equal(compare(before, after).gone.length, 1)
})
test('what chooses no level is still there', () => {
  for (const [file, [name]] of Object.entries(noLevel))
    assert.ok([...files.find(([f]) => f === file)[1].matchAll(rules[name])].length, file)
})
