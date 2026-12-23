import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { behind, shopWindows, windowMirrors } from '../src/renderer/glass.ts'

const plane = new T.PlaneGeometry()
function street(...panes) {
  const scene = new T.Scene(),
    glass = new T.MeshBasicMaterial()
  const mesh = new T.InstancedMesh(plane, glass, panes.length)
  panes.forEach(([x, y, z, w, h, turn], i) =>
    mesh.setMatrixAt(
      i,
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(0, turn, 0)),
        new T.Vector3(w, h, 1),
      ),
    ),
  )
  scene.add(mesh)
  return { scene, sheets: shopWindows(scene, glass, new T.Texture(), new T.Color()) }
}
function look(eye, at) {
  eye.lookAt(...at)
  eye.updateMatrixWorld()
  return new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
  )
}
const recorder = () => {
  const drawn = []
  let target
  return {
    drawn,
    domElement: { width: 1440, height: 900 },
    shadowMap: { needsUpdate: false, autoUpdate: false },
    setRenderTarget: (t) => (target = t),
    render: (_, camera) => drawn.push({ target, camera: camera.clone() }),
  }
}

test('Panes of a row share a mirror, and panes facing elsewhere have their own', () => {
  const { scene, sheets } = street(
    [8.5, 2, 0, 3, 3, -Math.PI / 2],
    [8.8, 2, 5, 3, 3, -Math.PI / 2],
    [14, 2, 0, 3, 3, Math.PI / 2],
    [11, 2, 7, 3, 3, 0],
  )
  assert.deepEqual(
    sheets.map((s) => s.panes.length),
    [2, 1, 1],
  )
  // Nothing in front of the foremost pane may be cut away.
  assert.ok(Math.abs(sheets[0].offset + 8.5) < 1e-6)
  assert.equal(scene.children.length, 3)
})

test('A mirror puts what stands opposite where the eye sees it in the glass', () => {
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(3, 1.7, -2)
  look(eye, [8.5, 2.2, 1])
  const mirror = new T.PerspectiveCamera()
  mirror.matrixAutoUpdate = false
  for (const [normal, offset, thing] of [
    [new T.Vector3(-1, 0, 0), -8.5, new T.Vector3(-8.5, 3, 6)],
    [new T.Vector3(-0.8, 0, -0.6), -7.2, new T.Vector3(-4, 5, -3)],
  ]) {
    behind(eye, normal, offset, mirror)
    // Where the ray from the thing's own image crosses the pane.
    const image = thing.clone().addScaledVector(normal, -2 * (thing.dot(normal) - offset))
    const seen = image.clone().project(eye),
      drawn = thing.clone().project(mirror)
    assert.ok(Math.abs(seen.x + drawn.x) < 1e-6 && Math.abs(seen.y - drawn.y) < 1e-6)
  }
})

test('Large windows are redrawn at once, small ones in turn, hidden ones never', () => {
  const far = Array.from({ length: 5 }, (_, i) => [8.5 + i, 2, 30 + 6 * i, 1, 1, Math.PI])
  const { scene, sheets } = street([0, 1.7, 4, 3, 3, Math.PI], ...far)
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(2, 1.7, 0)
  const frustum = look(eye, [3, 1.7, 10])
  const renderer = recorder()
  const update = windowMirrors(sheets)
  const frame = (options) => {
    const all = { renderer, scene, eye, frustum, light: 'walk', still: false, ...options }
    update.plan(all)
    return update(all)
  }
  const more = frame({})
  assert.equal(renderer.drawn.length, 2)
  assert.ok(more)
  assert.ok(renderer.drawn[0].target.width >= 256)
  renderer.drawn.length = 0
  frame({ still: true })
  assert.equal(renderer.drawn.length, 6)
  renderer.drawn.length = 0
  frame({ still: true, hidden: () => true })
  assert.equal(renderer.drawn.length, 0)
  assert.ok(sheets.every((s) => !s.material.visible))
})

test('Small windows wait while the scene opens', () => {
  const far = Array.from({ length: 3 }, (_, i) => [8.5 + i, 2, 30 + 6 * i, 1, 1, Math.PI])
  const { scene, sheets } = street([0, 1.7, 4, 3, 3, Math.PI], ...far)
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(2, 1.7, 0)
  const frustum = look(eye, [3, 1.7, 10])
  const renderer = recorder()
  const update = windowMirrors(sheets)
  const frame = (opening) => {
    const all = { renderer, scene, eye, frustum, light: 'walk', still: false, opening }
    update.plan(all)
    return update(all)
  }
  assert.ok(frame(true))
  assert.equal(renderer.drawn.length, 1)
  // Until then they show dim surroundings. Plain daylight would make them shine.
  const waiting = () =>
    sheets
      .filter((s) => s.material.visible && s.material.uniforms.shown.value < 1)
      .map((s) => s.material.uniforms.unseen.value)
  assert.ok(waiting().some((light) => light < 0.5))
  // Nothing may be left dark or bright after the last frame that is drawn.
  while (frame(false));
  assert.ok(renderer.drawn.length >= 4)
  assert.ok(waiting().every((light) => light === 1))
})

test('Bent glass is refused, because a flat mirror would show it wrong', () => {
  const scene = new T.Scene(),
    glass = new T.MeshBasicMaterial()
  const mesh = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 8, 1, true), glass, 1)
  mesh.setMatrixAt(0, new T.Matrix4())
  scene.add(mesh)
  assert.throws(() => shopWindows(scene, glass, new T.Texture(), new T.Color()), /Bent glass/)
})

test('Windows long out of sight give their pictures back, and draw again when seen', () => {
  // A long row of fronts, each on a line of its own, looked at one after another.
  const count = 40
  const { scene, sheets } = street(
    ...Array.from({ length: count }, (_, i) => [40 * i, 2, -3 - 2 * i, 6, 4, 0]),
  )
  const mirrors = windowMirrors(sheets)
  const renderer = recorder()
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  const visit = (i) => {
    eye.position.set(40 * i, 1.6, 2 - 2 * i)
    const frustum = look(eye, [40 * i, 2, -3 - 2 * i])
    const update = { renderer, scene, eye, frustum, light: 'noon', still: true }
    mirrors.plan(update)
    mirrors(update)
  }
  const front = (i) => sheets.find((s) => Math.abs(s.offset - (-3 - 2 * i)) < 1e-6)
  for (let i = 0; i < count; i++) {
    visit(i)
    assert.ok(front(i).target, 'front ' + i + ' has its picture')
    const kept = sheets.filter((s) => s.target && s !== front(i))
    const pixels = kept.reduce((sum, s) => sum + s.target.width * s.target.height, 0)
    assert.ok(pixels <= 4e6, pixels + ' pixels kept after front ' + i)
  }
  assert.ok(!front(0).target && front(count - 2).target, 'the oldest goes first')
  const before = renderer.drawn.length
  visit(0)
  assert.ok(front(0).target && renderer.drawn.length > before)
})

test('A window asks for what stands behind the visitor, and not for the rest', () => {
  const { scene, sheets } = street([0, 1.7, 4, 3, 3, Math.PI])
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(0, 1.7, 0)
  const frustum = look(eye, [0, 1.7, 10])
  const mirrors = windowMirrors(sheets),
    update = { renderer: recorder(), scene, eye, frustum, light: 'walk' }
  const shows = mirrors.plan(update)
  const box = (x, z) => new T.Box3().setFromCenterAndSize(new T.Vector3(x, 2, z), new T.Vector3(2, 4, 2))
  assert.ok(shows(box(0, -20)))
  assert.ok(!shows(box(40, -5)))
  assert.ok(!shows(box(0, 20)))
  // At rest no window is drawn anew, so nothing is put out for it.
  mirrors(update)
  assert.equal(mirrors.plan(update), undefined)
})
