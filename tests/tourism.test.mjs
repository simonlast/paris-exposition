import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { survey } from '../src/archive/surveys/generalSurvey.ts'
import { groundHeight, rad, walkable } from '../src/world/model.ts'
import { tourism, tourist } from '../src/places/outer/tourism.ts'
import { outer } from '../src/places/outer/plan.ts'

const { x, z } = outer.Tourisme

test('Tourisme · the tower meets its corners in plate CNAM-II-6', () => {
  const lens = survey.find((m) => m.id === 'CNAM-II-6')
  const c = new T.PerspectiveCamera(lens.fov, lens.aspect, 0.12, 2500)
  c.position.set(lens.x, lens.eye + groundHeight(lens.x, lens.z), lens.z)
  c.rotation.set(lens.pitch * rad, -lens.yaw * rad, (lens.roll ?? 0) * rad, 'YXZ')
  c.projectionMatrix.elements[9] = 2 * lens.shift
  c.updateMatrixWorld()
  const { blade, clock, eaves, porch } = tourist
  // Corners read on the plate, as shares of its width and height from the top left.
  for (const [name, at, u, v] of [
    ['clock, upper left', [-clock.half, clock.top, clock.plane], 0.477, 0.005],
    ['clock, upper right', [clock.half, clock.top, clock.plane], 0.574, -0.006],
    ['east tip', [blade.half, blade.east, 0], 0.629, 0.15],
    ['left end of the top platform', [porch.left - 0.2, eaves[2], porch.front], 0.413, 0.77],
  ]) {
    const p = new T.Vector3(x + at[0], at[1], z + at[2]).project(c)
    const [a, b] = [(p.x + 1) / 2, (1 - p.y) / 2]
    assert(Math.hypot(a - u, b - v) < 0.012, `${name} ${a.toFixed(3)} ${b.toFixed(3)}`)
  }
})

test('Tourisme · the model stops at the top of the clock and stands on the ground', () => {
  const f = tourism()
  const box = new T.Box3()
  for (const finish of f.parts.keys()) {
    const { geometry, matrix } = f.geometry(finish)
    box.union(geometry.boundingBox.clone().applyMatrix4(matrix))
  }
  assert(Math.abs(box.max.y - tourist.clock.top) < 0.05, `${box.max.y}`)
  assert(Math.abs(box.min.y) < 0.05, `${box.min.y}`)
})

test('Tourisme · open porch and booking hall, solid walls and counters', () => {
  for (const [px, pz] of [
    [-26, -152],
    [-12, -136],
    [-21, -191],
    [-33, -157.5],
    [x - 1, z + 1.2],
    [x + 1, z - 1.2],
    [-38, -160],
    // Past the tower, through the open pair of doors and down the hall between the counters.
    ...[-2.9, -3.55, -4, -6].map((d) => [x + 0.8, z + d]),
    ...[-6, -9, -15, -21, -24].map((d) => [x - 0.3, z + d]),
  ])
    assert(walkable(px, pz), `${px} ${pz}`)
  for (const [px, pz] of [
    [x - 1.8, z],
    [x, z + 2.1],
    [x - 2.3, z],
    [x + 3, z - 15],
    [x - 4, z - 15],
    [x, z - 25.2],
    [x - 1.5, z - 3.55],
  ])
    assert(!walkable(px, pz), `${px} ${pz}`)
})
