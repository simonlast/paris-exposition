import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { keepLooks } from '../src/renderer/looks.ts'

test('Plants and shingles keep what makes them look like themselves', () => {
  const scene = new T.Scene()
  const add = (name, radius, everywhere) => {
    const material = new T.MeshStandardMaterial({ name })
    const mesh = new T.Mesh(new T.SphereGeometry(radius), material)
    if (everywhere) mesh.geometry.userData.everywhere = everywhere
    scene.add(mesh)
    return () => mesh.geometry.userData.everywhere
  }
  const palm = add('Garden', 2.5),
    pansy = add('Garden', 0.1),
    roof = add('cours-tile', 8),
    wall = add('cours-stone', 8),
    told = add('Garden', 2, { later: 0.5 })
  keepLooks(scene)
  assert.ok(Math.abs(palm().later - 0.2) < 1e-3)
  assert.equal(pansy().later, 0.03)
  assert.equal(roof().later, 0.1)
  assert.equal(wall(), undefined)
  assert.equal(told().later, 0.5, 'who says so already is left alone')
})
