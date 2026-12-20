import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { matches } from '../src/matches.ts'
import { groundHeight, pomoneSteps, rad } from '../src/model.ts'
import { pomoneGarden } from '../src/pomoneGarden.ts'
import { flush } from '../src/kit.ts'

test('A45587S · Pomone garden nosings and urns register with the full 2560 × 1900 plate', () => {
  const m = matches.find((m) => m.id === 'A45587S')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.updateMatrixWorld()
  function project(point) {
    const p = point.clone().project(camera)
    return new T.Vector2(1280 * (1 + p.x), 950 * (1 - p.y))
  }

  // Read the built instances, independent of batching and placement order.
  const { width, center, foot, tread } = pomoneSteps
  const meshes = [],
    slabs = [],
    urns = []
  pomoneGarden()
  flush({ add: (...items) => meshes.push(...items) }, null)
  for (const mesh of meshes) {
    const g = mesh.geometry
    g.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      const matrix = new T.Matrix4()
      mesh.getMatrixAt(i, matrix)
      const box = g.boundingBox.clone().applyMatrix4(matrix)
      const { min, max } = box
      if (g instanceof T.LatheGeometry) {
        const centre = box.getCenter(new T.Vector3())
        const pos = g.attributes.position
        const xs = Array.from(
          { length: pos.count },
          (_, j) => project(new T.Vector3().fromBufferAttribute(pos, j).applyMatrix4(matrix)).x,
        )
        const span = Math.max(...xs) - Math.min(...xs)
        urns.push({ span, ends: [project(centre.setY(min.y)), project(centre.setY(max.y))] })
      }
      if (g instanceof T.BoxGeometry && Math.abs(max.z - min.z - width) < 0.04) slabs.push(box)
    }
  }
  assert.equal(urns.length, 3)
  urns.sort((a, b) => a.ends[0].x - b.ends[0].x)
  // Widest visible part of each vessel. The railing covers part of the first.
  for (const [i, width] of [116, 156, 234].entries())
    assert.ok(Math.abs(urns[i].span / width - 1) < 0.15, 'urn width ' + urns[i].span)

  // Bright bands averaged over x = 1645…1655, bottom to top. Compare the
  // upper front edge whether a step is solid or has a separate cap.
  const rows = [1686.5, 1655, 1625.5, 1599.5, 1568]
  const edges = rows.map((row, i) => {
    const x = foot + (i + 0.5) * tread
    const stack = slabs
      .filter(({ min, max }) => Math.abs((min.x + max.x) / 2 - x) < 0.02)
      .sort((a, b) => a.max.y - b.max.y)
    const step = stack.at(-1)
    assert.ok(step && Math.abs(step.max.y - groundHeight(x, center)) < 0.001, 'missing tread ' + (i + 1))
    assert.ok(Math.abs(stack[0].min.y) < 0.001, 'missing riser ' + (i + 1))
    const { min, max } = step
    assert.ok(Math.abs(max.x - min.x - tread) < 0.04)
    const a = project(new T.Vector3(min.x, max.y, min.z))
    const b = project(new T.Vector3(min.x, max.y, max.z))
    assert.ok(a.x < 1650 && b.x > 1650)
    const y = a.y + ((b.y - a.y) * (1650 - a.x)) / (b.x - a.x)
    assert.ok(Math.abs(y - row) < 16, `step ${i + 1} projected to row ${y.toFixed(1)}`)
    return [a, b]
  })

  // Endpoints of the lowest and highest lips, then the centres of each
  // vessel's foot and rim. These hand picks include partially obscured ends.
  const marks = [
    [1350, 1642],
    [1824, 1718],
    [1510, 1562],
    [1982, 1606],
    [1378, 1517],
    [1378, 1363],
    [1598, 1530],
    [1598, 1347],
    [2183, 1568],
    [2183, 1310],
  ]
  const points = [...edges[0], ...edges.at(-1), ...urns.flatMap((urn) => urn.ends)]
  const errors = points.map((p, i) => p.distanceTo(new T.Vector2(...marks[i])))
  const rms = Math.sqrt(errors.reduce((s, e) => s + e * e, 0) / errors.length)
  const max = Math.max(...errors)
  console.log('A45587S garden RMS', rms.toFixed(1), 'px, max', max.toFixed(1), 'px')
  // A local fit should stay within one tread interval on average.
  // Allow 1.5% of the width for a single obscured corner.
  assert.ok(rms < 2560 * 0.01 && max < 2560 * 0.015, errors.join(', '))
})
