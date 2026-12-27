import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { herbstName } from '../src/places/bridge/shops/herbstName.ts'

test('Herbst capitals have closed faces, outward cuts and only bedded open edges', () => {
  const g = herbstName(),
    { position, normal } = g.attributes
  const edges = new Map()
  for (let i = 0; i < g.index.count; i += 3) {
    const p = [0, 1, 2].map((j) => new T.Vector3().fromBufferAttribute(position, g.index.getX(i + j)))
    const face = T.Triangle.getNormal(...p, new T.Vector3())
    for (const [j, a] of p.entries()) {
      const n = new T.Vector3().fromBufferAttribute(normal, g.index.getX(i + j))
      assert.ok(face.dot(n) > 0.5, 'Degenerate or inverted face at ' + i / 3)
      const b = p[(j + 1) % 3]
      if (a.z < 0 && b.z < 0) continue
      // The bevel shares positions with the front but has its own normals.
      const key = [a.toArray().join(), b.toArray().join()].sort().join('|')
      const from = a.toArray().join()
      if (!edges.has(key)) edges.set(key, new Set())
      const incident = edges.get(key)
      assert.ok(!incident.has(from), 'Repeated directed edge')
      incident.add(from)
    }
  }
  assert.ok(edges.size && [...edges.values()].every((incident) => incident.size === 2))
})
