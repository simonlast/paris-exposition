import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { nursery, raisePlants } from '../src/plants/bedding.ts'

// A leaf whose triangles face away from its normals is lit from below and
// coloured like an underside, however good its shape is.
test('Bedding · leaves and petals face the way they are lit', () => {
  const plants = raisePlants()
  nursery.forEach(({ kind, form, level }, i) => {
    if (form) return
    const { position, normal, data } = plants[i].attributes
    const index = plants[i].index.array
    const at = (k) => new T.Vector3().fromBufferAttribute(position, k)
    let all = 0,
      wrong = 0
    for (let t = 0; t < index.length; t += 3) {
      const corners = [...index.subarray(t, t + 3)]
      // Stems and grass are shaded alike on both sides.
      const part = Math.round(data.array[4 * corners[0] + 2] / 32)
      if (part === 2 || part === 4) continue
      const [a, b, c] = corners.map(at)
      const face = b.sub(a).cross(c.sub(a))
      const lit = new T.Vector3()
      for (const k of corners) lit.add(new T.Vector3().fromBufferAttribute(normal, k))
      all += face.length()
      if (face.dot(lit) < 0) wrong += face.length()
    }
    assert.ok(
      wrong <= 0.12 * all,
      `${kind}${level.name}: ${Math.round((100 * wrong) / all)}% faces away`,
    )
  })
})
