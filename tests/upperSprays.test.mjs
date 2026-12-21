import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { treeTemplate } from '../src/treeTemplate.ts'

test('Descending upper forks distribute stationary sprays along the taper', () => {
  const {
    attributes: { position, uv, bend, fromStem },
  } = treeTemplate(1, [])
  const read = (i) => new T.Vector3().fromBufferAttribute(position, i)
  const wood = (i) => uv.getX(i) > 0.5 && uv.getY(i) < 0.5
  const ring = (i) =>
    read(i)
      .add(read(i + 1))
      .add(read(i + 2))
      .divideScalar(3)
  const roots = []
  for (let i = 0; i < position.count; ++i) {
    if (wood(i) || uv.getY(i) % 0.5 > 0.05 || uv.getX(i) % 0.5 > 0.1) continue
    roots.push({ i, p: read(i).lerp(read(i + 1), 0.5) })
  }
  const hits = []
  for (let i = 0; i < position.count; ++i) {
    if (!wood(i)) continue
    const start = i
    while (i + 1 < position.count && wood(i + 1)) i++
    if (i - start < 7) continue
    const arm = new T.Line3(ring(i - 7), ring(i - 3))
    if (arm.end.y < 6.65 || arm.end.y >= arm.start.y) continue
    const stations = []
    for (const { i: j, p } of roots) {
      const t = arm.closestPointToPointParameter(p, true)
      if (arm.at(t, new T.Vector3()).distanceTo(p) > 1e-5) continue
      for (const k of [j, j + 1]) {
        assert.equal(bend.getW(k), 0)
        for (const a of [bend, fromStem])
          assert.equal(new T.Vector3().fromBufferAttribute(a, k).lengthSq(), 0)
      }
      stations.push(t)
    }
    stations.sort((a, b) => a - b)
    assert.ok(stations[0] > 0.25 && stations.at(-1) > 0.9999)
    for (let k = 1; k < stations.length; ++k) assert.ok(stations[k] - stations[k - 1] > 0.12)

    hits.push(stations.length)
  }
  assert.deepEqual(hits.sort(), [2, 3, 4])
})
