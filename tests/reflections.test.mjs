import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { shopGlass, shopWindows, silver } from '../src/renderer/glass.ts'
import {
  laid,
  linesOf,
  planesOf,
  reflections,
  rougher,
  seenOf,
  trusted,
  wishes,
} from '../src/renderer/reflections.ts'
import { addWater, outlineOf, stillWaters } from '../src/renderer/water.ts'
import { quality } from '../src/renderer/quality.ts'

const plane = new T.PlaneGeometry()
// Panes of a street, each by its middle, its size and its turn.
function street(panes, shape = plane) {
  const scene = new T.Scene(),
    glass = new T.MeshBasicMaterial()
  const mesh = new T.InstancedMesh(shape, glass, panes.length)
  panes.forEach(([x, y, z, w, h, turn], i) =>
    mesh.setMatrixAt(
      i,
      new T.Matrix4()
        .makeRotationY(turn)
        .scale(new T.Vector3(w, h, 1))
        .setPosition(x, y, z),
    ),
  )
  scene.add(mesh)
  return { scene, shiny: shopWindows(scene, glass, new T.MeshBasicMaterial()) }
}
function look(from, at) {
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(...from)
  eye.lookAt(...at)
  eye.updateMatrixWorld()
  const clip = new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
  return { eye, clip, view: new T.Frustum().setFromProjectionMatrix(clip) }
}
const recorder = () => {
  const drawn = []
  let target = null
  return {
    drawn,
    autoClear: false,
    shadowMap: { needsUpdate: false, autoUpdate: false },
    coordinateSystem: T.WebGLCoordinateSystem,
    initRenderTarget() {},
    setRenderTarget: (t) => (target = t),
    getRenderTarget: () => target,
    getCurrentViewport() {},
    render: (_, camera) => drawn.push({ camera: camera.clone(), at: target.viewport.clone() }),
  }
}
const row = [
  [8.5, 2, 0, 3, 3, -Math.PI / 2],
  [8.58, 2, 5, 3, 3, -Math.PI / 2],
  [14, 2, 0, 3, 3, Math.PI / 2],
  [11, 2, 7, 3, 3, 0],
]

test('Panes of a row are one plane, and panes facing elsewhere have their own', () => {
  const { shiny } = street(row)
  const planes = planesOf(shiny)
  assert.deepEqual(
    planes.map((p) => p.pieces.length),
    [2, 1, 1],
  )
  // Nothing in front of the foremost pane may be cut away.
  assert.ok(Math.abs(planes[0].offset + 8.5) < 1e-6)
})
test('Panes share a mirror only where they truly lie in one plane, and no chain of neighbours joins others', () => {
  const at = (...xs) => planesOf(street(xs.map((x, i) => [x, 2, 4 * i, 3, 3, -Math.PI / 2])).shiny)
  assert.equal(at(8.5, 8.8).length, 2)
  assert.deepEqual(
    at(8.5, 8.56, 8.62, 8.68).map((p) => p.pieces.length),
    [2, 2],
  )
})
test('Bent glass has no plane, because a flat mirror would show it wrong', () => {
  const bent = new T.CylinderGeometry(1, 1, 2, 8, 1, true, 0, 1)
  assert.throws(() => street([row[0]], bent), /Bent glass/)
})
test('What a piece fills of the view is cut at its sides and at the eye', () => {
  const { clip } = look([0, 0, 0], [0, 0, -1])
  const square = (size, z) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([x, y]) => new T.Vector3(x * size, y * size, z))
  const once = new T.Vector2(1, 1)
  assert.ok(Math.abs(seenOf(square(1e3, -5), clip, once).share - 1) < 1e-9)
  assert.equal(seenOf(square(1, 5), clip, once), undefined)
  // Twice as far away a fourth is left.
  const [near, far] = [-10, -20].map((z) => seenOf(square(1, z), clip, once).share)
  assert.ok(Math.abs(near / far - 4) < 1e-6)
  // A floor that runs under the eye and behind it has a part in view all the same.
  const floor = square(50, 0).map(({ x, y }) => new T.Vector3(x, -1.6, y))
  const { share } = seenOf(floor, clip, once)
  assert.ok(share > 0.3 && share < 0.5, `${share}`)
})
test('Those planes come first that send most light to the eye, whatever they are', () => {
  addWater(new T.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), new T.Matrix4().setPosition(0, 0, 0))
  const waters = stillWaters(new T.Scene())
  const silvered = street(
    [[0, 2, -7, 2, 2, 0]],
    silver(plane.clone(), { middle: 0.65, grey: 0.75, gentle: 0.4, blur: 0.004 }),
  ).shiny
  const clear = street([[4, 2, -7, 2, 2, 0]]).shiny
  const planes = planesOf([...clear, ...waters, ...silvered])
  const first = (...how) => {
    const { eye, view } = look(...how)
    return wishes(planes, eye, view)[0].one
  }
  // Silver and clear glass hang in one plane here, and each is weighed by what it sends itself.
  assert.ok(first([0, 2, -4.5], [0, 2.4, -7]).normal.z > 0.9)
  assert.ok(first([0, 1.7, 7], [0, 0.4, 0]).normal.y > 0.9)
  const { eye, view } = look([0, 1.7, 5], [0, 2, 20])
  assert.equal(wishes(planes, eye, view).length, 0, 'nothing is behind the eye')
})
test('Close to a row a pane keeps its mirror though another of its plane stands further out', () => {
  const planes = planesOf(
    street([
      [8.5, 2, 0, 3, 3, -Math.PI / 2],
      [8.58, 2, 5, 3, 3, -Math.PI / 2],
    ]).shiny,
  )
  assert.equal(planes.length, 1)
  for (const x of [8.4, 8.49, 8.51, 8.53, 8.55]) {
    const { eye, view } = look([x, 1.7, 3], [8.9, 1.8, 4.5])
    const [wish] = wishes(planes, eye, view)
    assert.ok(wish?.gives > 0.01, `${x}: ${wish?.gives}`)
    // And it lies where that pane is, so that its mirrored world isn't cut off behind the eye.
    assert.ok(Math.abs(wish.offset + 8.58) < 1e-6)
  }
})
test('A mirror comes and goes by how much it sends, little by little', () => {
  const room = 2
  let before
  for (let third = 0.02; third < 0.06; third += 0.0005) {
    // The third overtakes the second.
    const sorted = [0.2, 0.04, third].sort((a, b) => b - a)
    const shown = trusted(sorted, room)
    assert.equal(shown[0], 1)
    const second = third > 0.04 ? 0 : shown[1]
    if (before !== undefined) assert.ok(Math.abs(second - before) < 0.1, `${before} to ${second}`)
    before = second
  }
  assert.deepEqual(trusted([0.3], room), [1])
  assert.deepEqual(trusted([0.3, 0.2], room), [1, 1])
})
test('A mirror has no finer dots than its surface can show, and never more than others', () => {
  const lens = 1 / Math.tan((25 * Math.PI) / 180)
  const all = linesOf(undefined, lens)
  assert.equal(linesOf(0, lens), all)
  const river = linesOf(0.008, lens)
  assert.ok(river < 0.6 * all)
  // Three dots to what it blurs into one, through a long lens too, until it has as many as a still pane.
  for (const near of [1, 1.3, 1.6])
    assert.ok(
      Math.abs(0.008 * near * lens * (linesOf(0.008, near * lens) / 2) - 3) < 1e-9 ||
        linesOf(0.008, near * lens) === all,
    )
  assert.ok(linesOf(0.0001, lens) === all)
})
test('All mirrors lie in one sheet and none reaches into another', () => {
  for (const sizes of [
    [[700, 400]],
    [
      [900, 448],
      [900, 448],
    ],
    [
      [1e4, 20],
      [30, 1e4],
      [100, 100],
      [3, 3],
    ],
  ]) {
    const all = laid(
      sizes.map(([w, h]) => ({ w, h })),
      { wide: 1088, high: 640 },
    )
    let end = 0
    for (const { w, h, y } of all) {
      assert.ok(y >= end && y % 32 === 0)
      assert.ok(w <= 1088 && y + h <= 640, JSON.stringify(all))
      end = y + h
    }
  }
})
test('A window shows what stands behind the visitor, and the wall between two windows nothing', async () => {
  const { paneMasks } = await import('../src/renderer/paneMask.ts')
  const { scene, shiny } = street([
    [8.5, 2, -4, 2, 2, -Math.PI / 2],
    [8.5, 2, 4, 2, 2, -Math.PI / 2],
  ])
  const mirrors = reflections(shiny, [])
  const renderer = recorder()
  const at = look([2, 1.7, 0], [8.5, 2, 0])
  const masks = []
  const { render } = renderer
  renderer.render = (what, camera) => {
    masks.push(paneMasks.get(camera))
    render(what, camera)
  }
  mirrors.draw({ renderer, scene, ...at })
  assert.equal(renderer.drawn.length, 1, 'both are one plane')
  const stands = (x, z) =>
    masks[0](new T.Box3(new T.Vector3(x - 0.1, 1.9, z - 0.1), new T.Vector3(x + 0.1, 2.1, z + 0.1)))
  // A ray from the eye to the middle of a pane and back goes on to 8 m beside the eye.
  assert.ok(stands(2, 8) && stands(2, -8))
  assert.ok(!stands(2, 0))
})
test('A picture draws no more mirrors than the dial says, and each anew', () => {
  const ring = Array.from({ length: 7 }, (_, i) => {
    const turn = (i - 3) * 0.3
    return [-6 * Math.sin(turn), 2, -6 * Math.cos(turn), 1.5, 2, turn]
  })
  const { scene, shiny } = street(ring)
  const mirrors = reflections(shiny, [])
  const renderer = recorder()
  const at = look([0, 1.7, 0], [0, 2, -6])
  for (let i = 1; i < 4; i++) {
    mirrors.draw({ renderer, scene, ...at })
    assert.equal(renderer.drawn.length, i * quality.planes)
  }
})
test('A mirror is off by a share of what the view may be, whatever the dial says', () => {
  // What sends a third of the light or more is as fine as the view, and nothing is ever coarser than this.
  assert.equal(rougher(1), 1)
  assert.equal(rougher(1 / 3), 1)
  assert.ok(rougher(0.2) > 1)
  assert.equal(rougher(0.001), 8 / 3)
})
test('Water is taken by its outline, level by level, and a sunken one begins above its rim', () => {
  assert.equal(
    outlineOf([
      [0, 0],
      [2, 0],
      [1, 0.2],
      [2, 2],
      [0, 2],
      [1, 1],
    ]).length,
    4,
  )
  const before = stillWaters(new T.Scene()).length
  const steps = new T.BufferGeometry()
  const ring = (y) => [
    [0, y, 50],
    [2, y, 50],
    [2, y, 52],
    [0, y, 52],
  ]
  steps.setAttribute('position', new T.Float32BufferAttribute([...ring(1), ...ring(2)].flat(), 3))
  addWater(steps, new T.Matrix4(), 0.3)
  const added = stillWaters(new T.Scene()).slice(before)
  assert.deepEqual(
    added.map(({ offset, rim }) => [+offset.toFixed(3), rim > 0.3]),
    [
      [0.7, true],
      [1.7, true],
    ],
  )
})

test('what mirrors tells the picture where it lies, and clear glass does so after all else that is seen through', () => {
  const glass = shopGlass(new T.Texture(), new T.Color(1, 1, 1))
  assert.ok(glass.transparent && glass.depthWrite)
  const scene = new T.Scene(),
    own = new T.MeshBasicMaterial(),
    panes = new T.InstancedMesh(new T.PlaneGeometry(), own, 1)
  panes.setMatrixAt(0, new T.Matrix4())
  const vase = new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ transparent: true }))
  const mirror = new T.InstancedMesh(silver(new T.PlaneGeometry(), {}), own, 1)
  mirror.setMatrixAt(0, new T.Matrix4())
  scene.add(panes, vase, mirror)
  shopWindows(scene, own, glass)
  const hung = scene.children.filter((o) => o.material === glass)
  const silvered = hung.find((o) => o.geometry.attributes.silver),
    clear = hung.find((o) => o !== silvered)
  assert.ok(clear.renderOrder > vase.renderOrder, 'a vase behind the pane would go')
  assert.ok(
    silvered.renderOrder < vase.renderOrder,
    'a mirror behind the pane, or the vase before it, would go',
  )
})
