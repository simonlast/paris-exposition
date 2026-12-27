import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { shopOccluders, registerSolid } from '../src/renderer/occluders.ts'
import { renderStatic, staticBatches } from '../src/renderer/staticBatches.ts'
import { deck, eastAxis, eastCentral, groundHeight } from '../src/world/model.ts'
import { delzaFrame } from '../src/places/bridge/shops/drapery.ts'
import { workshop } from '../src/places/bridge/shops/boutiques.ts'

const origin = new T.Vector3(11.25, deck(0, eastAxis - eastCentral.half), delzaFrame.z)
function shop() {
  const wall = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial(), 1)
  // Capture the actual central shop lining rather than constructing a test wall.
  const stone = new T.MeshStandardMaterial()
  const put = (_, material, _color, x, y, z, w, h, d) => {
    if (material === stone && w === delzaFrame.width && d === 0.04)
      wall.setMatrixAt(
        0,
        new T.Matrix4().makeScale(w, h, d).setPosition(origin.x + x, origin.y + y, origin.z + z),
      )
  }
  workshop(put, { stone }).room(delzaFrame.width, 4.25, 0)
  wall.layers.set(1)
  const walls = shopOccluders()
  walls.register(wall)
  const camera = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  camera.layers.enable(1)
  camera.layers.enable(3)
  camera.position.set(11.25, groundHeight(11.25, 5.75) + 1.72, 5.75)
  camera.rotation.x = (14 * Math.PI) / 180
  const prepare = () => {
    camera.updateMatrixWorld()
    walls.prepare(
      camera,
      new T.Frustum().setFromProjectionMatrix(
        new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      ),
    )
  }
  prepare()
  return { wall, walls, camera, prepare }
}
const box = (x, y, z, s = 0.25) =>
  new T.Box3().setFromCenterAndSize(new T.Vector3(x, y, z), new T.Vector3(s, s, s))

test('A hidden box must be entirely behind DELZA, including every off-axis corner', () => {
  const { wall, walls, camera, prepare } = shop()
  assert.ok(walls.hidden(box(11.25, 3, -27)))
  assert.ok(!walls.hidden(box(11.25, 3, -8)))
  assert.ok(!walls.hidden(box(11.25, 3, -27, 9)))
  const matrix = new T.Matrix4()
  wall.getMatrixAt(0, matrix)
  const actual = new T.Mesh(wall.geometry, wall.material)
  actual.applyMatrix4(matrix)
  actual.updateMatrixWorld()
  const ray = new T.Raycaster()
  let checked = 0
  for (const x of [7, 10, 11.25, 15]) {
    camera.position.x = x
    prepare()
    for (let z = -10; z > -60; z -= 4)
      for (let u = -9; u < 32; u += 1.3)
        for (let h = -1; h <= 11; h += 2) {
          const b = box(u, h, z, 0.79)
          if (!walls.hidden(b)) continue
          checked++
          for (let i = 0; i < 8; i++) {
            const p = new T.Vector3(
              (i & 1 ? b.max : b.min).x,
              (i & 2 ? b.max : b.min).y,
              (i & 4 ? b.max : b.min).z,
            )
            ray.set(camera.position, p.clone().sub(camera.position).normalize())
            const hit = ray.intersectObject(actual)[0]
            assert.ok(hit && hit.distance < camera.position.distanceTo(p))
          }
        }
  }
  assert.ok(checked > 100)
})

test('No wall rejection for a clipped, hidden or unrendered lining, or a mirror camera', () => {
  const { wall, walls, camera, prepare } = shop()
  const target = box(11.25, 3, -27)
  camera.layers.disable(3)
  prepare()
  assert.equal(walls.hidden(target), false)
  camera.layers.enable(3)
  for (const enabled of [false, true]) {
    wall.visible = enabled
    wall.material.visible = !enabled
    prepare()
    assert.equal(walls.hidden(target), false)
  }
  wall.material.visible = true
  camera.near = 15
  camera.updateProjectionMatrix()
  prepare()
  assert.equal(walls.hidden(target), false)
})

test('Only the invisible suffix is trimmed and later cameras see the original instance order', () => {
  const { walls, camera } = shop()
  const mesh = new T.InstancedMesh(new T.SphereGeometry(0.1, 32, 32), new T.MeshStandardMaterial(), 3)
  for (const [i, z] of [-26, -6, -27].entries())
    mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(11.25, 3, z))
  const data = mesh.instanceMatrix.array.slice()
  staticBatches(walls)(mesh)
  mesh.onBeforeRender(null, null, camera)
  assert.equal(mesh.count, 2)
  mesh.onAfterRender()
  assert.equal(mesh.count, 3)
  const mirror = camera.clone()
  mirror.layers.disable(3)
  mesh.onBeforeRender(null, null, mirror)
  assert.equal(mesh.count, 3)
  assert.deepEqual(mesh.instanceMatrix.array, data)
})

for (const scale of [1, 0.82])
  test(
    'The long core at scale ' + scale + ' occludes from both sides, without hiding the roof or avenue',
    () => {
      const wall = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial(), 1)
      wall.setMatrixAt(
        0,
        new T.Matrix4()
          .makeScale(1.86, 6.052 * scale, 40.5 - 4.52)
          .setPosition(11.25, deck(0, -27) + 2.734 * scale, -27),
      )
      wall.layers.set(1)
      const camera = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
      camera.layers.enable(1)
      camera.layers.enable(3)
      for (const transparent of [true, false]) {
        wall.material.transparent = transparent
        const walls = shopOccluders()
        walls.register(wall)
        for (const x of [18, 0, -100, 100]) {
          const reverse = x > 11.25
          camera.position.set(x, 3, -24.125)
          camera.rotation.y = ((reverse ? 1 : -1) * Math.PI) / 2
          camera.updateMatrixWorld()
          walls.prepare(
            camera,
            new T.Frustum().setFromProjectionMatrix(
              new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
            ),
          )
          const target = reverse ? 8 : 15
          assert.equal(walls.hidden(box(target, 3, -24)), !transparent)
          assert.ok(!walls.hidden(box(reverse ? 15 : 8, 3, -24)))
          assert.ok(!walls.hidden(box(target, 18, -24)))
          assert.ok(!walls.hidden(box(target, 3, 32)))
        }
      }
    },
  )

test('The shop can hide a fixed city batch only in the eye that sees the opaque lining', () => {
  const { wall, walls, camera } = shop()
  const scene = new T.Scene()
  scene.add(wall)
  staticBatches(walls, scene)(wall)
  const mesh = new T.InstancedMesh(new T.BoxGeometry(0.25, 0.25, 0.25), wall.material, 1)
  mesh.setMatrixAt(0, new T.Matrix4().makeTranslation(11.25, 3, -27))
  staticBatches()(mesh)
  scene.add(mesh)
  const check = (visible, shadow = false) => {
    renderStatic(
      {
        shadowMap: { needsUpdate: shadow, autoUpdate: false },
        getRenderTarget: () => null,
        setRenderTarget() {},
        render() {
          assert.equal(mesh.visible, visible)
        },
      },
      scene,
      camera,
    )
    assert.ok(mesh.visible)
  }
  check(false)
  check(true, true)
  wall.visible = false
  check(true)
  wall.visible = true
  camera.layers.disable(3)
  check(true)
  camera.layers.enable(3)
  check(false)
})

test('A solid band keeps clipped, grazing and unbacked casts visible', () => {
  const shape = new T.Shape()
  shape.moveTo(-4, -1)
  shape.lineTo(4, -1)
  shape.lineTo(4, 1)
  shape.lineTo(-4, 1)
  shape.closePath()
  const g = new T.ExtrudeGeometry(shape, { depth: 0.7, bevelEnabled: false })
  g.computeBoundingBox()
  registerSolid(g, g.boundingBox.clone())
  const wall = new T.InstancedMesh(g, new T.MeshStandardMaterial(), 1)
  wall.setMatrixAt(0, new T.Matrix4().makeRotationY(Math.PI / 2))
  wall.layers.set(2)
  const walls = shopOccluders()
  walls.register(wall)
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.layers.enable(2)
  eye.layers.enable(3)
  eye.position.set(-10, 0, 0)
  eye.lookAt(0, 0, 0)
  eye.updateMatrixWorld()
  function hides(target) {
    eye.updateProjectionMatrix()
    walls.prepare(
      eye,
      new T.Frustum().setFromProjectionMatrix(
        new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
      ),
    )
    return walls.hiddenCast(target)
  }
  const behind = box(10, 0, 0)
  assert.ok(hides(behind))
  assert.equal(walls.hidden(behind), false, 'Keep unrelated batches unchanged')
  assert.equal(hides(box(10, 1.98, 0)), false)
  assert.equal(hides(box(10, 0, 7.98)), false)
  assert.equal(hides(box(-1, 0, 0)), false)
  eye.near = 10.1
  assert.equal(hides(behind), false)
  eye.near = 0.12
  wall.count = 0
  assert.equal(hides(behind), false)
  wall.count = 1
  wall.material.transparent = true
  assert.equal(hides(behind), false)
  wall.material.transparent = false
  wall.visible = false
  assert.equal(hides(behind), false)
  wall.visible = true
  eye.layers.disable(2)
  assert.equal(hides(behind), false)
  eye.layers.enable(2)
  eye.layers.disable(3)
  assert.equal(hides(behind), false)
})
