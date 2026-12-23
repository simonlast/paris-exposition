import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import * as T from 'three'
import { cutShape, jobOf } from '../src/marquetry/shape.ts'
import { sheetOf } from '../src/marquetry/sheet.ts'
import { bench } from '../tools/pieces.mjs'

const store = mkdtempSync(join(tmpdir(), 'pieces-'))
after(() => rmSync(store, { recursive: true }))
const job = (radius, scale = 1) => {
  const g = new T.TorusKnotGeometry(radius, 0.3, 200, 16)
  return jobOf(g, 0, g.index.count, scale, sheetOf(g).layout)
}

test('Shapes are cut as in the browser, each once, and kept until they change', async () => {
  // One worker takes one after the other.
  const first = bench({ store, hands: 1 })
  const [a, b, c] = await Promise.all([job(1), job(2), job(1)].map(first.cut))
  assert.deepEqual([a.kept, b.kept, c.kept], [false, false, true])
  assert.equal(a.mark, c.mark)
  assert.deepEqual(first.read(b.mark), await cutShape(job(2)))
  await first.end()

  const again = bench({ store })
  assert.deepEqual(await again.cut(job(1)), { mark: a.mark, kept: true })
  assert.equal((await again.cut(job(1, 3))).kept, false)
  assert.equal(readdirSync(store).length, 3)
  await again.end()
})
test('A shape that cannot be cut says so and is not kept', async () => {
  const bad = job(4)
  bad.numbers[0] = { ...bad.numbers[0], array: bad.numbers[0].array.slice(0, -1) }
  const { cut, end } = bench({ store })
  await assert.rejects(cut(bad))
  assert.equal(readdirSync(store).length, 3)
  await end()
})
