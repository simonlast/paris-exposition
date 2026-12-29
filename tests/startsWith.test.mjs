import assert from 'node:assert/strict'
import { join } from 'node:path'
import { test } from 'node:test'
import { withEarly } from '../src/loading/early.ts'
import { opening, treeFile } from '../tools/packedFiles.mjs'
import { sceneIn, startOf, startsWith, viewsIn } from '../tools/startsWith.mjs'

const chunk = (name, more) => ({
  [name]: { type: 'chunk', fileName: name, imports: [], dynamicImports: [], ...more },
})
const bundle = {
  ...chunk('assets/index-12345678.js', {
    isEntry: true,
    dynamicImports: ['assets/main-12345678.js', 'assets/study-12345678.js'],
  }),
  ...chunk('assets/main-12345678.js', {
    imports: ['assets/index-12345678.js', 'assets/three-12345678.js'],
    dynamicImports: ['assets/world-12345678.js'],
    viteMetadata: { importedCss: new Set(['assets/main-12345678.css']) },
  }),
  ...chunk('assets/three-12345678.js'),
  ...chunk('assets/world-12345678.js', { imports: ['assets/main-12345678.js'] }),
  ...chunk('assets/study-12345678.js', { facadeModuleId: '/a/src/archive/scoring/study.ts' }),
}
for (const name of [
  'dm-sans-latin-wght-normal-12345678.woff2',
  'dm-sans-latin-ext-wght-normal-12345678.woff2',
  'cormorant-garamond-latin-wght-normal-12345678.woff2',
  ...[
    'outlook',
    'build',
    'cast',
    'make',
    'cloth',
    'paris',
    'trees',
    'crowns',
    'crowding',
    'depth',
    'library',
    'steps',
  ].map((worker) => worker + '.worker-1-_45678.js'),
  'beside.worker-12345678.js',
  'keptBlocks.worker-12345678.js',
  'fine.worker-12345678.js',
  'glslang-12345678.wasm',
  'naga_bg-12345678.wasm',
  'basis_transcoder-12345678.wasm',
  'basis_transcoder-12345678.js',
])
  bundle['assets/' + name] = { type: 'asset', fileName: 'assets/' + name }
const built = 'cloth laliqueCeiling delza-daylight architecture'.split(' ')
for (const name of built) bundle[name] = { type: 'asset', fileName: `assets/${name}-1_-45678.bin` }
// Every file of public/ with a mark.
const contents = () => new Proxy({}, { get: () => '0123456789' })

test('the page names all that an ordinary visit runs, and nothing else', () => {
  const { modules, first, next } = startOf(bundle)
  assert.deepEqual(
    modules,
    ['index', 'main', 'three', 'world'].map((name) => `assets/${name}-12345678.js`),
  )
  assert.deepEqual(first, [
    'assets/main-12345678.css',
    'assets/dm-sans-latin-wght-normal-12345678.woff2',
    'assets/cormorant-garamond-latin-wght-normal-12345678.woff2',
    'assets/outlook.worker-1-_45678.js',
  ])
  assert.equal(next.length, 17)
  assert.ok(!next.some((name) => /fine|study/.test(name)))
  const shaders = { type: 'asset', fileName: 'assets/shaders-82026d45ba06-12345678.json' }
  assert.ok(startOf({ ...bundle, shaders }).first.includes(shaders.fileName))
})

test('a helper with a new name stops the build', () => {
  const { 'assets/steps.worker-1-_45678.js': _, ...lacks } = bundle
  assert.throws(() => startOf(lacks), /steps\.worker/)
})

test('the page asks for its first script only once', () => {
  const html = '<script type="module" src="./assets/index-12345678.js"></script>'
  const { handler } = startsWith(contents).transformIndexHtml
  const tags = handler(html, { bundle })
  assert.deepEqual(
    tags.map((tag) => tag.attrs?.href),
    ['./assets/main-12345678.js', './assets/three-12345678.js', './assets/world-12345678.js', undefined],
  )
  // The development server has no bundle.
  assert.equal(handler(html, {}), undefined)
})

test('what nothing waits for before the bridge stands is asked for as less urgent', () => {
  const [soon, late] = ['finishes', 'pavilions'].map((name) => join(process.cwd(), name + '.bin'))
  for (const path of [soon, late]) opening.scene.add(path)
  opening.behind.add(late)
  const files = Object.fromEntries(
    ['finishes', 'pavilions'].map((name) => [
      name,
      { type: 'asset', fileName: `assets/${name}-12345678.bin` },
    ]),
  )
  try {
    const { handler } = startsWith(contents).transformIndexHtml
    const { children } = handler('', { bundle: { ...bundle, ...files } }).at(-1)
    const [, urgent, others] = /ask\(\[(.*)\], 'high'\), \.\.\.ask\((.*?)\)\]/.exec(children)
    assert.ok(urgent.includes('finishes') && !urgent.includes('pavilions'))
    assert.ok(others.includes('pavilions') && !others.includes('finishes'))
  } finally {
    for (const path of [soon, late]) opening.scene.delete(path)
    opening.behind.clear()
  }
})

test('the page asks for what the scene is built from where the scene will', async () => {
  const { handler } = startsWith(contents).transformIndexHtml
  const said = (bundle) => handler('', { bundle }).at(-1).children
  assert.match(said(bundle), /"\.\/assets\/cloth-1_-45678\.bin"/)
  assert.ok(said(bundle).includes(String.raw`/^(localhost|127\.0\.0\.1|\[::1\])$/`))
  assert.match(said(bundle), /"\.\/city\/houses\.bin\?0123456789"/)
  // Not before the entrance hangs in pictures, which would come a second later.
  assert.match(said(bundle), /hung = done.*\n.*const scene = opened\.then/)
  assert.throws(() => sceneIn(bundle, {}), /public\/city\/houses/)
  const { cloth: _, ...lacks } = bundle
  assert.throws(() => sceneIn(lacks, contents()), /cloth/)

  const file = treeFile()
  file.configResolved({ root: process.cwd(), command: 'build' })
  await file.load(file.resolveId('virtual:trees'))
  assert.throws(() => said(bundle), /trees-\w+\.bin is not in the build/)
  const fileName = `assets/${/(trees-\w+)\.bin$/.exec(opening.trees)[1]}-1_-45678.bin`
  assert.ok(said({ ...bundle, trees: { type: 'asset', fileName } }).includes(`["./${fileName}"]`))
  process.env.SHAPES = 'https://shapes.example.org/'
  const away = said(bundle)
  assert.match(away, /\["https:\/\/shapes\.example\.org\/\w{20}\.bin"\]/)
  assert.match(away, /"https:\/\/shapes\.example\.org\/assets\/cloth-1_-45678\.bin"/)
  assert.match(away, /"https:\/\/shapes\.example\.org\/public\/city\/houses-0123456789\.bin"/)
  delete process.env.SHAPES
  opening.trees = undefined
})

test('the page asks for the trees once half of what the scene is built from is here', async () => {
  opening.trees = undefined
  const file = treeFile()
  file.configResolved({ root: process.cwd(), command: 'build' })
  await file.load(file.resolveId('virtual:trees'))
  const fileName = `assets/${/(trees-\w+)\.bin$/.exec(opening.trees)[1]}-1_-45678.bin`
  const { handler } = startsWith(contents).transformIndexHtml
  const head = handler('', { bundle: { ...bundle, trees: { type: 'asset', fileName } } }).at(-1)
  opening.trees = undefined

  const asked = new Map()
  const urgent = new Set()
  const fetch = (url, { priority } = {}) => {
    if (priority === 'high') urgent.add(url)
    return new Promise((done) => asked.set(url, done))
  }
  const page = { hash: '', hostname: 'localhost', href: 'http://localhost/' }
  page.toString = () => page.href
  const document = { querySelectorAll: () => [] }
  const settle = () => new Promise((done) => setTimeout(done))
  new Function('fetch', 'location', 'document', 'live', 'hung', 'early', head.children)(
    fetch,
    page,
    document,
  )
  await settle()
  const before = new Set(asked.keys())
  // Whatever hangs the entrance in pictures would say so. Here the page waits its 1.5 s.
  await new Promise((done) => setTimeout(done, 1600))
  const scene = [...asked.keys()].filter((url) => !before.has(url))
  assert.ok(scene.length > 8)
  // Building doesn't begin without them, but for these.
  assert.deepEqual(
    scene.filter((url) => !urgent.has(url)).map((url) => url.replace(/[-?].*/, '')),
    [
      './assets/cloth',
      './city/houses.bin',
      './bridge/facade.webp',
      './bridge/facade',
      './south/stone',
      './south/plaster',
    ],
  )
  const here = { ok: true, headers: new Headers(), arrayBuffer: async () => new ArrayBuffer(0) }
  const trees = `./${fileName}`
  for (const [i, url] of scene.entries()) {
    assert.equal(asked.has(trees), i >= scene.length / 2, `after ${i} of ${scene.length}`)
    asked.get(url)(here)
    await settle()
  }
})

test('the page asks for the pictures of the entrance before its scripts do', () => {
  const pictures = ['small', 'ahead', 'right', 'left', 'behind', 'ahead-far'].map((name) => ({
    type: 'asset',
    fileName: `assets/${name}-1_-45678.webp`,
  }))
  assert.deepEqual(
    viewsIn({ ...bundle, ...pictures }),
    ['small', 'ahead', 'right', 'left'].map((name) => `./assets/${name}-1_-45678.webp`),
  )
  // Not every site has them.
  assert.deepEqual(viewsIn(bundle), [])
})

test('what the page asked for early is read from memory, and once', async () => {
  const url = 'https://shapes.example.org/a.bin'
  globalThis.location = { href: 'https://example.org/' }
  globalThis.early = { [url]: Promise.resolve(new Blob(['trees'])) }
  const read = async (from) => (from.startsWith('blob:') ? (await fetch(from)).text() : 'asked anew')
  assert.equal(await withEarly(url, read), 'trees')
  assert.equal(await withEarly(url, read), 'asked anew')
  // One that did not come, or can't be read, is asked for in the usual way.
  globalThis.early = { [url]: Promise.resolve(undefined) }
  assert.equal(await withEarly(url, read), 'asked anew')
  globalThis.early = { [url]: Promise.resolve(new Blob(['trees'])) }
  const refuses = async (from) => (assert.ok(!from.startsWith('blob:')), 'asked anew')
  assert.equal(await withEarly(url, refuses), 'asked anew')
  delete globalThis.early
  delete globalThis.location
})
