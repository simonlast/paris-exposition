import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { behind, coarserIn, shopWindows, windowMirrors, silver } from '../src/renderer/glass.ts'
import { oppositePictures } from '../src/renderer/opposite.ts'

// Nothing grows here.
const plant = () => {}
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
    render: (_, camera) => drawn.push({ target, camera: camera.clone() }),
  }
}

// What the scene does in a frame: choose the windows, set out the trees, then draw.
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

test('Large windows are redrawn at once, small ones in turn, hidden ones never', () => {
  const far = Array.from({ length: 5 }, (_, i) => [8.5 + i, 2, 30 + 6 * i, 1, 1, Math.PI])
  const { scene, sheets } = street([0, 1.7, 4, 3, 3, Math.PI], ...far)
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(2, 1.7, 0)
  const frustum = look(eye, [3, 1.7, 10])
  const renderer = recorder()
  const update = drawnBy(windowMirrors(scene, sheets))
  const frame = (options) =>
    update({ renderer, scene, eye, frustum, plant, light: 'walk', still: false, ...options })
  const more = frame({})
  assert.ok(renderer.drawn[0].target.width >= 256)
  assert.ok(more)
  assert.equal(renderer.drawn.length, 1, 'nothing small beside a large one')
  renderer.drawn.length = 0
  frame({ still: true })
  assert.equal(renderer.drawn.length, 6)
  renderer.drawn.length = 0
  frame({ still: true, hidden: () => true })
  assert.equal(renderer.drawn.length, 0)
  assert.ok(sheets.every((s) => !s.material.visible))
})

test('Many large windows that come into view at once are drawn three a frame, and none is forgotten', () => {
  // Fronts that step back, each on a line of its own.
  const rows = Array.from({ length: 4 }, (_, i) => [2 * i - 3, 1.7, 4 + 0.7 * i, 2, 3.2, Math.PI])
  const { scene, sheets } = street(...rows)
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(0, 1.7, 1)
  const frustum = look(eye, [0, 1.7, 10])
  const renderer = recorder()
  const update = drawnBy(windowMirrors(scene, sheets))
  const large = () => sheets.filter((s) => s.material.uniforms.trust.value === 2)
  const frame = () => {
    renderer.drawn.length = 0
    const more = update({ renderer, scene, eye, frustum, plant, light: 'walk', still: false })
    return [renderer.drawn.length, more]
  }
  assert.deepEqual(frame(), [3, true])
  assert.equal(large().length, 3)
  let n = 0
  while (frame()[1]) assert.ok(++n < 100 && renderer.drawn.length <= 5, 'three, and two small things')
  assert.equal(large().length, 4)
})

test('An eye that only turns keeps what a window shows, until it rests', () => {
  const { scene, sheets } = street([0, 1.7, 4, 3, 3, Math.PI])
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(1, 1.7, -3)
  const renderer = recorder()
  const update = drawnBy(windowMirrors(scene, sheets))
  const frame = (x, options) => {
    renderer.drawn.length = 0
    const frustum = look(eye, [x, 1.7, 4])
    const more = update({
      renderer,
      scene,
      eye,
      frustum,
      plant,
      light: 'walk',
      still: false,
      ...options,
    })
    return [renderer.drawn.length, more]
  }
  /** The eye stays for so many pictures that it counts as at rest. */
  const rest = (x) => {
    const all = Array.from({ length: 8 }, () => frame(x))
    return [all.reduce((sum, [n]) => sum + n, 0), all.at(-1)[1]]
  }
  assert.deepEqual(frame(0), [1, false])
  assert.deepEqual(frame(0.1), [0, true], 'a little further round it is as good')
  assert.deepEqual(frame(0.1), [0, true], 'one picture without a move is no rest')
  assert.deepEqual(rest(0.1), [1, false], 'and is made sharp at rest')
  assert.deepEqual(frame(0.1), [0, false])
  assert.deepEqual(frame(0.1, { anew: true }), [1, false], 'finer shapes have come')
  assert.deepEqual(frame(1.5), [0, true], 'further round it is still sharp enough')
  assert.deepEqual(rest(1.5), [1, false])
  assert.deepEqual(frame(7), [1, false], 'near the edge of the screen it would not be')
  assert.deepEqual(frame(1.5), [1, false], 'and more of it comes in on the way back')
  eye.position.x += 0.01
  assert.deepEqual(frame(1.5), [0, true], 'a small step only shifts what it shows')
  assert.deepEqual(rest(1.5), [1, false], 'and at rest it is made sharp again')
  eye.position.x += 0.3
  assert.deepEqual(frame(1.5), [1, false], 'a wide step shows what stood hidden')
})

test('Whoever walks past far silvered windows sees them drawn again only now and then', () => {
  const far = Array.from({ length: 10 }, (_, i) => [4 * i - 20, 2, 60 + 2 * i, 3, 3, Math.PI])
  const { scene, sheets } = streetOf(silvered, far)
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(0, 1.7, 0)
  const renderer = recorder()
  const update = drawnBy(windowMirrors(scene, sheets))
  const frame = () =>
    update({
      renderer,
      scene,
      eye,
      frustum: look(eye, [eye.position.x, 1.7, 80]),
      plant,
      light: 'walk',
      still: false,
    })
  while (frame());
  renderer.drawn.length = 0
  for (let i = 0; i < 120; i++) {
    eye.position.x += 0.045
    frame()
  }
  const many = renderer.drawn.length
  assert.ok(many > 5 && many < 40, `${many} pictures in 120 steps`)
  // Every picture is kept with its distances.
  assert.ok(sheets.every((s) => s.material.uniforms.depths.value === s.target.depthTexture))
  // Clear glass sends back so little that windows of this size look into a picture of
  // the street from their own place, which is drawn once for each side that one looks from.
  const clear = street(...far)
  const walk = drawnBy(windowMirrors(clear.scene, clear.sheets))
  const step = () =>
    walk({
      ...{ renderer, eye, scene: clear.scene, plant, light: 'walk', still: false },
      frustum: look(eye, [eye.position.x, 1.7, 80]),
    })
  while (step());
  renderer.drawn.length = 0
  for (let i = 0; i < 120; i++) {
    eye.position.x += 0.045
    step()
  }
  assert.ok(renderer.drawn.length <= far.length, `${renderer.drawn.length} pictures on the way`)
})

test('A window at the edge of the screen is not drawn in every frame of a turn', () => {
  // A row that runs out of the picture on both sides.
  const row = Array.from({ length: 9 }, (_, i) => [4 * i - 16, 1.7, 4, 3.6, 3, Math.PI])
  const { scene, sheets } = street(...row)
  assert.equal(sheets.length, 1)
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(0, 1.7, -3)
  const renderer = recorder()
  const update = drawnBy(windowMirrors(scene, sheets))
  let drawn = 0
  for (let i = 0; i < 60; i++) {
    renderer.drawn.length = 0
    const a = 0.5 * Math.min(1, i / 40)
    const frustum = look(eye, [7 * Math.tan(a), 1.7, 4])
    const more = update({ renderer, scene, eye, frustum, plant, light: 'walk', still: false })
    if (i <= 40) drawn += renderer.drawn.length
    else assert.deepEqual([renderer.drawn.length, more], [i === 48 ? 1 : 0, i < 48], `at rest, ${i}`)
  }
  assert.ok(drawn <= 9, `${drawn} times in 41 frames`)
})

test('A window is drawn again in a turn only once it would look soft, and not by the degree', () => {
  // A hall with a large window. Whoever looks round in it stands still.
  const { scene, sheets } = street([0, 1.7, 4, 2, 2.4, Math.PI])
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(0, 1.7, 0)
  const renderer = recorder()
  const update = drawnBy(windowMirrors(scene, sheets))
  let softest = 1
  for (let k = 0; k <= 24; k++) {
    // From one side to the other in a second, at 24 pictures.
    const a = -0.42 + 0.035 * k
    const frustum = look(eye, [4 * Math.tan(a), 1.7, 4])
    update({ renderer, scene, eye, frustum, plant, light: 'walk', still: false })
    const { held, panes } = sheets[0]
    const clip = new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
    // How many dots the picture has at each corner for one of the screen, along one way.
    for (const c of panes[0].corners) {
      const own = new T.Vector4(...c, 1).applyMatrix4(clip)
      const kept = new T.Vector4(...c, 1).applyMatrix4(held)
      softest = Math.min(softest, (own.w / kept.w) ** 1.5)
    }
  }
  assert.ok(renderer.drawn.length <= 3, `${renderer.drawn.length} times in 25 pictures`)
  assert.ok(softest > 0.84, `down to ${softest}`)
})

test('A turn draws no more windows if some of its pictures show the same eye twice', () => {
  // The two glass doors of the Polish hall, from two metres. A mouse moves less often than the screen turns.
  const drawnIn = (times) => {
    const { scene, sheets } = street(
      [2.3, 1.55, 0.3, 0.63, 2.1, Math.PI + 0.3],
      [2.1, 1.55, -1.6, 0.63, 2.1, -0.3],
    )
    const eye = new T.PerspectiveCamera(55, 1.54, 0.12, 2500)
    eye.position.set(0, 1.62, 0)
    const renderer = recorder()
    const update = drawnBy(windowMirrors(scene, sheets))
    for (let k = 0; k < 180 * times; k++) {
      const a = (Math.floor(k / times) * Math.PI) / 90
      const frustum = look(eye, [Math.sin(a), 1.62, -Math.cos(a)])
      update({ renderer, scene, eye, frustum, plant, light: 'walk', still: false })
    }
    return renderer.drawn.length
  }
  const once = drawnIn(1)
  assert.ok(once > 1 && once < 20, `${once} in one turn`)
  for (const times of [2, 3]) assert.equal(drawnIn(times), once)
})

test('Small windows far away are left alone while what they show stays put', () => {
  const far = Array.from({ length: 12 }, (_, i) => [3 * i - 16, 2, 60 + 5 * i, 1, 1, Math.PI])
  const { scene, sheets } = street(...far)
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(0, 1.7, 0)
  const renderer = recorder()
  const update = drawnBy(windowMirrors(scene, sheets))
  const frames = (n, at) => {
    renderer.drawn.length = 0
    let more
    for (let i = 0; i < n; i++) {
      const frustum = look(eye, at(i))
      more = update({ renderer, scene, eye, frustum, plant, light: 'walk', still: false })
    }
    assert.equal(more, false)
    return renderer.drawn.length
  }
  // None is wide enough for a mirror of its own. They share what is drawn once.
  const passes = frames(40, () => [0, 1.7, 80])
  assert.ok(passes > 0 && passes <= 2 * 2 * sheets.street.spots.length, `${passes} passes`)
  assert.ok(sheets.every((s) => !s.target))
  // A look aside and back, and a rest there.
  assert.equal(
    frames(41, (i) => [30 * Math.sin((Math.PI * Math.min(i, 38)) / 38), 1.7, 80]),
    0,
  )
  // Two millimetres to the side.
  eye.position.x = 0.002
  assert.equal(
    frames(3, () => [0, 1.7, 80]),
    0,
  )
  // Nor do twenty metres change what stands opposite.
  eye.position.x = 20
  const more = frames(40, () => [0, 1.7, 80])
  assert.ok(more <= 2 * sheets.street.spots.length, `${more} passes`)
  assert.equal(
    frames(3, () => [0, 1.7, 80]),
    0,
  )
})

test('Small windows wait while the scene opens', () => {
  const far = Array.from({ length: 3 }, (_, i) => [8.5 + i, 2, 30 + 6 * i, 1, 1, Math.PI])
  const { scene, sheets } = street([0, 1.7, 4, 3, 3, Math.PI], ...far)
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(2, 1.7, 0)
  const frustum = look(eye, [3, 1.7, 10])
  const renderer = recorder()
  const update = drawnBy(windowMirrors(scene, sheets))
  const frame = (opening) =>
    update({ renderer, scene, eye, frustum, plant, light: 'walk', still: false, opening })
  assert.ok(frame(true))
  assert.equal(renderer.drawn.length, 1)
  // Nothing may be left waiting after the last frame that is drawn.
  while (frame(false));
  assert.ok(renderer.drawn.length >= 4)
  const { spots } = sheets.street
  assert.ok(spots.some((s) => s.halves.some((h) => h.shown === 1)))
  assert.ok(spots.every((s) => s.halves.every((h) => h.shown === 1 || h.tile < 0)))
  assert.ok(sheets.every((s) => !s.target || s.material.uniforms.trust.value > 0))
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
  const frame = (z, x, options) => {
    eye.position.set(20, 30, z)
    const frustum = look(eye, [x, 0, 60])
    update({ renderer, scene, eye, frustum, plant, light: 'walk', still: false, ...options })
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
  renderer.drawn.length = 0
  assert.equal(frame(-1500, 60, { still: true }).renders, 40, 'a still picture mirrors in all')
})

test('Windows long out of sight give their pictures back, and draw again when seen', () => {
  // A long row of fronts, each on a line of its own, looked at one after another.
  const count = 40
  const { scene, sheets } = street(
    ...Array.from({ length: count }, (_, i) => [40 * i, 2, -3 - 2 * i, 6, 4, 0]),
  )
  const mirrors = windowMirrors(scene, sheets)
  const renderer = recorder()
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  const visit = (i) => {
    eye.position.set(40 * i, 1.6, 2 - 2 * i)
    const frustum = look(eye, [40 * i, 2, -3 - 2 * i])
    const update = { renderer, scene, eye, frustum, plant, light: 'noon', still: true }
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
  const mirrors = windowMirrors(scene, sheets),
    update = { renderer: recorder(), scene, eye, frustum, plant, light: 'walk' }
  const asked = []
  update.plant = (eye, view, mirror) => asked.push([eye.clone(), view.clone(), mirror])
  assert.ok(mirrors.plan(update))
  mirrors(update)
  assert.equal(asked.length, 1)
  const [[image, view]] = asked
  const box = (x, z) => new T.Box3().setFromCenterAndSize(new T.Vector3(x, 2, z), new T.Vector3(2, 4, 2))
  assert.ok(view.intersectsBox(box(0, -20)))
  assert.ok(!view.intersectsBox(box(40, -5)))
  assert.ok(!view.intersectsBox(box(0, 20)))
  // From the visitor's image behind the glass, so that a leaf is as fine as its size in the mirror.
  assert.ok(image.distanceTo(new T.Vector3(0, 1.7, 8)) < 0.01, image.toArray().join())
  // At rest no window is drawn anew, so nothing is put out for it.
  assert.ok(!mirrors.plan(update))
})

test('While the picture after a leap is still rough, each window gets one mirror and no second', () => {
  const { scene, sheets } = street(
    [8.5, 2, 0, 3, 3, -Math.PI / 2],
    [14, 2, 5, 3, 3, Math.PI / 2],
    [11, 2, 7, 3, 3, Math.PI],
  )
  const renderer = recorder(),
    mirrors = windowMirrors(scene, sheets),
    step = drawnBy(mirrors)
  const eye = new T.PerspectiveCamera(60, 1.6, 0.1, 1000)
  eye.position.set(10, 2, 2)
  const update = {
    renderer,
    scene,
    eye,
    frustum: look(eye, [11, 2, 7]),
    plant,
    light: 'walk',
    still: false,
  }
  let most = 0
  for (let i = 0; i < 90; i++) {
    const before = renderer.drawn.length
    // Shapes keep coming, so that every mirror could be a little better.
    step({ ...update, anew: i % 10 === 9, landing: true })
    most = Math.max(most, renderer.drawn.length - before)
  }
  const meanwhile = new Set(renderer.drawn.map((d) => d.target)).size
  assert.ok(meanwhile > 0)
  assert.equal(renderer.drawn.length, meanwhile)
  assert.ok(most <= 1)
  // Then all are drawn as they are by now.
  for (let i = 0; i < 40; i++) step({ ...update, anew: i === 0 })
  assert.ok(renderer.drawn.length >= 2 * meanwhile)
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

test('Narrow panes that stand aslant keep to the picture of their bay, and sharpen at rest', () => {
  // L'Acropole from four metres: when each fold waited for its turn to be drawn, one had an old
  // mirror mixed with the street, and what was missing in it changed at every turn.
  const { scene, sheets } = street(
    ...[0, 1, 2, 3, 4, 5].map((i) => [1.2 * i - 3, 1.7, -4, 0.56, 1.55, i % 2 ? 0.65 : -0.65]),
  )
  const step = drawnBy(windowMirrors(scene, sheets)),
    renderer = recorder(),
    eye = new T.PerspectiveCamera(50, 1.54, 0.12, 2500)
  let stood, more
  const at = (x) => {
    const before = renderer.drawn.length
    // As the walk does: whoever stands still is asked for no more mirrors once nothing is left to do.
    const asked = x !== stood || more
    stood = x
    eye.position.set(x, 1.62, 0)
    const frustum = look(eye, [x, 1.62, -9])
    if (asked) more = step({ renderer, scene, eye, frustum, plant, light: 'day', still: false })
    const trusts = sheets.map((s) => s.material.uniforms.trust.value)
    // The street of each bay is drawn once here, as there are no files.
    const own = renderer.drawn.slice(before).filter((d) => sheets.some((s) => s.target === d.target))
    return { drawn: own.length, trusts, more }
  }
  const walk = (from, frames) => Array.from({ length: frames }, (_, i) => at(from + i / 30))
  for (const { drawn, trusts } of walk(-1, 40)) assert.ok(!drawn && trusts.every((t) => t === 0))
  // At rest each fades in, never by a leap, and then nothing goes on.
  let had = at(0.3).trusts,
    last
  for (let i = 0; i < 60; i++) {
    last = at(0.3)
    last.trusts.forEach((t, k) => assert.ok(t >= had[k] && t - had[k] < 0.11))
    had = last.trusts
  }
  assert.ok(had.filter((t) => t === 1).length >= 4 && !last.more && !last.drawn)
  // Who walks on sees them fade out again, and none drawn anew.
  const on = walk(0.34, 20)
  on.forEach(({ drawn, trusts }, i) => {
    assert.equal(drawn, 0)
    trusts.forEach((t, k) => assert.ok(Math.abs(t - (i ? on[i - 1].trusts : had)[k]) < 0.11))
  })
  assert.ok(on.at(-1).trusts.every((t) => t === 0))
})

test('A window mirrors the same with few dots in motion and with all of them at rest', () => {
  // A row in one plane, looked at from ever further away.
  const { scene, sheets } = street(...[0, 1, 2, 3, 4].map((i) => [3 * i, 1.6, -9, 1.6, 2, 0]))
  const mirrors = windowMirrors(scene, sheets),
    renderer = recorder(),
    eye = new T.PerspectiveCamera(55, 1.54, 0.12, 2500)
  const kinds = new Set()
  for (let away = 0; away < 40; away += 1.5) {
    eye.position.set(-away, 1.62, -6)
    const frustum = look(eye, [6, 1.62, -9])
    // How much of its own mirror each shows, once it has settled.
    const [moving, resting] = [1248, 1964].map((height) => {
      renderer.domElement = { width: Math.round(1.54 * height), height }
      for (let i = 0; i < 30; i++)
        drawnBy(mirrors)({ renderer, scene, eye, frustum, plant, light: 'day', still: false })
      return sheets.map((s) => (s.material.visible ? s.material.uniforms.trust.value : 0))
    })
    assert.deepEqual(moving, resting, `${away} m away`)
    kinds.add(moving[0])
  }
  assert.ok(kinds.has(0) && kinds.has(2), 'both kinds are met')
})

test('In flight a clear window keeps its mirror for longer than a silvered one', () => {
  const passes = (shape) => {
    // As wide as the front of a hall, seen from 12 m up while one flies towards it.
    const { scene, sheets } = streetOf(shape, [[0, 4, 0, 22, 6, 0]])
    const eye = new T.PerspectiveCamera(55, 1.6, 0.45, 2500)
    const renderer = recorder()
    const update = drawnBy(windowMirrors(scene, sheets))
    for (let i = 0; i < 160; i++) {
      eye.position.set(6, 12, 40 - 0.2 * Math.max(0, i - 80))
      const frustum = look(eye, [0, 4, 0])
      update({ renderer, scene, eye, frustum, plant, light: 'walk', still: false })
      if (i === 80) renderer.drawn.length = 0
    }
    return renderer.drawn.length
  }
  const [clear, coat] = [passes(plane), passes(silvered)]
  assert.ok(clear > 0 && 2 * clear <= coat, `${clear} and ${coat} passes`)
})
