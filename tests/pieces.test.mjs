import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import * as T from 'three'
import { cutShape, jobOf } from '../src/marquetry/shape.ts'
import { sheetOf } from '../src/marquetry/sheet.ts'
import { cutAll } from '../tools/pieces.mjs'

const store = mkdtempSync(join(tmpdir(), 'pieces-'))
after(() => rmSync(store, { recursive: true }))
const job = (radius, scale = 1) => {
  const g = new T.TorusKnotGeometry(radius, 0.3, 200, 16)
  return jobOf(g, 0, g.index.count, scale, sheetOf(g).layout)
}

test('Shapes are cut as in the browser, each once, and kept until they change', async () => {
  const jobs = [job(1), job(2), job(1)]
  const first = await cutAll(jobs, { store })
  assert.deepEqual([first.kept, first.cut, first.failed.length], [0, 2, 0])
  assert.deepEqual(first.cuts[1], await cutShape(job(2)))
  assert.deepEqual(first.cuts[2], first.cuts[0])

  const again = await cutAll([...jobs, job(1, 3)], { store })
  assert.deepEqual([again.kept, again.cut], [2, 1])
  assert.deepEqual(again.cuts.slice(0, 3), first.cuts)
  assert.equal(readdirSync(store).length, 3)
})
test('A shape that cannot be cut stays whole and is not kept', async () => {
  const bad = job(4)
  bad.numbers[0] = { ...bad.numbers[0], array: bad.numbers[0].array.slice(0, -1) }
  const { cuts, failed } = await cutAll([bad], { store })
  assert.equal(cuts[0], undefined)
  assert.equal(failed[0].job, 0)
  assert.equal(readdirSync(store).length, 3)
})
