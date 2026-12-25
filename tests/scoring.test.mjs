import assert from 'node:assert/strict'
import { test } from 'node:test'
import survey from '../research/reviews/ronde-751-m18.json' with { type: 'json' }
import { fingerprint } from './reviewedRegion.mjs'
import { pose, compareMasks } from '../src/archive/scoring/metrics.ts'
import { silhouette } from '../src/archive/scoring/projection.ts'
import { casting, crop, landmarks, evidenceHeight } from '../src/archive/scoring/ronde.ts'

test('Pose diagnostics distinguish translation and articulation without moving the evidence', () => {
  const ref = [
    [2, 1],
    [5, 3],
    [6, 4],
  ].map((point, i) => ({ id: String(i), point, label: String(i) }))
  const model = [
    [32, 21],
    [35, 23],
    [76, 24],
  ]
  const result = pose(ref, model, 3)
  assert.deepEqual([result.dx, result.dy, result.hits, result.shiftedHits], [30, 20, 0, 2])
  assert.equal(result.rows[2].relative, 40)
  assert.deepEqual(model[2], [76, 24])
  assert.throws(() => pose(ref, [], 3))
})
test('Winding, clipping, false positives, empty shapes and contour tolerance', () => {
  const square = {
    points: [
      [1, 1],
      [6, 1],
      [6, 6],
      [1, 6],
    ],
    indices: [0, 1, 2, 3, 2, 0],
  }
  const clip = { w: 12, h: 10 }
  const mask = silhouette(square, clip)
  assert.equal(
    mask.reduce((x, y) => x + y),
    25,
  )
  const shifted = silhouette({ ...square, points: square.points.map(([x, y]) => [x + 1, y]) }, clip)
  const score = compareMasks(mask, shifted, 12, 10, 1)
  assert.equal(score.iou, 20 / 30)
  assert.equal(score.f1, 1)
  assert.ok(compareMasks(mask, shifted, 12, 10, 0).f1 < 1)
  const empty = new Uint8Array(120)
  assert.equal(compareMasks(mask, empty, 12, 10, 2).f1, 0)
  assert.throws(() => compareMasks(empty, empty, 12, 10, 0))
  assert.equal(
    silhouette(square, { w: 4, h: 3 }).reduce((x, y) => x + y),
    6,
  )
})
test('The independent reviews remain attached to the mesh and camera that were judged', () => {
  const projection = casting()
  // The ornamental lantern shares a mesh with the reviewed bronze below.
  // Include every triangle that can touch the source crop, including the base.
  assert.equal(
    fingerprint(projection, crop),
    survey.fingerprint,
    'Re-run the visual review before publishing scores for changed geometry',
  )
  assert.equal(new Set(survey.reviews.map((r) => r.reviewer)).size, 2)
  const result = pose(landmarks, projection.marks, Math.round(0.03 * evidenceHeight))
  assert.equal(result.rows.length, 11)
  assert.ok(
    result.rows.every(
      (p) => p.model[0] >= 0 && p.model[0] < crop.w && p.model[1] > 0 && p.model[1] < crop.h,
    ),
  )
  assert.ok(result.relative <= result.median)
})

test('SW cast agrees with Rol and the camera kept out of pose fitting', () => {
  const model = casting()
  const measured = pose(landmarks, model.marks, 16)
  assert.equal(measured.hits, 11)
  assert.ok(measured.median < 9)
  const independent = model.views.find((v) => v.id === 'F')
  assert.equal(independent.fit.hits, 10)
  assert.ok(independent.fit.median < 6.5)
  assert.equal(model.views.find((v) => v.id === 'E').role, 'Uncertain corner')
})

test('Review includes crossing triangles, their winding and the camera marks', () => {
  const rect = { w: 10, h: 10 }
  const m = {
    points: [
      [-5, 2],
      [12, 5],
      [12, 15],
      [15, 20],
      [30, 20],
    ],
    indices: [0, 1, 2, 2, 3, 4],
    marks: { a: [1, 3] },
  }
  const key = fingerprint(m, rect)
  m.points[4] = [20, 18]
  assert.equal(key, fingerprint(m, rect))
  m.indices = [0, 2, 1, 2, 3, 4]
  assert.notEqual(key, fingerprint(m, rect))
  m.indices = [0, 1, 2, 2, 3, 4]
  m.points[1][0] += 0.002
  assert.notEqual(key, fingerprint(m, rect))
  m.points[1][0] = 12
  m.marks.a[1] += 1
  assert.notEqual(key, fingerprint(m, rect))
})
