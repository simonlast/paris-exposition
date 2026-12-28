import assert from 'node:assert/strict'
import { test } from 'node:test'
import { startOf, startsWith } from '../tools/startsWith.mjs'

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
  const { handler } = startsWith().transformIndexHtml
  const tags = handler(html, { bundle })
  assert.deepEqual(
    tags.map((tag) => tag.attrs?.href),
    ['./assets/main-12345678.js', './assets/three-12345678.js', './assets/world-12345678.js', undefined],
  )
  // The development server has no bundle.
  assert.equal(handler(html, {}), undefined)
})
