import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { gzipSync } from 'node:zlib'
import * as T from 'three'
import { rounded } from '../src/marquetry/heads.ts'
import { layOut, markOf } from '../src/marquetry/library.ts'
import { cutShape, jobOf } from '../src/marquetry/shape.ts'
import { sheetOf } from '../src/marquetry/sheet.ts'
import { cutBefore, listOf } from '../tools/cutBefore.mjs'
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
test('What another machine has cut comes back byte for byte and is not cut again', async () => {
  const jobs = [job(1), job(2)]
  const [here, there] = ['here', 'there'].map((name) => join(store, '..', `${name}-${process.pid}`))
  after(() => [here, there].forEach((folder) => rmSync(folder, { recursive: true, force: true })))
  const first = bench({ store: here })
  const cuts = await Promise.all(jobs.map(first.cut))
  await first.end()
  const { files, where } = layOut(
    jobs.map((one, i) => ({
      mark: markOf(one),
      cut: first.read(cuts[i].mark),
      at: [40 * i, 0, 0],
      scale: 1,
    })),
    60000,
  )
  const names = files.map((_, i) => `${i}.bin`)
  // The third is one that stays whole.
  const list = listOf(names, [
    ...jobs.map((one, i) => [cuts[i].mark, where(markOf(one))]),
    ['whole', []],
  ])
  const get = async (name) =>
    name === 'cuts.json' ? JSON.stringify(list) : gzipSync(Buffer.concat(files[names.indexOf(name)]))
  const before = await cutBefore(get, there)
  // Only the heads are rounded (heads.ts), and rounding them again changes nothing.
  const kept = ({ head, body }) => ({ head: rounded(head), body })
  for (const { mark } of cuts) {
    const { cut } = await before.read(mark)
    assert.deepEqual(cut, kept(first.read(mark)))
    assert.deepEqual(kept(cut), cut)
  }
  assert.deepEqual(await before.read('whole'), { cut: undefined })
  assert.equal(await before.read('toString'), undefined)

  // A bench without a hand could cut nothing itself.
  const second = bench({ store: join(there, 'store'), hands: 0, before })
  assert.equal((await second.cut(jobs[0])).mark, cuts[0].mark)
  assert.deepEqual(second.read(cuts[0].mark), kept(first.read(cuts[0].mark)))
  before.end()
})
