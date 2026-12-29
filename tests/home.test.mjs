import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { addressOf } from '../src/loading/files.ts'
import { apart, away, builtAway, layAway } from '../tools/home.mjs'

const kept = join(import.meta.dirname, '../node_modules/.cache/home-test')
const file = join(kept, 'some.bin')
const before = process.env.SHAPES
after(() => {
  rmSync(kept, { recursive: true, force: true })
  rmSync(apart, { recursive: true, force: true })
  if (before === undefined) delete process.env.SHAPES
  else process.env.SHAPES = before
})

test('large files stand at their home where there is one, and in the site otherwise', () => {
  mkdirSync(kept, { recursive: true })
  writeFileSync(file, 'shape')
  const plugin = away()
  delete process.env.SHAPES
  assert.equal(plugin.load(file + '?url&no-inline'), undefined)
  assert.ok(!plugin.transformIndexHtml())
  process.env.SHAPES = 'https://home.example/'
  plugin.buildStart()
  const [, name] = /^export default "https:\/\/home\.example\/([0-9a-f]{20}\.bin)"$/.exec(
    plugin.load(file + '?url&no-inline'),
  )
  assert.equal(readFileSync(join(apart, name), 'utf8'), 'shape')
  // One that only the next machine reads is sent as well.
  writeFileSync(file + '.whole', 'whole')
  assert.equal(readFileSync(join(apart, layAway(file + '.whole')), 'utf8'), 'whole')
  // What the page's own source holds stays with it.
  assert.equal(plugin.load(join(import.meta.dirname, '../src/some.bin') + '?url'), undefined)
  assert.equal(plugin.load(file), undefined)
  plugin.buildStart()
  assert.ok(!existsSync(join(apart, name)))
})

test('pictures of the page stand there too, and scripts stay', () => {
  process.env.SHAPES = 'https://home.example/'
  const out = join(kept, 'out')
  mkdirSync(join(out, 'assets'), { recursive: true })
  for (const name of ['index.html', 'assets/oak-12345678.webp']) writeFileSync(join(out, name), name)
  const marks = { 'city/houses.bin': 'aaaa', 'bridge/bark.ktx2': 'bbbb', 'data/sources.json': 'cccc' }
  const plugin = away(() => marks)
  plugin.configResolved({ root: kept, build: { outDir: 'out' } })
  plugin.buildStart()
  const from = { type: 'asset', hostType: 'js' }
  const built = builtAway('assets/oak-12345678.webp', from)
  assert.equal(built, 'https://home.example/assets/oak-12345678.webp')
  assert.equal(builtAway('assets/some.worker-12345678.js', from), undefined)
  assert.equal(builtAway('assets/oak-12345678.webp', { type: 'asset', hostType: 'html' }), undefined)
  plugin.closeBundle()
  // What the page asks for is what was laid out.
  const at = (path) => addressOf(path, marks, 'https://home.example')
  const all = [at('./city/houses.bin'), at('./bridge/bark.ktx2'), built]
  for (const one of all)
    assert.ok(existsSync(join(apart, one.slice('https://home.example/'.length))), one)
  assert.equal(readFileSync(join(out, 'away.txt'), 'utf8'), all.sort().join('\n') + '\n')
  assert.equal(at('./data/sources.json'), './data/sources.json?cccc')
  // Without a home all is as it was.
  assert.equal(addressOf('./city/houses.bin', marks, ''), './city/houses.bin?aaaa')
})
