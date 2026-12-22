import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { flush } from '../src/kit.ts'
import { lens } from '../tools/lens.mjs'
import { groundHeight, walkable, walkStep } from '../src/model.ts'
import { comparisonViews as matches } from '../src/matches.ts'
import { boutiques } from '../src/galerie/gallery.ts'
import { chest, niche } from '../src/galerie/carving.ts'
import { floorAt, galerie as g, walk } from '../src/galerie/layout.ts'
import { bay, field, pieces, tie } from '../src/galerie/scrolls.ts'

const scene = new T.Scene()
boutiques(scene, { map: new T.Texture(), relief: new T.Texture() })
const frame = scene.getObjectByName('Galerie des boutiques')
flush(scene, new T.MeshStandardMaterial())
scene.updateMatrixWorld()

test('Galerie · twenty-one bays fill the 125 m that La Construction moderne gives', () => {
  assert.equal(g.bays, 21)
  assert.equal(bay, g.pitch)
  assert.ok(Math.abs(g.last - g.first + 2 * g.end - 125) < 2)
  const near = frame.children.filter(
    (o) => o.isLOD && o.levels[0].object.geometry.name === 'gallery fascia',
  )
  assert.equal(near.length, g.bays)
  assert.equal(
    frame.children.filter((o) => o.isLOD && o.levels[0].object.geometry.name === 'gallery crown').length,
    g.bays + 1,
  )
})

test('A47099 · piers, capitals and fascia land on the plate', () => {
  const m = matches.find((v) => v.id === 'A47099')
  const c = lens(m)
  const at = (pier, u, y, d) => {
    const z = g.first + pier * g.pitch + u
    const p = new T.Vector3(g.x - d, floorAt(z) + y, z).project(c)
    return [(1 + p.x) / 2, (1 - p.y) / 2]
  }
  // The middle red course on three piers, and the front corner of the near planter.
  const marks = [
    [16, 0.5, 3.89, -0.045, 874 / 1200, 303 / 891],
    [15, 0.5, 3.89, -0.045, 554 / 1200, 414 / 891],
    [14, 0.5, 3.89, -0.045, 397 / 1200, 470 / 891],
    [16, -0.31, 0.52, 0.62, 723 / 1200, 763 / 891],
  ]
  const errors = marks.map(([pier, u, y, d, X, Y]) => {
    const [x, v] = at(pier, u, y, d)
    return Math.hypot((x - X) * 2560, (v - Y) * 1900)
  })
  assert.ok(Math.max(...errors) < 40, errors.join(', '))
})

test('Galerie · the traced scrolls stay on the fascia and fringe its foot', () => {
  const all = pieces()
  assert.ok(all.length > 900)
  let hanging = 0
  for (const p of all) {
    const tip = p.kind === 'leaf' ? p.y + p.dy * p.length : p.y
    assert.ok(tip < field.high + 0.1 && tip > field.low - 0.35, p.kind + ' at ' + tip)
    if (tip < field.low) hanging++
    // Only the scrolls that cross the tie may cover it, and they stand in front.
    if (p.kind === 'leaf' && p.y > tie.low && p.y < tie.high) assert.ok(p.seat > tie.level - 0.01)
  }
  assert.ok(hanging > 10)
})

test('Galerie · carving is seated, finite and faces outward', () => {
  for (const o of frame.children) {
    if (!o.isLOD) continue
    assert.equal(o.levels.length, 2)
    const [a, b] = o.levels.map((l) => l.object.geometry)
    assert.ok(a.index.count > b.index.count)
    for (const geometry of [a, b]) {
      const { position, normal } = geometry.attributes
      assert.ok(position.array.every(Number.isFinite))
      assert.equal(position.count, normal.count)
      geometry.computeBoundingBox()
    }
    if (a.name === 'gallery crown') {
      // Nothing reaches past the planters or lower than the foot of the niche.
      assert.ok(a.boundingBox.max.z < 0.62 && a.boundingBox.min.y > niche.low - 0.05)
      assert.ok(a.boundingBox.max.x < g.half && a.boundingBox.min.x > -g.half)
    }
  }
  assert.ok(chest.low > niche.high)
})

test('Galerie · one near bay and its pier stay within their budget', () => {
  const cost = (name) =>
    frame.children
      .find((o) => o.isLOD && o.levels[0].object.geometry.name === name)
      .levels.map((l) => l.object.geometry.index.count / 3)
  const [fascia, drawn] = cost('gallery fascia'),
    [crown, plain] = cost('gallery crown')
  console.log('Fascia, drawn, crown, plain triangles', fascia, drawn, crown, plain)
  assert.ok(fascia < 14000 && drawn <= 4)
  // Every leaf is cut in flat facets, front and back. Five piers at most stand
  // near enough to be drawn this way at once.
  assert.ok(crown < 88000 && plain < 11600)
})

test('Galerie · the aisle runs from Pomone to La Maîtrise, and every opening leads into it', () => {
  const aisle = 59.45
  const p = { x: aisle, z: 129 }
  let h = groundHeight(p.x, p.z)
  for (let i = 0; i < (g.last - 1.5 - 129) / 0.06; i++) {
    walkStep(p, 0, 0.06)
    const y = groundHeight(p.x, p.z)
    assert.ok(Math.abs(y - h) < 0.02, 'step at ' + p.z)
    h = y
  }
  assert.ok(
    Math.abs(p.z - (g.last - 1.5)) < 0.1 && Math.abs(p.x - aisle) < 1e-6,
    'stopped at ' + [p.x, p.z],
  )
  for (let i = 4; i < g.bays; i++) {
    // The board and the striped post of A45572S stand in two openings. Pass beside them.
    const z = g.first + (i + ([18, 20].includes(i) ? 0.68 : 0.5)) * g.pitch
    for (let x = i === 4 ? 57 : 55; x < g.wall - 0.35; x += 0.05)
      assert.ok(walkable(x, z), 'blocked at ' + [x, z])
    assert.ok(!walkable(g.wall, z), 'through a shop front')
  }
  for (let i = 0; i <= g.bays; i++) {
    const z = g.first + i * g.pitch
    for (const dz of [-0.8, 0, 0.8]) assert.ok(!walkable(g.x + 0.5, z + dz), 'through a pier')
    assert.ok(!walkable(g.wall - 0.1, z), 'through a glass case')
    if (z > 129) assert.ok(!walkable(g.x - 0.3, z), 'through a planter')
  }
  // The raised walk outside is level with it and closed along its open edge.
  for (let z = 143; z < 195; z += 0.5) {
    assert.ok(walkable(54.5, z) && Math.abs(groundHeight(54.5, z) - floorAt(z)) < 0.01)
    if (z < 161 || z > 183) assert.ok(!walkable(walk.west, z), 'off the edge at ' + z)
  }
  // East of the building the river road stays clear.
  for (let z = 112; z < 236; z += 0.5) assert.ok(walkable(69.2, z), 'east at ' + z)
})
