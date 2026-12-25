// Sample the same points on a pane as the eye turns around it. Avoid the
// bars and their reflected edges. A moving sky should change the patches
// even at a fixed eye, then reproduce the same image at the original time.
import assert from 'node:assert/strict'
import * as T from 'three'
import { groundHeight, rad, walkable } from '../src/world/model.ts'
import { diningField } from '../src/places/quays/diningField.ts'

export function paneRoute() {
  const target = new T.Vector3(33.119, 2.988, 117.881)
  const normal = new T.Vector3(...diningField.normal)
  const across = new T.Vector3(normal.z, 0, -normal.x)
  const camera = new T.PerspectiveCamera(55, 1280 / 950, 0.12, 2500)
  function pose(angle, radius) {
    const eye = target
      .clone()
      .addScaledVector(normal, radius * Math.cos(angle * rad))
      .addScaledVector(across, radius * Math.sin(angle * rad))
    assert.ok(walkable(eye.x, eye.z))
    eye.y = 1.62 + groundHeight(eye.x, eye.z)
    camera.position.copy(eye)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    const { x, y } = new T.Euler().setFromQuaternion(camera.quaternion, 'YXZ')
    const points = []
    for (const u of [-1.16, -0.39, 0.39, 1.16])
      for (const height of [2.4, 2.63, 2.8, 3.25, 3.72, 3.95]) {
        const p = target.clone().addScaledVector(across, u)
        p.y = height
        p.project(camera)
        assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y)) < 0.98)
        points.push([640 * (1 + p.x), 475 * (1 - p.y)])
      }
    return { view: { x: eye.x, y: 1.62, z: eye.z, yaw: -y / rad, pitch: x / rad }, points }
  }
  return {
    near: pose(0, 3.2),
    arc: Array.from({ length: 41 }, (_, i) => pose(-58 - 0.5 * i, 6)),
  }
}

export async function checkPane(page) {
  const stats = await page.evaluate(({ near, arc }) => {
    const { draw, read, luma } = window.paneTest
    function sample({ view, points }, time = 0) {
      draw(view, time)
      read.drawImage(document.querySelector('canvas'), 0, 0)
      const pixels = read.getImageData(0, 0, 1280, 950).data
      return points.map(([x, y]) => luma(pixels, x, y))
    }
    function delta(a, b) {
      return a.map((v, i) => Math.abs(v - b[i]))
    }
    const first = sample(near)
    const drift = delta(first, sample(near, 45000))
    const along = arc.map((p) => sample(p))
    const changes = along
      .slice(1)
      .flatMap((v, i) => delta(v, along[i]))
      .sort((a, b) => a - b)
    const micro = arc
      .filter((_, i) => i % 5 === 0)
      .flatMap((p, i) => {
        const view = { ...p.view, x: p.view.x + 0.0006 }
        return delta(along[5 * i], sample({ ...p, view }))
      })
    // The first arc moves the cached sun from cell 10 to cell 9.
    // Measure that handoff too, then demand an identical round trip
    // while the arc and the near pose share the same shadow texels.
    const settled = sample(near)
    const handoff = delta(first, settled)
    for (const p of arc) sample(p)
    const returned = delta(settled, sample(near))
    return {
      points: changes.length,
      step95: changes[Math.floor(0.95 * changes.length)],
      peak: Math.max(...changes),
      micro: Math.max(...micro),
      wind: drift.reduce((a, b) => a + b) / drift.length,
      handoff: Math.max(...handoff),
      returned: Math.max(...returned),
    }
  }, paneRoute())
  console.log('Dining reflection', stats)
  assert.ok(stats.handoff < 1, 'Visible jump across cached shadow regions')
  assert.equal(stats.returned, 0)
  assert.ok(stats.wind > 0.3, 'Sky did not move in glass')
  assert.ok(stats.micro < 4, 'Unstable submillimetre reflection')
  assert.ok(stats.step95 < 8 && stats.peak < 22, 'Sharp brightness transition on grazing arc')
}
