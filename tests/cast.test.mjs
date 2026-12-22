import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { castShadows, sunOnly } from '../src/renderer/cast.ts'
import { waitingPictures } from '../src/renderer/prepare.ts'

test('Shadows are asked for by a camera that sees only the layer of the sun', () => {
  const scene = new T.Scene()
  const fine = new T.Mesh(),
    plain = new T.Mesh()
  const lod = new T.LOD().addLevel(fine, 0).addLevel(plain, 10)
  scene.add(lod)
  const eye = new T.PerspectiveCamera()
  eye.position.z = 20
  eye.updateMatrixWorld()
  const before = {}
  let target = before,
    mask = 0
  castShadows(
    {
      getRenderTarget: () => target,
      setRenderTarget: (t) => (target = t),
      render(_scene, camera) {
        assert.notEqual(target, before)
        mask = camera.layers.mask
      },
    },
    scene,
    eye,
  )
  assert.equal(mask, 1 << sunOnly)
  assert.equal(target, before)
  assert.ok(plain.visible && !fine.visible, 'parts that change with distance follow the eye')
})

test('Pictures wait until the card has their latest version', () => {
  const picture = (needsUpdate) => Object.assign(new T.Texture({ width: 1, height: 1 }), { needsUpdate })
  const [map, late, sent, empty] = [picture(true), picture(true), picture(true), new T.Texture()]
  const material = new T.MeshStandardMaterial({ map, normalMap: empty })
  // As the finishes of joined shapes are made.
  const joined = Object.create(material)
  const known = new Map([
    [joined, { uniforms: { late: { value: [late] }, sent: { value: sent } } }],
    [sent, { __version: sent.version }],
  ])
  const scene = new T.Scene().add(new T.Mesh(undefined, joined))
  const waiting = waitingPictures({ properties: { get: (o) => known.get(o) ?? {} } }, scene)
  assert.deepEqual([...waiting], [map, late])
})
