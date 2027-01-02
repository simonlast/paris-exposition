import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { joinParts } from '../../src/renderer/joined.ts'
import { cutShape } from '../../src/marquetry/shape.ts'
import { card } from './card.mjs'

test('whatever is not drawn the shared way is named, with the reason', async () => {
  const scene = new T.Scene()
  const add = (name, material, does) => {
    const mesh = new T.Mesh(new T.SphereGeometry(1, 40, 30), material)
    mesh.name = name
    does?.(mesh)
    scene.add(mesh)
  }
  add('plain', new T.MeshStandardMaterial())
  add('pane', new T.MeshStandardMaterial({ transparent: true }))
  add('cut out', new T.MeshStandardMaterial({ alphaTest: 0.5 }))
  add('busy', new T.MeshStandardMaterial(), (mesh) => (mesh.onBeforeRender = () => void mesh.name))
  scene.updateMatrixWorld()
  const joined = joinParts(card(), scene, true)
  const told = () => [...joined.apart()].map(({ mesh, why }) => [mesh.name, why])
  const alone = [
    ['pane', 'see-through'],
    ['cut out', 'cut out by a picture'],
    ['busy', 'does something of its own when drawn'],
  ]
  // Until shapes are cut into levels, those that are joined count too.
  assert.deepEqual(told().slice(0, 3), alone)
  assert.equal(told()[3][1], 'without levels')
  await joined.refine(cutShape)
  assert.deepEqual(told(), alone)
})
