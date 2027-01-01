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
  getCurrentViewport() {},
  setRenderTarget() {},
  render() {},
  clear() {},
}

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

test('Whoever turns away and back finds the whole mirror again in the first picture', () => {
  const at = new T.Vector3(0, 0, -900)
  addWater(new T.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), new T.Matrix4().setPosition(at))
  const scene = new T.Scene(),
    eye = new T.PerspectiveCamera(60, 1.6, 0.1, 1000),
    pools = poolPictures(scene)
  const { mirrorShown } = aroundUniforms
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
        got += pools.kept().some(({ project }) => inside(project, x, z))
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
      busy: false,
      full: false,
      hidden: () => false,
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
    assert(least > 0.86, `${least} after a turn by ${end}`)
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
  const { mirrorShown } = aroundUniforms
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
        got += pools.kept().some(({ project }) => inside(project, x, z))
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
      busy: false,
      full: false,
      hidden: () => false,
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
  const { mirrorShown } = aroundUniforms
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
        got += pools.kept().some(({ project }) => inside(project, x, z))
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
      busy: false,
      full: false,
      hidden: () => false,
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

test('The first mirror of all is a tiny one that is drawn before anybody comes', () => {
  addWater(new T.PlaneGeometry(9, 5).rotateX(-Math.PI / 2), new T.Matrix4().setPosition(0, 0, -3080))
  const scene = new T.Scene(),
    pools = poolPictures(scene)
  let onto
  const drawn = []
  const card = {
    ...renderer,
    setRenderTarget: (target) => (onto = target),
    render: (what) => what === scene && drawn.push([onto.width, onto.height]),
  }
  pools.ready(card)
  pools.ready(card)
  assert.deepEqual(drawn, [[2, 2]])
})
