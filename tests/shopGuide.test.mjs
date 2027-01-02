import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { shopFaces, shopInView } from '../src/places/bridge/shops/shopGuide.ts'
import { register } from '../src/places/bridge/shops/shopRegister.ts'
import { shopViews } from '../tools/shopViews.mjs'

test('Plan V register agrees with the atlas, including the split concessions', () => {
  const rows = readFileSync(new URL('../research/atlas/plan-v.md', import.meta.url), 'utf8')
    .split('\n')
    .filter((line) => /^\| \d+ \|/.test(line))
  assert.equal(rows.length, 40)
  assert.deepEqual(
    register,
    rows.map((line) => {
      const [, n, id, , name, other] = line.split('|').map((x) => x.trim())
      return [
        id,
        Number(n),
        name.split(', shared')[0].replace(/\[(.*?)\]\(.*?\)/, '$1'),
        ...(other === '—' ? [] : [other]),
      ]
    }),
  )
  assert.equal(new Set(register.flatMap(([, , ...names]) => names)).size, 50)
})
test('Every street, river and return camera sees its intended opening. No label above or beyond the row.', () => {
  const views = shopViews()
  assert.equal(Object.keys(views).length, 72)
  assert.equal(shopFaces.length, 72)
  for (const [id, hash] of Object.entries(views)) {
    const [, x, z, y, yaw, pitch] = hash.split(',').map(Number)
    const v = { x, y, z, yaw, pitch }
    assert.equal(shopInView(v)?.id, id, id)
    assert.equal(shopInView({ ...v, pitch: 80 }), undefined)
    assert.equal(shopInView({ ...v, y: 18 }), undefined)
  }
  assert.equal(shopInView({ x: 0, z: 0, y: 1.62, yaw: 90, pitch: 0 }), undefined)
})

import {
  displays,
  localViews,
  museumViews,
  secondViews,
  discrepancies,
} from '../src/places/bridge/shops/shopDisplays.ts'
import { future } from '../src/places/bridge/shops/future.ts'
test('All furnished displays have individual descriptions and every museum link resolves to a source', () => {
  assert.deepEqual(Object.keys(displays).sort(), shopFaces.map((f) => f.id).sort())
  // Closed shops may read alike. Everything with goods in it has its own words.
  const furnished = Object.values(displays).filter((text) => !text.startsWith('Closed curtains'))
  assert.equal(new Set(furnished).size, furnished.length)
  assert.ok(furnished.length >= 36)
  for (const [id, source] of [...Object.entries(museumViews), ...Object.entries(secondViews)]) {
    assert.ok(displays[id])
    assert.ok(future.find((s) => s.id === source)?.source.startsWith('https://'))
  }
  for (const id of [...Object.keys(discrepancies), ...Object.keys(localViews)]) assert.ok(displays[id])
})
