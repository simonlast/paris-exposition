import { test } from 'node:test'
import plan from '../src/places.json' with { type: 'json' }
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
  // The guide count informs the plan, not the lengths revised from photographs.
  const shops = plan.filter((p) => p.kind === 'shops')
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
  assert.ok(photos.length >= 88)
  const scans = photos.filter((p) => p.scan)
  assert.deepEqual(
    readdirSync('public/photos/full')
      .filter((f) => f.endsWith('.jpg'))
      .sort(),
    scans.map((p) => p.id + '.jpg').sort(),
  )
  for (const p of scans) {
    const bytes = readFileSync('public/photos/full/' + p.id + '.jpg')
    assert.equal(bytes.readUInt16BE(0), 0xffd8)
    let i = 2
    // Read the frame header, skipping the EXIF thumbnail and other metadata.
    while (![0xffc0, 0xffc1, 0xffc2].includes(bytes.readUInt16BE(i))) i += 2 + bytes.readUInt16BE(i + 2)
    assert.deepEqual([bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)], p.scan)
    assert.ok(Math.max(...p.scan) >= 2048)
    if (p.license === 'Public domain') assert.ok(p.museum.startsWith('https://gallica.bnf.fr/ark:/'))
  }
  for (const p of photos) {
    assert.ok(['CC0 1.0', 'CC BY-SA 4.0', 'Public domain'].includes(p.license))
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

test('Bridge passages connect the shopping street to both river terraces', () => {
  for (const side of [-1, 1]) {
    for (const z of [-49.875, 0, 46.4, 47.25, 49.875, 52.5, 53.35]) {
      for (let x = 0; x <= 18; x += 0.25)
        assert.ok(walkable(side * x, z), `blocked at ${side * x}, ${z}`)
    }
    for (const z of [-61.5, -52.5, -47.25, -6.75, 6.75, 45.575, 54.175, 61.5]) {
      assert.ok(!walkable(side * 7.95, z))
      assert.ok(!walkable(side * 14.65, z))
    }
    // Pier trim extends beyond the end-wall collision buffer.
    for (const z of [31.9125, 42.575, 57.8375]) {
      assert.ok(!walkable(side * 7.5, z + 1))
      assert.ok(!walkable(side * 15, z - 1))
      assert.ok(walkable(side * 15, z + 1.2))
    }
    for (let z = -69; z <= 69; z += 0.25) {
      assert.ok(walkable(side * 7, z))
      assert.ok(walkable(side * 16, z))
    }
  }
})
