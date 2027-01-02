import assert from 'node:assert/strict'
import test from 'node:test'
import { gzipSync } from 'node:zlib'
import * as T from 'three'
import { blockSize, layOut, markOf } from '../../src/marquetry/library.ts'
import { readPieces } from '../../src/marquetry/file.ts'
import { prepare } from '../../src/marquetry/ready.ts'
import { cutShape } from '../../src/marquetry/shape.ts'

const jobs = [1, 3, 9].map((r) => prepare(new T.IcosahedronGeometry(r, 24)).job)
const cuts = await Promise.all(jobs.map((job) => cutShape(job)))
const marks = jobs.map(markOf)
const laid = layOut(
  jobs.map((_, i) => ({ mark: marks[i], cut: cuts[i], at: [40 * i, 0, 0], scale: 1 })),
  2 ** 18,
)
const blocks = laid.files.map((parts, i) => {
  const file = Buffer.concat(parts)
  return i
    ? Array.from({ length: Math.ceil(file.length / blockSize) }, (_, k) =>
        gzipSync(file.subarray(k * blockSize, (k + 1) * blockSize)),
      )
    : []
})
const packed = blocks.map((some) => Buffer.concat(some))
const soon = () => new Promise((done) => setTimeout(done, 20))

test('A step is read once all it needs is here, and what is missed most comes first also after a leap', async () => {
  const told = [],
    orders = []
  globalThis.self = { postMessage: (answer) => told.push(answer) }
  // A line on which only one answer comes at a time, when it is let through.
  const asked = []
  globalThis.fetch = async (url, { headers, signal }) => {
    const [from, to] = headers.Range.match(/\d+/g).map(Number)
    const one = { from, to, file: +url.slice(8), stopped: false }
    asked.push(one)
    const body = new ReadableStream({
      start(out) {
        one.send = () => (
          out.enqueue(new Uint8Array(packed[one.file].subarray(from, to + 1))),
          out.close(),
          (one.sent = true)
        )
        signal.addEventListener(
          'abort',
          () => one.sent || ((one.stopped = true), out.error(signal.reason)),
        )
      },
    })
    return new Response(body, { status: 206, headers: { 'Content-Length': to + 1 - from } })
  }
  await import('../../src/marquetry/library.worker.ts')
  const tell = (data) => self.onmessage({ data })
  const port = { postMessage: (order) => orders.push(order) }
  tell({ files: laid.files.map((_, i) => `file:///${i}`), readers: [port] })
  tell({
    first: new Uint8Array(
      Buffer.concat(laid.begin(blocks.map((some) => some.map(({ length }) => length)))),
    ),
  })
  const where = marks.map((mark) => laid.where(mark))
  const finest = cuts.map(({ head }) => readPieces(head).begin.length - 2)
  tell({ id: 0, shape: 0, where: where[0], step: finest[0], by: 1 })
  tell({ id: 1, shape: 1, where: where[1], step: finest[1], by: 5 })
  await soon()
  assert.ok(asked.length > 0)
  assert.ok(!orders.some((order) => 'read' in order), 'nobody reads what is not here')
  // Nobody wants the first any more, and its answer says so at once.
  tell({ id: 0, by: 0 })
  assert.deepEqual(told.at(-1), { id: 0, dropped: true })
  tell({ leap: true })
  const old = asked.length
  tell({ id: 2, shape: 2, where: where[2], step: finest[2], by: 5 })
  for (let i = 0; i < 400 && orders.filter((order) => 'read' in order).length < 2; i++) {
    await soon()
    asked.find((one) => !one.sent && !one.stopped)?.send()
  }
  const reads = orders.filter((order) => 'read' in order)
  assert.deepEqual(reads.map(({ read }) => read).sort(), [1, 2])
  // All that the reader asks for then is at hand.
  const before = asked.length
  const { file, from } = asked[old]
  let block = 0
  for (let at = 0; at < from; block++) at += blocks[file][block].length
  port.onmessage({ data: { need: 9, file, block } })
  await soon()
  assert.ok(orders.find((order) => order.got === 9).bytes)
  assert.equal(asked.length, before)
  // What nobody wanted any more comes last.
  for (let i = 0; i < 100 && asked.some((one) => !one.sent && !one.stopped); i++) {
    for (const one of asked) if (!one.sent && !one.stopped) one.send()
    await soon()
  }
})
