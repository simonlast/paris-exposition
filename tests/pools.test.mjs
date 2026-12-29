import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/renderer/water.ts'
import { addWater, aroundUniforms, poolPictures } from '../src/renderer/around.ts'

// Everything but the card: what is asked of it, not what it draws.
const renderer = {
  autoClear: true,
  coordinateSystem: T.WebGLCoordinateSystem,
  shadowMap: { needsUpdate: false, autoUpdate: false },
  domElement: { width: 1280, height: 800 },
  properties: { get: () => ({}) },
  info: { render: { frame: 0 } },
  getContext: () => ({ clearBufferfv() {}, getExtension: () => null }),
  getRenderTarget: () => null,
  setRenderTarget() {},
  render() {},
  clear() {},
}

test('Who stands by a pool has its picture at the first step, also once something new stands in the fair', () => {
  const water = new T.PlaneGeometry(6, 20).rotateX(-Math.PI / 2)
  addWater(water, new T.Matrix4())
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(60, 1.6, 0.1, 1000),
    frustum = new T.Frustum(),
    pools = poolPictures(scene)
  eye.position.set(6, 1.6, 6)
  eye.lookAt(0, 0, 0)
  const look = (full, step = 0, still = false) => {
    eye.position.x += step
    eye.updateMatrixWorld()
    frustum.setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    )
    return pools.step({
      renderer,
      scene,
      eye,
      frustum,
      light: 'day',
      still,
      busy: false,
      full,
      hidden: () => false,
      plant() {},
    })
  }
  // The strength of the picture that a walker sees in the water.
  const shown = () => aroundUniforms.aroundFrom.value[0].w
  let pictures = 0
  // Shapes are sent all the time, and still it does not take long.
  while ((look(true) || shown() < 1) && pictures < 1000) pictures++
  assert.equal(shown(), 1)
  assert.ok(pictures < 150, `${pictures} pictures`)
  assert.equal(pools.waiting(), false)
  pools.renew()
  for (let i = 0; i < 300; i++) {
    look(true, i > 5 ? 0.01 : 0)
    assert.equal(shown(), 1, `${i} pictures after something new came`)
  }
  // Whoever walks has the true mirror as well, and it neither leaves when they stop nor when they go on.
  const { mirrorShown, mirrorMoved, mirrorPart } = aroundUniforms
  assert.equal(mirrorShown.value, 1)
  assert.equal(mirrorMoved.value, 1)
  for (let i = 0; i < 60; i++) {
    look(false)
    assert.equal(mirrorShown.value, 1, `${i} pictures after a stop`)
    assert.ok(mirrorPart.value[0].z > 0)
  }
  // That of somebody at rest is seen from their own place, and no ray has to be followed in it.
  assert.equal(mirrorMoved.value, 0)
  look(false, 0.01)
  assert.equal(mirrorShown.value, 1)
  assert.equal(mirrorMoved.value, 1)
  // A photograph has its own, at once, and gives the walk back what it had.
  look(false, 0, true)
  assert.equal(mirrorShown.value, 1)
  assert.equal(mirrorMoved.value, 0)
  look(false, 0.01)
  // A leap leaves it behind.
  for (let i = 0; i < 6; i++) look(false, i ? 0.01 : 3)
  assert.ok(mirrorShown.value < 1)
})

test('A pool that comes into view while somebody stands still gets its true mirror', () => {
  addWater(new T.PlaneGeometry(6, 20).rotateX(-Math.PI / 2), new T.Matrix4().makeTranslation(0, 0, -300))
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(60, 1.6, 0.1, 1000),
    pools = poolPictures(scene)
  eye.position.set(6, 1.6, -294)
  eye.lookAt(0, 0, -300)
  eye.updateMatrixWorld()
  const frustum = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
  )
  const { mirrorShown } = aroundUniforms
  // As the page does: it asks on only as long as something is left to do, or what is hidden has changed.
  let hides = true,
    drawn = 0
  const look = () =>
    pools.step({
      renderer: { ...renderer, render: () => void drawn++ },
      scene,
      eye,
      frustum,
      light: 'day',
      still: false,
      busy: false,
      full: false,
      hidden: () => hides,
      plant() {},
    })
  for (let i = 0; i < 400 && look(); i++);
  assert.equal(mirrorShown.value, 0)
  hides = false
  for (let i = 0; i < 400 && look(); i++);
  assert.equal(mirrorShown.value, 1)
  // It is drawn once, and then nothing more.
  drawn = 0
  for (let i = 0; i < 40; i++) assert.equal(look(), false)
  assert.equal(drawn, 0)
})

test('Sheets that touch share a picture, unless one asks for its own', () => {
  const canal = new T.PlaneGeometry(10, 1).rotateX(-Math.PI / 2),
    basin = new T.PlaneGeometry(3, 3).rotateX(-Math.PI / 2)
  const at = (x) => new T.Matrix4().makeTranslation(x, 0, 100)
  addWater(canal, at(0))
  addWater(basin, at(-7))
  addWater(basin, at(7), false, false, 0, [0, 0], true)
  const seats = poolPictures(new T.Scene())
    .pools.filter(({ spot }) => spot.z > 90)
    .map(({ box }) => [box.min.x, box.max.x])
  assert.deepEqual(seats, [
    [-8.5, 5],
    [5.5, 8.5],
  ])
})

test('Each strip of a mirror on the way has the plants that stand in it, as large as in the whole', () => {
  addWater(new T.PlaneGeometry(6, 20).rotateX(-Math.PI / 2), new T.Matrix4().makeTranslation(0, 0, -600))
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(60, 1.6, 0.1, 1000),
    pools = poolPictures(scene),
    asked = []
  for (let i = 0; i < 60; i++) {
    eye.position.set(6 + 0.02 * i, 1.6, -594)
    eye.lookAt(0.02 * i, 0, -600)
    eye.updateMatrixWorld()
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    )
    pools.step({
      renderer,
      scene,
      eye,
      frustum,
      light: 'day',
      still: false,
      busy: false,
      full: false,
      hidden: () => false,
      plant: (_eye, view, forPool) => forPool === 'mirror' && asked.push(view.clone()),
    })
  }
  const strips = asked.slice(0, 4)
  assert.equal(strips.length, 4)
  // How far it opens to the sides, and from top to bottom.
  const opens = ({ planes }, a) => Math.PI - planes[a].normal.angleTo(planes[a + 1].normal)
  const wide = strips.map((s) => opens(s, 0))
  assert(Math.max(...wide) < 0.6, `${wide}`)
  for (const s of strips) assert(Math.abs(opens(s, 2) - Math.PI / 3) < 1e-3)
  // Whatever one of them leaves out at its edge the next one has.
  for (let i = 1; i < 4; i++) {
    const [right, left] = [strips[i - 1].planes[0], strips[i].planes[1]]
    assert(right.normal.clone().add(left.normal).length() < 1e-3)
  }
})

test('Whoever turns away and back finds the whole mirror again in the first picture', () => {
  const at = new T.Vector3(0, 0, -900)
  addWater(new T.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), new T.Matrix4().setPosition(at))
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(60, 1.6, 0.1, 1000),
    pools = poolPictures(scene)
  const { mirrorShown, mirrorPart, mirrorProject } = aroundUniforms
  const { pool } = pools.pools
    .map((pool) => ({ pool, away: pool.spot.distanceTo(at) }))
    .reduce((a, b) => (b.away < a.away ? b : a))
  const inside = (m, x, z) => {
    const p = new T.Vector4(x, pool.level, z, 1).applyMatrix4(m)
    return p.w > 0 && Math.abs(p.x) <= p.w && Math.abs(p.y) <= p.w
  }
  // The share of the water in view that a true mirror shows.
  const shown = (clip) => {
    let all = 0,
      got = 0
    for (let x = -5.9; x < 6; x += 0.4)
      for (let z = -905.9; z < -894; z += 0.4) {
        if (!inside(clip, x, z)) continue
        all++
        got += mirrorPart.value.some(({ z: w }, i) => w && inside(mirrorProject.value[i], x, z))
      }
    return all ? got / all : 1
  }
  const look = (turn, on = 0) => {
    eye.position.set(on, 1.62, -892)
    eye.rotation.set(-0.15, turn, 0, 'YXZ')
    eye.updateMatrixWorld()
    const clip = new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
    pools.step({
      renderer,
      scene,
      eye,
      frustum: new T.Frustum().setFromProjectionMatrix(clip),
      light: 'day',
      still: false,
      busy: false,
      full: false,
      hidden: () => false,
      plant() {},
    })
    return shown(clip)
  }
  for (let i = 0; i < 400; i++) look(0)
  assert.equal(mirrorShown.value, 1)
  assert.equal(look(0), 1)
  for (const [end, frames, rest, on] of [
    [1.3, 40, 60, 0],
    [-1.1, 90, 0, 0],
    [2.6, 30, 10, 0],
    [0.7, 60, 80, 0.004],
  ]) {
    for (let i = 1; i <= frames; i++) look((end * i) / frames, on * i)
    for (let i = 0; i < rest; i++) look(end, on * frames)
    let least = 1
    for (let i = frames; i >= 0; i--) {
      const share = look((end * i) / frames, on * frames)
      if (i < frames / 3) least = Math.min(least, share)
    }
    assert(least > 0.8, `${least} after a turn by ${end}`)
    assert.equal(mirrorShown.value, 1)
    for (let i = 0; i < 400; i++) look(0, on * frames)
  }
})

test('Not even a glance away costs a wide pool the mirror of what one looked at', () => {
  const at = new T.Vector3(0, 0, -960)
  addWater(new T.PlaneGeometry(30, 12).rotateX(-Math.PI / 2), new T.Matrix4().setPosition(at))
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(60, 1.6, 0.1, 1000),
    pools = poolPictures(scene)
  const { mirrorShown, mirrorPart, mirrorProject } = aroundUniforms
  const { pool } = pools.pools
    .map((pool) => ({ pool, away: pool.spot.distanceTo(at) }))
    .reduce((a, b) => (b.away < a.away ? b : a))
  const inside = (m, x, z) => {
    const p = new T.Vector4(x, pool.level, z, 1).applyMatrix4(m)
    return p.w > 0 && Math.abs(p.x) <= p.w && Math.abs(p.y) <= p.w
  }
  // The share of the water in view that a true mirror shows.
  const shown = (clip) => {
    let all = 0,
      got = 0
    for (let x = -14.9; x < 15; x += 0.4)
      for (let z = -965.9; z < -954; z += 0.4) {
        if (!inside(clip, x, z)) continue
        all++
        got += mirrorPart.value.some(({ z: w }, i) => w && inside(mirrorProject.value[i], x, z))
      }
    return all ? got / all : 1
  }
  const look = (turn, on = 0) => {
    eye.position.set(on, 1.62, -952)
    eye.rotation.set(-0.15, turn, 0, 'YXZ')
    eye.updateMatrixWorld()
    const clip = new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
    pools.step({
      renderer,
      scene,
      eye,
      frustum: new T.Frustum().setFromProjectionMatrix(clip),
      light: 'day',
      still: false,
      busy: false,
      full: false,
      hidden: () => false,
      plant() {},
    })
    return shown(clip)
  }
  for (let i = 0; i < 400; i++) look(0)
  assert.equal(mirrorShown.value, 1)
  assert.equal(look(0), 1)
  for (const end of [0.6, 0.9, 1.5, -0.7, -1.2, 2.2])
    for (const frames of [15, 40])
      for (const rest of [0, 25, 60]) {
        for (let i = 1; i <= frames; i++) look((end * i) / frames)
        for (let i = 0; i < rest; i++) look(end)
        for (let i = frames; i > 0; i--) look((end * i) / frames)
        let least = 1
        for (let i = 0; i < 30; i++) least = Math.min(least, look(0))
        assert(least > 0.9, `${least} after ${frames} frames to ${end} and ${rest} there`)
        for (let i = 0; i < 400; i++) look(0)
      }
})

test('Whoever glances aside while walking on has the mirror back within a few frames', () => {
  const at = new T.Vector3(0, 0, -1020)
  addWater(new T.PlaneGeometry(30, 12).rotateX(-Math.PI / 2), new T.Matrix4().setPosition(at))
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(60, 1.6, 0.1, 1000),
    pools = poolPictures(scene)
  const { mirrorShown, mirrorPart, mirrorProject } = aroundUniforms
  const { pool } = pools.pools
    .map((pool) => ({ pool, away: pool.spot.distanceTo(at) }))
    .reduce((a, b) => (b.away < a.away ? b : a))
  const inside = (m, x, z) => {
    const p = new T.Vector4(x, pool.level, z, 1).applyMatrix4(m)
    return p.w > 0 && Math.abs(p.x) <= p.w && Math.abs(p.y) <= p.w
  }
  // The share of the water in view that a true mirror shows.
  const shown = (clip) => {
    let all = 0,
      got = 0
    for (let x = -14.9; x < 15; x += 0.4)
      for (let z = -1025.9; z < -1014; z += 0.4) {
        if (!inside(clip, x, z)) continue
        all++
        got += mirrorPart.value.some(({ z: w }, i) => w && inside(mirrorProject.value[i], x, z))
      }
    return all ? got / all : 1
  }
  const look = (turn, on = 0) => {
    eye.position.set(on, 1.62, -1012)
    eye.rotation.set(-0.15, turn, 0, 'YXZ')
    eye.updateMatrixWorld()
    const clip = new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
    pools.step({
      renderer,
      scene,
      eye,
      frustum: new T.Frustum().setFromProjectionMatrix(clip),
      light: 'day',
      still: false,
      busy: false,
      full: false,
      hidden: () => false,
      plant() {},
    })
    return shown(clip)
  }
  for (let i = 0; i < 400; i++) look(0)
  assert.equal(mirrorShown.value, 1)
  assert.equal(look(0), 1)
  let lost = 0,
    ways = 0
  for (const speed of [0.015, 0.025])
    for (const end of [0.8, 1.5, -0.8, -1.5])
      for (const [frames, rest] of [
        [15, 0],
        [15, 40],
        [30, 15],
      ]) {
        let on = -5
        for (let i = 0; i < 300; i++) look(0, on)
        for (let i = 0; i < 40; i++) look(0, (on += speed))
        for (let i = 1; i <= frames; i++) look((end * i) / frames, (on += speed))
        for (let i = 0; i < rest; i++) look(end, (on += speed))
        for (let i = frames; i > -40; i--)
          lost += 1 - look((end * Math.max(0, i)) / frames, (on += speed)) * mirrorShown.value
        ways++
      }
  // 6 frames before a strip came with every frame.
  assert(lost / ways < 2, `${lost / ways} frames without it`)
})

test('After a leap the water shows the plain sky, and its own mirror a few frames later', () => {
  const at = new T.Vector3(0, 0, -1080)
  addWater(new T.PlaneGeometry(30, 12).rotateX(-Math.PI / 2), new T.Matrix4().setPosition(at))
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(60, 1.6, 0.1, 1000),
    pools = poolPictures(scene)
  const { mirrorShown, mirrorPart, mirrorProject, aroundFrom } = aroundUniforms
  const { pool } = pools.pools
    .map((pool) => ({ pool, away: pool.spot.distanceTo(at) }))
    .reduce((a, b) => (b.away < a.away ? b : a))
  const inside = (m, x, z) => {
    const p = new T.Vector4(x, pool.level, z, 1).applyMatrix4(m)
    return p.w > 0 && Math.abs(p.x) <= p.w && Math.abs(p.y) <= p.w
  }
  // The share of the water in view that a true mirror shows.
  const shown = (clip) => {
    let all = 0,
      got = 0
    for (let x = -14.9; x < 15; x += 0.4)
      for (let z = -1085.9; z < -1074; z += 0.4) {
        if (!inside(clip, x, z)) continue
        all++
        got += mirrorPart.value.some(({ z: w }, i) => w && inside(mirrorProject.value[i], x, z))
      }
    return all ? got / all : 1
  }
  const look = (turn, on = 0, landing = false, far = 0) => {
    eye.position.set(on, 1.62, -1072 + far)
    eye.rotation.set(-0.15, turn, 0, 'YXZ')
    eye.updateMatrixWorld()
    const clip = new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
    pools.step({
      renderer,
      scene,
      eye,
      frustum: new T.Frustum().setFromProjectionMatrix(clip),
      light: 'day',
      still: false,
      busy: false,
      landing,
      full: false,
      hidden: () => false,
      plant() {},
    })
    return shown(clip)
  }
  // How much of the round picture shows at the seat of this pool.
  const round = () =>
    Math.max(...aroundFrom.value.map((v) => (Math.hypot(v.x, v.z + 1080) < 9 ? v.w : 0)))
  for (let i = 0; i < 400; i++) look(0)
  assert.equal(round(), 1)
  for (const [turn, on, landing] of [
    [0, 0, 90],
    [0.5, -4, 30],
    [-0.5, 5, 0],
  ]) {
    // From another place at the same pool, and from far away.
    for (const [side, far] of [
      [on > 0 ? -6 : 6, 0],
      [0, 500],
    ]) {
      for (let i = 0; i < 100; i++) look(turn, side, false, far)
      let first = Infinity
      for (let i = 0; i < landing + 60; i++) {
        const share = look(turn, on, i < landing)
        const own = share * mirrorShown.value
        if (own < 0.9) assert(i < 11 && round() * (1 - mirrorShown.value) < 0.05, `${own} after ${i}`)
        else first = Math.min(first, i)
        if (i > first) assert(own > 0.9, `the mirror goes again after ${i}`)
      }
      assert(first < 11, `${first} frames without a mirror`)
      for (let i = 0; i < 300; i++) look(turn, on)
      assert.equal(mirrorShown.value, 1)
    }
  }
})
