import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { paneMasks } from '../src/renderer/paneMask.ts'
import { registerRigid, renderStatic, staticBatches } from '../src/renderer/staticBatches.ts'

test('Independent eyes restore fixed batches after skipped, failed or shadow submissions', () => {
  const scene = new T.Scene(),
    register = staticBatches()
  const eye = new T.PerspectiveCamera(60, 1, 0.1, 100),
    back = eye.clone()
  back.rotation.y = Math.PI
  const meshes = [-3, 4, 6].map((z) => {
    const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial(), 1)
    mesh.setMatrixAt(0, new T.Matrix4().makeTranslation(0, 0, z))
    register(mesh)
    scene.add(mesh)
    return mesh
  })
  meshes[2].visible = false
  const states = () => meshes.map((m) => m.visible)
  let result
  const renderer = {
    shadowMap: { needsUpdate: false, autoUpdate: false },
    getRenderTarget: () => null,
    setRenderTarget() {},
    render() {
      result = states()
    },
  }
  function check(camera, expected) {
    renderStatic(renderer, scene, camera)
    assert.deepEqual(result, expected)
    assert.deepEqual(states(), [true, true, false])
  }
  check(eye, [true, false, false])
  check(back, [false, true, false])
  paneMasks.set(back, () => false)
  check(back, [false, false, false])
  check(eye, [true, false, false])
  renderer.shadowMap.needsUpdate = true
  check(back, [true, true, false])
  // Three takes the wish back once the shadows are drawn. The eye that follows
  // leaves out what it cannot see.
  const { render } = renderer
  const drawn = []
  renderer.render = () => {
    render()
    drawn.push(result)
    renderer.shadowMap.needsUpdate = false
  }
  check(back, [false, false, false])
  assert.deepEqual(drawn[0], [true, true, false], 'everything that casts is there for the shadows')
  renderer.render = render
  renderer.shadowMap.needsUpdate = false
  paneMasks.set(back, () => {
    throw Error('mask')
  })
  assert.throws(() => renderStatic(renderer, scene, back), /mask/)
  assert.deepEqual(states(), [true, true, false])
  paneMasks.delete(back)
  renderer.render = () => {
    throw Error('draw')
  }
  assert.throws(() => renderStatic(renderer, scene, eye), /draw/)
  assert.deepEqual(states(), [true, true, false])
})

test('Whole and suffix frusta use the same depth convention for both clip planes', () => {
  for (const coordinateSystem of [T.WebGLCoordinateSystem, T.WebGPUCoordinateSystem])
    for (const reversedDepth of [false, true]) {
      const scene = new T.Scene()
      const eye = new T.PerspectiveCamera(60, 1, 1, 10)
      eye.coordinateSystem = coordinateSystem
      Object.defineProperty(eye, 'reversedDepth', { value: reversedDepth })
      eye.updateProjectionMatrix()
      const register = staticBatches()
      for (const count of [1, 100])
        for (const distance of [0.8, 1, 5, 10, 11]) {
          const mesh = new T.InstancedMesh(
            new T.BoxGeometry(0.1, 0.1, 0.1),
            new T.MeshStandardMaterial(),
            count,
          )
          const pose = new T.Matrix4().makeTranslation(0, 0, -distance)
          for (let i = 0; i < count; i++) mesh.setMatrixAt(i, pose)
          register(mesh)
          scene.add(mesh)
        }
      const expected = [false, true, true, true, false]
      renderStatic(
        {
          shadowMap: { needsUpdate: false, autoUpdate: false },
          render() {
            assert.deepEqual(
              scene.children.map((m) => m.visible),
              [...expected, ...expected],
            )
            for (const [i, mesh] of scene.children.slice(5).entries()) {
              mesh.onBeforeRender(this, scene, eye)
              assert.equal(mesh.count, expected[i] ? 100 : 0)
              mesh.onAfterRender()
            }
          },
        },
        scene,
        eye,
      )
    }
})

test('A split within an eight-instance run preserves the exact visible prefix and shadow count', () => {
  const mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1, 2, 2, 2), new T.MeshBasicMaterial(), 23)
  const front = new T.PerspectiveCamera(60, 1, 0.1, 100)
  const reverse = front.clone()
  reverse.rotation.y = Math.PI
  reverse.updateMatrixWorld()
  for (let i = 0; i < mesh.count; i++) {
    const z = i < 11 ? -20 : 20
    mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(i < 20 ? 0 : 80, 0, z))
  }
  const original = mesh.instanceMatrix.array.slice()
  staticBatches()(mesh)
  mesh.onBeforeRender(null, null, front)
  assert.equal(mesh.count, 11)
  mesh.onAfterRender()
  mesh.onBeforeShadow(null, null, front, reverse)
  assert.equal(mesh.count, 20)
  mesh.onAfterShadow()
  assert.equal(mesh.count, 23)
  assert.deepEqual(mesh.instanceMatrix.array, original)
})

test('Rigid return trims the long sphere only for an unchanged eye pass', () => {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(60, 1, 0.1, 100)
  const mesh = new T.Mesh(new T.BoxGeometry(40, 1, 1), new T.MeshStandardMaterial())
  mesh.position.set(0, 5, -3)
  mesh.scale.x = -1
  scene.add(mesh)
  registerRigid(mesh)
  function check(visible, needsUpdate = false) {
    scene.updateMatrixWorld()
    const renderer = {
      shadowMap: { needsUpdate, autoUpdate: false },
      getRenderTarget: () => null,
      setRenderTarget() {},
      render() {
        assert.equal(mesh.visible, visible)
      },
    }
    renderStatic(renderer, scene, camera)
    assert.ok(mesh.visible)
  }
  check(false)
  check(true, true)
  camera.lookAt(mesh.position)
  check(true)
  camera.lookAt(0, 0, -1)
  check(false)
  mesh.position.y = 0
  check(true)
  mesh.position.y = 5
  mesh.geometry = new T.BoxGeometry(40, 12, 1)
  check(true)
})
