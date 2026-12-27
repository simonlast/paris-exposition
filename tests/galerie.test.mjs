import assert from 'node:assert/strict'
import test from 'node:test'
import { solidAt } from '../src/world/solidGround.ts'
import * as T from 'three'
import { flush } from '../src/kit/kit.ts'
import { lens } from '../tools/lens.mjs'
import { groundHeight, walkable, walkStep } from '../src/world/model.ts'
import { comparisonViews as matches } from '../src/archive/matches.ts'
import { boutiques } from '../src/places/galerie/gallery.ts'
import { readFileSync } from 'node:fs'
import { decodeCast } from '../src/kit/sculpture.ts'
import { sites } from '../src/kit/sculptureSites.ts'
import { chest, niche } from '../src/places/galerie/carving.ts'
import { floorAt, galerie as g, walk } from '../src/places/galerie/layout.ts'
import { bay, field, pieces, tie } from '../src/places/galerie/scrolls.ts'

const scene = new T.Scene()
boutiques(scene, { map: new T.Texture(), relief: new T.Texture() })
const frame = scene.getObjectByName('Galerie des boutiques')
flush(scene, new T.MeshStandardMaterial())
scene.updateMatrixWorld()
const crowns = frame.children.find((o) => o.geometry?.name === 'gallery crown')

test('Galerie · twenty-one bays fill the 125 m that La Construction moderne gives', () => {
  assert.equal(g.bays, 21)
  assert.equal(bay, g.pitch)
  assert.ok(Math.abs(g.last - g.first + 2 * g.end - 125) < 2)
  const near = frame.children.filter((o) => o.isLOD && o.levels[0].object.geometry.name === 'gallery fascia')
  assert.equal(near.length, g.bays)
  assert.equal(crowns.count, g.bays + 1)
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
    const shapes = o.levels.map((l) => l.object.geometry)
    assert.equal(shapes.length, 3)
    assert.ok(shapes[0].index.count > 2 * shapes[1].index.count && shapes[1].index.count > shapes[2].index.count)
    // Solid pieces until 3 cm of carving is less than half a pixel.
    assert.ok(o.levels[2].distance >= 70)
    for (const geometry of shapes) {
      const { position, normal } = geometry.attributes
      assert.ok(position.array.every(Number.isFinite))
      assert.equal(position.count, normal.count)
      geometry.computeBoundingBox()
    }
  }
  // The fruit stands on both faces of every pier. It keeps inside the planters,
  // above the foot of the niche, and hangs over the box without covering it.
  const casts = sites.filter((s) => s.cast === 'arcade-fruit')
  assert.equal(casts.length, 2 * (g.bays + 1))
  const file = readFileSync('public/sculpture/arcade-fruit.bin')
  const { near } = decodeCast(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength))
  near.computeBoundingBox()
  const { min, max } = near.boundingBox,
    unit = near.userData.unit
  for (const s of casts) {
    const foot = s.y - floorAt(s.z)
    assert.ok(max.z * unit < 0.62 && min.z * unit > -niche.depth && foot > niche.low - 0.05)
    assert.ok(max.x * unit < g.half && min.x * unit > -g.half)
    assert.ok(foot + max.y * unit > chest.high + 0.4)
  }
  assert.ok(chest.low > niche.high)
})

test('Galerie · one near bay and its pier stay within their budget', () => {
  const cost = (name) => frame.children.find((o) => o.isLOD && o.levels[0].object.geometry.name === name).levels.map((l) => l.object.geometry.index.count / 3)
  const [fascia, simpler, drawn] = cost('gallery fascia'),
    crown = crowns.geometry.index.count / 3
  console.log('Fascia, simpler, drawn, crown triangles', fascia, simpler, drawn, crown)
  assert.ok(fascia < 14000 && simpler < 6000 && drawn <= 4)
  // Bars, trellis and ceiling squares. The carving is a casting of its own.
  assert.ok(crown < 1200)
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
  assert.ok(Math.abs(p.z - (g.last - 1.5)) < 0.1 && Math.abs(p.x - aisle) < 1e-6, 'stopped at ' + [p.x, p.z])
  for (let i = 4; i < g.bays; i++) {
    // The board and the striped post of A45572S stand in two openings. Pass beside them.
    const z = g.first + (i + ([18, 20].includes(i) ? 0.68 : 0.5)) * g.pitch
    for (let x = i === 4 ? 57 : 55; x < g.wall - 0.35; x += 0.05) assert.ok(walkable(x, z), 'blocked at ' + [x, z])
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
  // Two walls of the station reach a step into it.
  for (let z = 112; z < 236; z += 0.5)
    assert.ok(walkable(69.2, z) || (solidAt(69.2, z) && walkable(68.4, z)), 'east at ' + z)
})
