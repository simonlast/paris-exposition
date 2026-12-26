import assert from 'node:assert/strict'
import { test } from 'node:test'
import { spareLine } from '../../src/marquetry/spare.ts'

/** A server that sends a piece whenever it is told to. */
function server() {
  const sent = []
  const bring = async (url, { signal }) => {
    let out
    const body = new ReadableStream({ start: (to) => void (out = to) })
    signal.addEventListener('abort', () => out.error(signal.reason))
    sent.push({ url, send: (n) => out.enqueue(new Uint8Array(n)), end: () => out.close() })
    return new Response(body, { status: 206 })
  }
  return { sent, bring }
}
const soon = () => new Promise((done) => setTimeout(done))

test('What can wait stops as soon as somebody needs the line, and what has come of it is kept', async () => {
  const { sent, bring } = server()
  let time = 1000
  const spare = spareLine(bring, () => time)
  assert.ok(spare.free())
  let came = 0
  const one = spare.part('a', {}, (bytes) => (came += bytes.length))
  await soon()
  sent[0].send(7)
  await soon()
  spare.take()
  assert.deepEqual(await one, { status: 206, stopped: true, whole: false })
  assert.equal(came, 7)
  assert.ok(!spare.free())
  spare.take()
  spare.give()
  spare.give()
  assert.ok(!spare.free(), 'they may ask again in a moment')
  time += 200
  assert.ok(spare.free())
  spare.hold(true)
  assert.ok(!spare.free())
  spare.hold(false)
  const other = spare.part('b', {}, () => {})
  await soon()
  sent[1].send(3)
  sent[1].end()
  assert.deepEqual(await other, { status: 206, stopped: false, whole: true })
})
