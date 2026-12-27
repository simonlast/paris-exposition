import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { keepFinest } from '../src/renderer/finest.ts'

const mesh = () => new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial())
const set = (...levels) => {
  const lod = new T.LOD()
  levels.forEach((o, i) => lod.addLevel(o, 20 * i))
  return lod
}

test('Drawn in pieces · only the finest version stays, and what vanishes stays longer', () => {
  const inside = new T.Group().add(mesh())
  const lamp = set(inside, mesh(), mesh())
  const cups = set(mesh(), new T.Object3D())
  const statue = set(mesh(), mesh())
  const full = mesh()
  full.userData.late = true
  statue.add(full)
  class Plants extends T.LOD {}
  const plants = new Plants().addLevel(mesh(), 0).addLevel(mesh(), 20)
  const scene = new T.Scene().add(lamp, cups, statue, plants)
  assert.equal(keepFinest(scene), 1)
  assert.deepEqual(lamp.children, [inside])
  assert.ok(inside.visible)
  assert.deepEqual(
    cups.levels.map((l) => l.distance),
    [0, 60],
  )
  assert.equal(statue.levels.length, 2)
  assert.equal(plants.levels.length, 2)
})
