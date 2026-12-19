import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { places, stops, inside, walkable, approach, deck } from '../src/model.ts'
const data = (name) => JSON.parse(readFileSync('public/data/' + name + '.json', 'utf8'))

test('Every location has a clear ground approach', () => {
  for (const p of places) {
    const a = approach(p)
    assert.ok(walkable(a.x, a.z), p.name)
    assert.ok(p.w > 0 && p.d > 0 && p.h > 0)
    for (const q of places)
      if (q !== p) assert.ok(!inside(q, p.x, p.z, 0), p.name + ' is inside ' + q.name)
  }
  for (const s of stops) assert.ok(walkable(s.x, s.z), s.name)
})
test('Both bridges can be crossed and the river cannot be walked on', () => {
  for (let z = -86; z <= 86; z += 0.25) {
    assert.ok(walkable(0, z), 'Alexandre III ' + z)
    if (Math.abs(z) < 50) assert.ok(walkable(-231, z + 23), 'Invalides ' + z)
    if (Math.abs(z) < 32) assert.ok(!walkable(57, z))
  }
  assert.equal(deck(0, 70), 0)
  assert.equal(deck(0, -70), 0)
  const shops = places.filter((p) => p.kind === 'shops')
  assert.equal(
    shops.reduce((n, p) => n + p.d / 4.5, 0),
    44,
  )
  assert.ok(!walkable(11, 30))
})
test('Local image files, rights metadata and scene references agree', () => {
  const images = data('images'),
    photos = images.filter((p) => p.license)
  const files = readdirSync('public/photos').filter((f) => f.endsWith('.jpg'))
  assert.equal(files.length, photos.length)
  assert.ok(photos.length >= 80)
  for (const p of photos) {
    assert.ok(['CC0 1.0', 'CC BY-SA 4.0'].includes(p.license))
    assert.ok(p.author && p.date && p.url)
    assert.equal(readFileSync('public/photos/' + p.id + '.jpg').readUInt16BE(0), 0xffd8)
  }
  for (const s of [...stops, ...places])
    if (s.photo)
      assert.ok(
        photos.some((p) => p.id === s.photo),
        s.name,
      )
  assert.equal(new Set(images.map((p) => p.id)).size, images.length)
  const plates = data('plates')
  assert.equal(new Set(plates.map((p) => p[0])).size, 13)
  for (const [, title, url] of plates) assert.ok(title && url.startsWith('https://cnum.cnam.fr/'))
})
