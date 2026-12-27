import { test } from 'node:test'
import plan from '../src/world/places.json' with { type: 'json' }
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import {
  places,
  stops,
  inside,
  walkable,
  approach,
  deck,
  centralAt,
  dimSite,
  eastAxis,
  galleryAt,
  landingAt,
  redfernSite,
  sideCenterAt,
} from '../src/world/model.ts'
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
  // Scans that the site never opens are kept out of what it publishes.
  const aside = readdirSync('research/photographs/full').filter((f) => f.endsWith('.jpg'))
  assert.deepEqual(
    readdirSync('public/photos/full')
      .filter((f) => f.endsWith('.jpg'))
      .concat(aside)
      .sort(),
    scans.map((p) => p.id + '.jpg').sort(),
  )
  for (const p of scans) {
    const folder = aside.includes(p.id + '.jpg') ? 'research/photographs/full/' : 'public/photos/full/'
    const bytes = readFileSync(folder + p.id + '.jpg')
    assert.equal(bytes.readUInt16BE(0), 0xffd8)
    let i = 2
    // Read the frame header, skipping the EXIF thumbnail and other metadata.
    while (![0xffc0, 0xffc1, 0xffc2].includes(bytes.readUInt16BE(i))) i += 2 + bytes.readUInt16BE(i + 2)
    assert.deepEqual([bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)], p.scan)
    // 2000 px is the largest size the Albert-Kahn museum portal serves.
    assert.ok(Math.max(...p.scan) >= 2000)
    if (p.license === 'Public domain') {
      if (p.collection === 'Paris & ses Merveilles') {
        assert.equal(p.author, 'Éditions artistiques LIP · J. Cormault, Paris')
        assert.match(
          p.url,
          /^https:\/\/commons\.wikimedia\.org\/wiki\/File:Paris-FR-75-Expo_1925_.*Porte_d%27Honneur/,
        )
      } else assert.ok(p.museum.startsWith('https://gallica.bnf.fr/ark:/'))
    }
  }
  for (const p of photos) {
    assert.ok(
      ['CC0 1.0', 'CC BY 3.0', 'CC BY-SA 4.0', 'Etalab 2.0', 'Public domain'].includes(p.license),
    )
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
    const { axis, opening } = centralAt(side)
    const north = sideCenterAt(-1, side),
      south = sideCenterAt(1, side)
    const jambs = [north, south].flatMap((z) => [z - 4.2, z + 4.2])
    for (const z of [
      axis,
      ...[north, south].flatMap((z) => [z - 3.375, z - 2.625, z, z + 2.625, z + 3.375]),
    ]) {
      for (let x = 0; x <= 18; x += 0.25)
        assert.ok(walkable(side * x, z), `blocked at ${side * x}, ${z}`)
    }
    for (const z of [
      -galleryAt(-1, side).edges[3],
      ...jambs,
      axis - opening.half,
      axis + opening.half,
      landingAt(side).z,
    ]) {
      assert.ok(!walkable(side * 7.95, z))
      assert.ok(!walkable(side * 14.65, z))
    }
    // Pier trim extends beyond the end-wall collision buffer.
    const piers = [
      ...galleryAt(-1, side).piers.map((z) => -z),
      // The corner piers of plots 39 and 40 have their own collision outline.
      ...galleryAt(1, side).piers.slice(0, side < 0 ? 5 : 4),
    ]
    for (const z of piers) {
      assert.ok(!walkable(side * 7.5, z + 1), `pier ${side} ${z}`)
      assert.ok(!walkable(side * 15, z - 1), `pier ${side} ${z}`)
      // The first two river fronts of the northeast stand 57 cm forward.
      assert.ok(walkable(side * (side > 0 && z < 0 ? 15.2 : 15), z + 1.2), `quay beside ${side} ${z}`)
    }
    for (let z = -69; z <= 69; z += 0.25) {
      // The broad corner piers at plots 39 and 40 narrow both through lanes.
      const front = landingAt(side).z
      const flare = z >= front - 5 && z <= front + 0.6
      assert.ok(walkable(side * (flare ? 6.3 : 7), z), `avenue ${side} ${z}`)
      assert.ok(walkable(side * (flare ? 17.1 : 16), z), `quay ${side} ${z}`)
    }
  }
})

test('The eastern row mirrors about its own axis and keeps one interval between shafts', () => {
  const north = galleryAt(-1, 1),
    south = galleryAt(1, 1)
  for (let i = 0; i < 4; i++) {
    assert.ok(Math.abs((south.piers[i] - north.piers[i]) / 2 - eastAxis) < 1e-9)
    if (i)
      for (const { piers } of [north, south]) assert.ok(Math.abs(piers[i] - piers[i - 1] - 10.4) < 1e-9)
  }
  for (let i = 0; i < 3; i++)
    assert.ok(Math.abs((south.edges[i] - north.edges[i]) / 2 - eastAxis) < 0.01)
  // Native readings from Rol 750 on the river face.
  for (const [piers, seen] of [
    [north.piers, [11.69, 22.08, 32.46, 42.82]],
    [south.piers, [7.57, 18.05, 28.37, 38.74]],
  ])
    for (const [i, z] of seen.entries()) assert.ok(Math.abs(piers[i] - z) < 0.09)
  // The western row was measured independently and is only nearly regular.
  for (const sign of [-1, 1]) {
    const { piers } = galleryAt(sign, -1)
    for (let i = 1; i < 4; i++) assert.ok(Math.abs(piers[i] - piers[i - 1] - 10.2) < 0.2)
  }
  assert.equal(dimSite.half, redfernSite.half)
  assert.equal(dimSite.opening, redfernSite.opening)
})
