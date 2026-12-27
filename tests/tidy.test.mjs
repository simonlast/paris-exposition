import assert from 'node:assert/strict'
import test from 'node:test'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { assets } from '../tools/assets.mjs'
import { files as tests, slow } from '../tools/test.mjs'

// Keeps the code in the order of src/CLAUDE.md. tests/tidy.json holds what was out of
// order when these rules came. Its lists may only shrink: mend something, then run
//   node tests/tidy.test.mjs --shrink
// --today writes them all anew. Only the large move of files may do that.
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {
  encoding: 'utf8',
  maxBuffer: 1 << 26,
})
  .split('\n')
  .filter((f) => f && existsSync(f))
const source = files.filter((f) => /^src\/.*\.ts$/.test(f) && !f.endsWith('.d.ts'))
const known = JSON.parse(readFileSync('tests/tidy.json', 'utf8'))

/** What a file takes from others of ours. Types cost nothing, so they are left out. */
const has = new Set(files)
function taken(file) {
  const text = readFileSync(file, 'utf8')
  const paths = [
    ...text.matchAll(/^\s*(?:import|export)\s+(?!type\b)[^'"]*?\bfrom\s*['"](\.[^'"]+)/gm),
    ...text.matchAll(/^\s*import\s*['"](\.[^'"]+)/gm),
    ...text.matchAll(/(?<!typeof )\bimport\(\s*['"](\.[^'"]+)/g),
  ]
  return paths
    .map(([, path]) => join(dirname(file), path.replace(/\?.*/, '')))
    .map((path) => [path, path + '.ts', path + '/index.ts'].find((f) => has.has(f)))
    .filter(Boolean)
}
const uses = new Map(source.map((file) => [file, taken(file)]))

/** Files that import each other in a ring, directly or by way of others. */
function rings() {
  const seen = new Map()
  const low = new Map()
  const open = []
  const out = []
  const visit = (a) => {
    seen.set(a, seen.size)
    low.set(a, seen.get(a))
    open.push(a)
    for (const b of uses.get(a) ?? []) {
      if (!uses.has(b)) continue
      if (!seen.has(b)) visit(b)
      if (open.includes(b)) low.set(a, Math.min(low.get(a), low.get(b)))
    }
    if (low.get(a) !== seen.get(a)) return
    const ring = open.splice(open.indexOf(a))
    if (ring.length > 1) out.push(...ring)
  }
  for (const file of source) if (!seen.has(file)) visit(file)
  return out.sort()
}

// From the lowest up. A folder that is not named here fails the test.
const layers = [
  ['marquetry'],
  ['world'],
  ['renderer', 'light', 'loading', 'geometry', 'baked'],
  ['kit', 'plants', 'ground'],
  ['places'],
  ['archive'],
  ['app'],
]
const layer = (file) => layers.findIndex((folders) => folders.includes(file.split('/')[1]))

const rules = {
  loose: {
    says: 'lie loose in src. Put them into the folder of their place or subject',
    finds: () => source.filter((f) => dirname(f) === 'src'),
  },
  outside: {
    says: 'import from tools or tests, which the site must not need',
    finds: () => source.filter((f) => uses.get(f).some((to) => /^(tools|tests)\//.test(to))),
  },
  order: {
    says: 'import from a folder above their own (src/CLAUDE.md, Order). Move what they need down',
    finds: () =>
      source.flatMap((f) =>
        uses
          .get(f)
          .filter((to) => layer(to) > layer(f))
          .map((to) => `${f} > ${to}`),
      ),
  },
  rings: {
    says: 'import each other in a ring. Move what both need into a file below them',
    finds: rings,
  },
}

const today = process.argv.includes('--today')
if (today || process.argv.includes('--shrink')) {
  for (const [name, { finds }] of Object.entries(rules)) {
    const now = finds()
    known[name] = today ? now : known[name].filter((f) => now.includes(f))
  }
  writeFileSync('tests/tidy.json', JSON.stringify(known, null, 1) + '\n')
}

for (const [name, { says, finds }] of Object.entries(rules))
  test(`no more files ${says.split('.')[0]}`, () => {
    const now = finds()
    const more = now.filter((f) => !known[name].includes(f))
    assert.deepEqual(more, [], `These ${says}`)
    const mended = known[name].filter((f) => !now.includes(f))
    assert.deepEqual(mended, [], 'Mended. Take them off the list: node tests/tidy.test.mjs --shrink')
  })

test('every folder of src has its layer', () => {
  assert.deepEqual([...new Set(source.filter((f) => layer(f) < 0).map(dirname))], [])
})

test('nothing lies loose in the root', () => {
  const kept =
    /^(\.gitattributes|\.gitignore|\.prettierrc|CLAUDE\.md|README\.md|index\.html|package(-lock)?\.json|tsconfig\.json|vite\.config\.mjs)$/
  assert.deepEqual(
    files.filter((f) => !f.includes('/') && !kept.test(f)),
    [],
  )
})

test('no trial output is committed', () => {
  const trial = /^(dist|\.test)\/|\.(log|trace|webm|mp4|zip)$/
  assert.deepEqual(
    files.filter((f) => trial.test(f)),
    [],
  )
  const pictures = files.filter((f) => /^(tools|tests)\/.*\.(png|jpe?g)$/.test(f))
  assert.deepEqual(
    pictures.filter((f) => !known.pictures.includes(f)),
    [],
    'Pictures go to .test',
  )
})

test('every unit test is found', () => {
  assert.deepEqual(tests, files.filter((f) => f.endsWith('.test.mjs')).sort())
  for (const name of slow)
    assert.ok(
      tests.some((f) => basename(f) === name + '.test.mjs'),
      name,
    )
})

test('every maker of a committed file is in tools/assets.mjs', () => {
  const listed = assets.flatMap(({ make, check }) => [make, check]).map((c) => c?.split(' ')[0])
  for (const tool of listed) if (tool) assert.ok(has.has(tool), tool)
  // These take --check for a purpose of their own, or on behalf of a maker in the list.
  const others = known.checks
  const makers = files.filter(
    (f) => /^tools\/.*\.mjs$/.test(f) && readFileSync(f, 'utf8').includes("'--check'"),
  )
  assert.deepEqual(
    makers.filter((f) => !listed.includes(f) && !others.includes(f)),
    [],
  )
})
