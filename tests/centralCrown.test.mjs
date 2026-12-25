import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { arcProfile, archRelief } from '../src/places/bridge/galleryOrnament.ts'
import { matches } from '../src/archive/matches.ts'
import { deck, groundHeight, portals, westAxis, rad } from '../src/world/model.ts'

const opening = portals.central
const rim = arcProfile(opening, -0.215)

// Compare the light line to the chord between its peaks. This includes the
// perspective slant of the chord in 751. Neither camera is refitted here.
for (const [id, width, height, span, sag] of [
  ['751', 8470, 6167, 160, 60],
  ['A73764X', 2560, 1899, 108, 14],
]) {
  test(id + ' · projected span and dip of the central portal', () => {
    const m = matches.find((q) => q.id === id)
    const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
    camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
    camera.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
    camera.projectionMatrix.elements[9] = m.shift * 2
    camera.updateMatrixWorld()
    function project({ x, y }, plane = -14.064) {
      const p = new T.Vector3(plane, y + deck(0, westAxis), x + westAxis).project(camera)
      return new T.Vector2((width * (1 + p.x)) / 2, (height * (1 - p.y)) / 2)
    }
    const peak = (side) => rim.filter((p) => side * p.x > 0).reduce((a, b) => (a.y > b.y ? a : b))
    const a = project(peak(-1)),
      b = project(peak(1))
    const c = project(rim.find((p) => p.x === 0))
    const chord = a.y + ((b.y - a.y) * (c.x - a.x)) / (b.x - a.x)
    const dip = c.y - chord
    assert.ok(Math.abs(b.x - a.x - span) < span * 0.08)
    assert.ok(Math.abs(dip - sag) < sag * 0.2)
    if (id === 'A73764X') {
      const soffit = project({ x: 0, y: opening.high }, -14)
      assert.ok(Math.abs(soffit.y - c.y - 23) < 7)
    }
    console.log(
      id,
      'crown span and dip (px)',
      (b.x - a.x).toFixed(1),
      dip.toFixed(1),
      'centre',
      Math.round(c.x),
      Math.round(c.y),
    )
  })
}

test('Both shoulders dip between the crown and the intermediate turn, with continuous relief', () => {
  for (let i = 1; i < rim.length; i++) assert.ok(rim[i].x > rim[i - 1].x)
  function at(x) {
    const i = rim.findIndex((p) => p.x > x)
    const a = rim[i - 1],
      b = rim[i]
    return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x)
  }
  for (const side of [-1, 1]) {
    const h = (x) => at(side * x)
    // In the night views the curved slope flattens before the next shoulder.
    assert.ok((h(2.4) + h(5.5)) / 2 - h(3.95) > 0.3)
    assert.ok(h(5.5) - h(6) > h(5) - h(5.5) + 0.16)
  }
  let previous
  for (let i = 0; i < 7; i++) {
    const g = archRelief(opening, rim, i)
    const { position, normal } = g.attributes
    const w = g.parameters.widthSegments
    for (let j = 0; j < position.count; j++) assert.ok(normal.getZ(j) > 0)
    // The jamb ends below the spring, so the two end grids have different
    // heights. Their upper edge still has to meet the inclined field.
    const point = (j) => new T.Vector3().fromBufferAttribute(position, j)
    if (previous) assert.ok(previous.distanceTo(point(0)) < 1e-5)
    previous = point(w)
  }
})
