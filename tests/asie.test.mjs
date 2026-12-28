import test from 'node:test'
import assert from 'node:assert/strict'

const { asiePavilion } = await import('../src/places/albert/asie.ts')
const { asie, beasts, beastHalf } = await import('../src/places/albert/asiePlan.ts')

// A panel that reaches past the end of its wall isn't cut at all, and its carving is buried.
test('both carved beasts of Indochina stand in sunk panels', () => {
  const plaster = asiePavilion().parts.get('plaster')
  const y = 8.8
  const depth = (z) => {
    let out = -Infinity
    for (let i = 0; i < plaster.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => plaster.p.slice(3 * (i + k), 3 * (i + k) + 3))
      const d = (b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1])
      if (Math.abs(d) < 1e-9) continue
      const s = ((z - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (y - a[1])) / d
      const t = ((b[2] - a[2]) * (y - a[1]) - (z - a[2]) * (b[1] - a[1])) / d
      if (s < 0 || t < 0 || s + t > 1) continue
      const x = a[0] + s * (b[0] - a[0]) + t * (c[0] - a[0]) - asie.front
      if (x < 0.15) out = Math.max(out, x)
    }
    return out
  }
  for (const side of ['north', 'south'])
    for (const k of [-0.95, 0, 0.95])
      assert.ok(depth(-beasts[side] + k * beastHalf[side]) < 0.01, `${side} at ${k}`)
})
