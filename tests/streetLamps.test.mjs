import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { lampRows } from '../src/places/gates/streetLamps.ts'

test('The panes of a row of lamps are copies of one mesh, and keep the glass they are given', () => {
  const scene = new T.Scene(),
    materials = { pane: new T.MeshStandardMaterial(), metal: new T.MeshStandardMaterial() },
    geometry = new T.BoxGeometry(),
    matrix = new T.Matrix4().makeScale(0.5, 1, 0.5)
  lampRows(scene, () => ['pane', 'metal'].map((finish) => ({ finish, geometry, matrix })), materials)
  const panes = scene.children.filter((o) => o.material === materials.pane)
  const stems = scene.children.filter((o) => o.material === materials.metal)
  assert.ok(panes.length > 0 && panes.every((o) => o.isInstancedMesh))
  // district.ts paints whatever repeated mesh isn't marked, and with it all glass of that finish.
  assert.ok(panes.every((o) => o.userData.customFinish))
  const at = new T.Matrix4()
  const places = panes.flatMap((o) =>
    Array.from(
      { length: o.count },
      (_, i) => (o.getMatrixAt(i, at), at.toArray().map(Math.fround).join()),
    ),
  )
  scene.updateMatrixWorld(true)
  const stood = stems.map((o) => o.matrixWorld.toArray().map(Math.fround).join())
  assert.deepEqual(places.sort(), stood.sort())
})
