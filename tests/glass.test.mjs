import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { behind, coarserIn, shopWindows, windowMirrors, silver } from '../src/renderer/glass.ts'
import { oppositePictures } from '../src/renderer/opposite.ts'

// Nothing grows here.
const plane = new T.PlaneGeometry()
const silvered = plane.clone()
silver(silvered, { middle: 0.65, grey: 0.75, gentle: 0.4, blur: 0.004 })
const street = (...panes) => streetOf(plane, panes)
function streetOf(shape, panes) {
  const scene = new T.Scene(),
    glass = new T.MeshBasicMaterial()
  const mesh = new T.InstancedMesh(shape, glass, panes.length)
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
    // Pictures of the street are laid into their sheet.
    initRenderTarget() {},
    properties: { get: () => ({}) },
    state: { bindTexture() {}, unbindTexture() {} },
    getContext: () => ({ copyTexSubImage2D() {} }),
    setRenderTarget: (t) => (target = t),
    getRenderTarget: () => target ?? null,
    getCurrentViewport() {},
    render: (_, camera) => drawn.push({ target, camera: camera.clone() }),
  }
}

// What the scene does in a frame: choose the windows, then draw.
const drawnBy = (mirrors) => (update) => {
  mirrors.plan(update)
  return mirrors(update)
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

test('The street opposite is drawn to the left and to the right of whoever looks out', () => {
  const { spotFor, spots, aim, want, due } = oppositePictures()
  const normal = new T.Vector3(0, 0, -1)
  const middle = new T.Vector3(5, 3, 4)
  assert.equal(spotFor({ middle, normal }), 0)
  assert.equal(spotFor({ middle: new T.Vector3(6.3, 3, 4.5), normal }), 0, 'a neighbour shares it')
  assert.equal(spotFor({ middle, normal: normal.clone().negate() }), 1, 'the other side does not')
  assert.equal(spotFor({ middle: new T.Vector3(30, 3, 4), normal }), 2)
  // Seen from the west, the window shows what lies to the east.
  const eye = new T.Vector3(-20, 1.6, -30)
  want(0, middle, eye, 1)
  const id = due('walk', eye)
  const lens = new T.PerspectiveCamera()
  aim(id, lens)
  assert.ok(lens.position.z < 4 && lens.position.distanceTo(spots[0].at) < 1e-6)
  const seen = new T.Vector3(25, 2, -20).project(lens)
  assert.ok(Math.max(Math.abs(seen.x), Math.abs(seen.y), Math.abs(seen.z)) < 1)
  const other = new T.Vector3(-25, 2, -20).project(lens)
  assert.ok(Math.abs(other.x) > 1 || Math.abs(other.z) > 1)
  assert.ok(new T.Vector3(25, 9, -20).project(lens).y > seen.y)
})

test('Bent glass is refused, because a flat mirror would show it wrong', () => {
  const scene = new T.Scene(),
    glass = new T.MeshBasicMaterial()
  const mesh = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 8, 1, true), glass, 1)
  mesh.setMatrixAt(0, new T.Matrix4())
  scene.add(mesh)
  assert.throws(() => shopWindows(scene, glass, new T.Texture(), new T.Color()), /Bent glass/)
})

test('Windows too far away to mirror anything are drawn together, and each window once', () => {
  // Each has a plane of its own, so each had a draw of its own.
  const rows = Array.from({ length: 40 }, (_, i) => [3 * i, 2, 5 * i, 1 + (i % 3), 2, Math.PI])
  const { scene, sheets } = street(...rows)
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  const renderer = recorder()
  const update = drawnBy(windowMirrors(scene, sheets))
  const matrix = new T.Matrix4()
  const frame = (z, x) => {
    eye.position.set(20, 30, z)
    const frustum = look(eye, [x, 0, 60])
    update({ renderer, scene, eye, frustum, light: 'walk' })
    const drawn = scene.children.filter((m) => m.visible && m.material.visible && m.count)
    const places = drawn.flatMap((mesh) =>
      Array.from({ length: mesh.count }, (_, i) => {
        mesh.getMatrixAt(i, matrix)
        return matrix.elements[12]
      }),
    )
    return { draws: drawn.length, places: places.sort((a, b) => a - b), renders: renderer.drawn.length }
  }
  const away = frame(-1500, 60)
  assert.equal(away.draws, 1)
  assert.deepEqual(
    away.places,
    rows.map(([x]) => x),
  )
  const [far] = scene.children.filter((m) => m.visible && m.material.visible)
  const { version } = far.instanceMatrix
  assert.equal(far.material.uniforms.shown.value, 0)
  assert.deepEqual(frame(-1500, -40).places, away.places, 'a turn changes nothing')
  assert.equal(far.instanceMatrix.version, version)
  // Half way, each shows as much of the street as its own distance asks for. Out here all are in view.
  const size = eye.projectionMatrix.elements[5] * 500
  for (const z of [-900, -700, -702, -500, -300]) {
    const between = frame(z, 60)
    assert.ok(between.draws <= 2, `${between.draws} draws`)
    assert.deepEqual(between.places, away.places)
    for (const mesh of scene.children.filter((m) => m.visible && m.geometry.attributes.fades))
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        const s = sheets.find(
          ({ box }) => Math.abs(box.max.x + box.min.x - 2 * matrix.elements[12]) < 1e-3,
        )
        const across = (s.widest * size) / s.box.distanceToPoint(eye.position)
        const fade = T.MathUtils.smoothstep(across, 2.5, 6)
        assert.ok(Math.abs(mesh.geometry.attributes.fades.getX(i) - fade) < 1e-6)
      }
  }
})

test('A window shows what stands behind the visitor, and not the rest', () => {
  const { scene, sheets } = street([0, 1.7, 4, 3, 3, Math.PI])
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(0, 1.7, 0)
  const frustum = look(eye, [0, 1.7, 10])
  const mirrors = windowMirrors(scene, sheets),
    renderer = recorder(),
    update = { renderer, scene, eye, frustum, light: 'walk' }
  assert.ok(mirrors.plan(update))
  mirrors(update)
  assert.equal(renderer.drawn.length, 1)
  const [{ camera }] = renderer.drawn
  const view = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    ),
    image = new T.Vector3().setFromMatrixPosition(camera.matrixWorld)
  const box = (x, z) => new T.Box3().setFromCenterAndSize(new T.Vector3(x, 2, z), new T.Vector3(2, 4, 2))
  assert.ok(view.intersectsBox(box(0, -20)))
  assert.ok(!view.intersectsBox(box(40, -5)))
  assert.ok(!view.intersectsBox(box(0, 20)))
  // From the visitor's image behind the glass, so that a leaf is as fine as its size in the mirror.
  assert.ok(image.distanceTo(new T.Vector3(0, 1.7, 8)) < 0.01, image.toArray().join())
  // Every picture draws it anew, so it is never of an earlier one.
  assert.ok(mirrors.plan(update))
})

test('What glass mirrors may be coarser straight on, and not at a glancing view', () => {
  const normal = new T.Vector3(0, 0, 1)
  const pane = (x) => ({ box: new T.Box3(new T.Vector3(x - 1, 0, 0), new T.Vector3(x + 1, 3, 0)) })
  const eye = new T.Vector3(0, 1.5, 3)
  assert.equal(coarserIn([pane(0)], normal, 0, eye), 4)
  const along = coarserIn([pane(40)], normal, 0, eye)
  assert.ok(along >= 1 && along < 1.5)
  // The nearest is the largest, so it says how fine all must be.
  assert.equal(coarserIn([pane(40), pane(0)], normal, 0, eye), 4)
})
