import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { halved } from '../../src/marquetry/halves.ts'
import { layOut, markOf, opened, openLibrary } from '../../src/marquetry/library.ts'
import { prepare } from '../../src/marquetry/ready.ts'
import { cutShape } from '../../src/marquetry/shape.ts'

const jobs = [1, 9].map((r) => prepare(new T.IcosahedronGeometry(r, 24)).job)
const cuts = await Promise.all(jobs.map((job) => cutShape(job)))
const marks = jobs.map(markOf)
const laid = layOut(
  jobs.map((_, i) => ({ mark: marks[i], cut: cuts[i], at: [40 * i, 0, 0], scale: 1 })),
  60000,
)
const first = new Uint8Array(Buffer.concat(laid.files[0]))
const soon = () => new Promise((done) => setTimeout(done, 30))

test('A reader that asks for a late shape waits for its head and never gets zeros', async () => {
  globalThis.self = { postMessage() {} }
  await import('../../src/marquetry/library.worker.ts')
  const tell = (data) => self.onmessage({ data })
  const got = new Map()
  const port = { postMessage: (order) => 'got' in order && got.set(order.got, order.bytes) }
  const [near, late] = marks.map((mark) => laid.where(mark))
  const { early, late: half } = halved(first, new Set([late[0]]))
  tell({ files: laid.files.map((_, i) => `file:///${i}`), readers: [port] })
  tell({ first: early })
  port.onmessage({ data: { need: 0, head: near } })
  port.onmessage({ data: { need: 1, head: late } })
  await soon()
  assert.deepEqual([...got.keys()], [0])
  tell({ half })
  await soon()
  const whole = await openLibrary(async () => opened(first))
  const { head } = whole.at(late)
  assert.ok(Buffer.from(got.get(1)).equals(Buffer.from(head.buffer)))
})
