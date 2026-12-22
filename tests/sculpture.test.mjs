import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { decodeCast } from '../src/sculpture.ts'
import { sites, stuffs } from '../src/sculptureSites.ts'
import { polishPlan, size } from '../src/cours/plan.ts'
const read = (name) => {
  const b = readFileSync('public/sculpture/' + name + '.bin')
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
}
test('Each statue has its files, stands on its foot and closes', () => {
  for (const { cast, stuff } of sites) {
    assert.ok(stuffs[stuff])
    for (const map of ['normal', 'shade']) assert.ok(existsSync(`public/sculpture/${cast}-${map}.webp`))
    const { near, far } = decodeCast(read(cast), cast)
    for (const g of [near, far]) {
      const p = g.attributes.position
      assert.ok(g.index.array.every((i) => i < p.count))
      g.computeBoundingBox()
      const { min, max } = g.boundingBox
      const metres = g.userData.unit
      assert.ok(Math.abs(min.y * metres) < 0.02, cast + ' floats')
      assert.ok((max.y - min.y) * metres < 8)
    }
    assert.ok(near.index.count / 3 <= 40000 && far.index.count / 3 <= 7000)
  }
})
test('A damaged statue file is refused', () => {
  const data = read(sites[0].cast)
  assert.throws(() => decodeCast(data.slice(0, 5000)), /Short|Trailing|offset|length/)
  assert.throws(() => decodeCast(new ArrayBuffer(64)), /Invalid/)
})

test('the marble of the Polish court stands on its block', () => {
  const plot = JSON.parse(readFileSync(new URL('../src/places.json', import.meta.url))).find(
    (p) => p.ref === '66',
  )
  const turn = (plot.rot * Math.PI) / 180,
    out = -polishPlan.statue * size.poland - plot.w / 2,
    across = 0.61 * size.poland
  const site = sites.find((s) => s.cast === 'kuna-rytm')
  const x = plot.x + out * Math.cos(turn) - across * Math.sin(turn),
    z = plot.z + out * Math.sin(turn) + across * Math.cos(turn)
  assert.ok(
    Math.hypot(site.x - x, site.z - z) < 0.1,
    `${site.x}, ${site.z} is not on the block at ${x}, ${z}`,
  )
  assert.equal(site.scale, size.poland)
})
