import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

globalThis.location = { search: '?core=new' }
const { nursery, raiseNear } = await import('../src/plants/bedding.ts')
delete globalThis.location

// How many times over the leaves of a plant would cover the disc of its ball, and how far their colours
// lie apart, as a share of the mean one.
function lookOf(g) {
  g.computeBoundingSphere()
  const { position, tone } = g.attributes
  const at = g.index.array
  const mean = [0, 0, 0]
  let area = 0,
    square = 0
  for (let i = 0; i < at.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((j) => position.getComponent(at[i + k], j)))
    const u = a.map((v, j) => b[j] - v),
      w = a.map((v, j) => c[j] - v)
    const own =
      Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2
    area += own
    for (let j = 0; j < 3; j++) {
      const v = tone.getComponent(at[i], j)
      mean[j] += own * v
      square += own * v * v
    }
  }
  const middle = Math.hypot(...mean) / area
  return {
    cover: area / (Math.PI * g.boundingSphere.radius ** 2),
    apart: Math.sqrt(Math.max(0, square / area - middle ** 2)) / middle,
  }
}
const kept = JSON.parse(readFileSync(new URL('../src/plants/thickPlants.json', import.meta.url), 'utf8'))

test('Only plants whose leaves lie thick and are much alike are drawn more roughly in motion', () => {
  const kinds = [...new Set(nursery.map(({ kind }) => kind))]
  const thick = kinds
    // Their steps are not measured, as the shader moves them.
    .filter((kind) => kind !== 'sward' && kind !== 'rough')
    .filter((kind) => {
      const { cover, apart } = lookOf(raiseNear(kind, 0))
      return cover >= 0.5 && apart <= 0.25
    })
    .sort()
  assert.deepEqual(kept, thick, JSON.stringify(thick))
  // The court's bedding is, and the blades in Moser's paving and the flowers beside it are not.
  for (const kind of ['darkSprig', 'feather', 'plumleaf']) assert.ok(kept.includes(kind), kind)
  for (const kind of ['jointGrass', 'marigold']) assert.ok(!kept.includes(kind), kind)
})
