import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { apart, away } from '../tools/home.mjs'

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
  // What the page's own source holds stays with it.
  assert.equal(plugin.load(join(import.meta.dirname, '../src/some.bin') + '?url'), undefined)
  assert.equal(plugin.load(file), undefined)
  plugin.buildStart()
  assert.ok(!existsSync(join(apart, name)))
})
