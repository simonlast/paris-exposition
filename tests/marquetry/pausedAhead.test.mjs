import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { layOut, markOf } from '../../src/marquetry/library.ts'
import { prepare } from '../../src/marquetry/ready.ts'
import { cutShape } from '../../src/marquetry/shape.ts'

const jobs = [1, 9].map((r) => prepare(new T.IcosahedronGeometry(r, 24)).job)
const cuts = await Promise.all(jobs.map((job) => cutShape(job)))
const laid = layOut(
  jobs.map((job, i) => ({ mark: markOf(job), cut: cuts[i], at: [40 * i, 0, 0], scale: 1 })),
  60000,
)
// As if every file but the first were packed in one block of four bytes.
const blocks = laid.files.map((_, i) => (i ? [4] : []))
const soon = (ms = 100) => new Promise((done) => setTimeout(done, ms))
test('While nobody looks at the page, nothing is fetched that nobody asked for', async () => {
  globalThis.self = { postMessage() {} }
  const asked = []
  globalThis.fetch = async (file) => {
    asked.push(file)
    await soon(10)
    return new Response(new Uint8Array(4))
  }
  await import('../../src/marquetry/library.worker.ts')
  const tell = (data) => self.onmessage({ data })
  tell({ files: laid.files.map((_, i) => `file:///${i}`), readers: [] })
  tell({ first: new Uint8Array(Buffer.concat(laid.begin(blocks))) })
  tell({ pause: true })
  tell({ ahead: 1e9 })
  await soon()
  assert.equal(asked.length, 0)
  tell({ pause: false })
  for (let i = 0; i < 50 && !asked.length; i++) await soon()
  assert.ok(asked.length > 0, 'it goes on once somebody looks again')
  tell({ pause: true })
})
