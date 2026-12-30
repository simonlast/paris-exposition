import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { edgeOf, round, way, widen, within } from '../src/app/moved.ts'
import { seenOf } from '../src/light/look.ts'
import { softer } from '../src/marquetry/joined.ts'

const view = (more) => ({ x: 0, y: 1.62, z: 0, yaw: 0, pitch: 0, ...more })

test('where one goes and turns is foreseen, also through north', () => {
  const goes = way()
  for (const k of [0, 1, 2, 3]) goes.was(view({ x: 0.1 * k, yaw: (356 + 2 * k) % 360 }), 10 * k)
  const v = goes.ahead(25)
  assert.ok(Math.abs(v.x - 0.55) < 1e-9)
  assert.ok(Math.abs(round(7, v.yaw)) < 1e-9)
  // Whoever stands is foreseen to stand.
  for (let k = 4; k < 8; k++) goes.was(view({ x: 5 }), 10 * k)
  assert.equal(goes.ahead(25).x, 5)
})
test('a leap is no way that goes on', () => {
  const goes = way()
  goes.was(view(), 0)
  assert.ok(!goes.leaps(view({ x: 15 })), 'a flight is none')
  assert.ok(goes.leaps(view({ x: 300 })))
  goes.was(view({ x: 300 }), 10)
  assert.ok(!goes.leaps(view({ x: 300 })), 'nor what comes after')
  assert.equal(goes.ahead(25).x, 300)
})
test('between two pictures all can be shown, and beyond only a little', () => {
  const before = view({ yaw: 350, x: 1 }),
    kept = view({ yaw: 10, x: 2 })
  const near = (a, b, most = 1e-9) => assert.ok(Math.abs(a - b) <= most, `${a} is not ${b}`)
  const between = within(view({ yaw: 0, x: 1.5 }), kept, before)
  near(round(0, between.yaw), 0)
  near(between.x, 1.5)
  // With one picture alone, or past the newest, hardly any more than was drawn beyond the edges.
  near(within(view({ yaw: 20, x: 2 }), kept, before).yaw, 10 + (0.02 * 180) / Math.PI)
  near(within(view({ yaw: 0, x: 2 }), kept).yaw, 10 - (0.02 * 180) / Math.PI)
  near(within(view({ yaw: 10, x: 2.03 }), kept).x, 2.03)
  near(within(view({ yaw: 10, x: 2.6 }), kept).x, 2.0648)
  assert.equal(within(view({ x: 200 }), kept).x, 2)
})
test('what is drawn beyond the edges makes no shape coarser', () => {
  // As the shapes are chosen: how far off one may be at a metre from the eye (`slopeFor` in joined.ts).
  const slope = (edge) => {
    const camera = new T.PerspectiveCamera(55, 1.5)
    widen(camera, { width: 3000 + 2 * edge, height: 2000 + 2 * edge }, edge)
    camera.updateProjectionMatrix()
    return softer.get(camera) / camera.projectionMatrix.elements[5]
  }
  assert.ok(Math.abs(slope(60) / slope(0) - 1) < 1e-9)
})
test('the picture lies on whole pixels of the page, or all of it would be a dot aside', () => {
  // As on a laptop, with 2 dots for a pixel, and on screens with 1, 1.25 and 1.5.
  for (const ratio of [1, 1.25, 1.5, 2, 3]) {
    const edge = edgeOf(1512 * ratio, ratio)
    assert.ok(edge >= 0.02 * 1512 * ratio && edge < 0.02 * 1512 * ratio + 8)
    assert.ok(Math.abs(edge / ratio - Math.round(edge / ratio)) < 1e-9, `${edge} at ${ratio}`)
  }
})
test('the eye opens only for what the window shows', () => {
  const near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${a} is not ${b}`))
  // 62 dots more at each edge of 3024 x 1964, as src/app/world.ts tells it.
  const [w, h] = [3024, 1964]
  const wider = new T.Vector4(-62 / w, -62 / h, (w + 124) / w, (h + 124) / h)
  near(seenOf(wider), [62 / (w + 124), 62 / (h + 124), 1 - 62 / (w + 124), 1 - 62 / (h + 124)])
  // A whole one, and a part of a photograph.
  near(seenOf(new T.Vector4(0, 0, 1, 1)), [0, 0, 1, 1])
  near(seenOf(new T.Vector4(0.2, 0.3, 0.5, 0.5)), [0, 0, 1, 1])
})
