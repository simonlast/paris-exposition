import assert from 'node:assert/strict'
import test from 'node:test'
import { gzipSync } from 'node:zlib'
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

test('A reader that asks for a late shape waits for its head and never gets zeros', async (t) => {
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
  // It is fetched in the line, and goes on before what a new place needs after a leap.
  const asked = []
  let send
  t.mock.method(globalThis, 'fetch', (url, { signal }) => {
    asked.push(url)
    return new Promise((done, failed) => {
      if (url === 'file:///half') send = done
      signal.addEventListener('abort', () => failed(signal.reason))
    })
  })
  tell({ half: 'file:///half' })
  await soon()
  assert.deepEqual(asked, ['file:///half'])
  const { port1, port2 } = new MessageChannel()
  tell({ port: port1 })
  tell({ leap: true })
  for (let i = 0; i < 20; i++)
    port2.postMessage({ ask: i, url: `file:///of the place ${i}`, by: 1000, span: [0, 1e6] })
  await soon()
  // Had the leap put it behind them, it would have broken off.
  assert.equal(asked.filter((url) => url === 'file:///half').length, 1)
  const before = asked.length
  send(new Response(gzipSync(half)))
  for (let i = 0; i < 20; i++) port2.postMessage({ drop: i })
  await soon()
  port1.close()
  await soon()
  assert.ok(before < 6, `${before} at once`)
  const whole = await openLibrary(async () => opened(first))
  const { head } = whole.at(late)
  assert.ok(Buffer.from(got.get(1)).equals(Buffer.from(head.buffer)))
})
