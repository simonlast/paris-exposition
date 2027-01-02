import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Dropped, letIn, lineAt, lineOf } from '../../src/marquetry/queue.ts'

const soon = () => new Promise((done) => setTimeout(done, 5))
const file = Uint8Array.from({ length: 4000 }, (_, i) => i * 7)

/** A server that sends only what it is told to. Each request tells what was asked and can be fed. */
function server(t, { parts = true } = {}) {
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, { headers, signal, cache }) => {
    const range = /^bytes=(\d+)-(\d*)$/.exec(headers.Range ?? '')
    const from = range && parts ? +range[1] : 0,
      to = range && parts && range[2] ? +range[2] + 1 : file.length
    let at = from,
      out
    const body = new ReadableStream({ start: (to) => void (out = to) })
    const one = { url, from, to, cache, over: false, asked: headers.Range }
    /** With `open` it doesn't say yet that this was all. */
    one.send = (many = to - at, open = false) => {
      const end = Math.min(to, at + many)
      out.enqueue(file.slice(at, end))
      at = end
      if (at === to && !open) ((one.over = true), out.close())
    }
    one.fail = () => ((one.over = true), out.error(TypeError('broken')))
    signal.addEventListener(
      'abort',
      () => one.over || ((one.over = one.stopped = true), out.error(signal.reason)),
    )
    requests.push(one)
    return new Response(body, {
      status: range && parts ? 206 : 200,
      headers: { 'Content-Length': to - from },
    })
  })
  return requests
}
const names = (requests) => requests.map(({ url }) => url)
const same = (bytes, from, to) => assert.deepEqual([...bytes], [...file.subarray(from, to)])

test('What is missed most goes first, whoever asked first', async (t) => {
  const requests = server(t)
  const line = lineOf({ flight: 1, most: 1 })
  const all = [1, 5, 3, 5].map((by, i) => line.ask(`${i}`, by).bytes)
  for (let i = 0; i < 4; i++) {
    await soon()
    requests[i].send()
  }
  await Promise.all(all)
  assert.deepEqual(names(requests), ['1', '3', '2', '0'])
})

test('Only so many bytes are on their way', async (t) => {
  const requests = server(t)
  const line = lineOf({ flight: 1000 })
  const all = Array.from({ length: 8 }, (_, i) => line.ask(`${i}`, 1, { span: [0, 400] }).bytes)
  await soon()
  assert.equal(requests.length, 3)
  // As bytes come there is room for more, once one of them is whole.
  requests[0].send()
  await soon()
  assert.equal(requests.length, 4)
  for (let i = 1; i < 8; i++) {
    await soon()
    requests[i].send()
  }
  for (const bytes of await Promise.all(all)) same(bytes, 0, 400)
})

test('The least missed breaks off for what is missed much more, and goes on where it was', async (t) => {
  const requests = server(t)
  const line = lineOf({ flight: 1000 })
  const old = line.ask('old', 1, { span: [0, 2000] })
  await soon()
  requests[0].send(500)
  await soon()
  // A little more is not worth it.
  const like = line.ask('like', 4, { span: [0, 100] })
  await soon()
  assert.deepEqual(names(requests), ['old'])
  const late = line.ask('late', 20, { span: [0, 2000] })
  await soon()
  assert.deepEqual(names(requests), ['old', 'late'])
  assert.ok(requests[0].stopped)
  requests[1].send()
  same(await late.bytes, 0, 2000)
  await soon()
  requests[2].send()
  requests[3].send()
  await like.bytes
  same(await old.bytes, 0, 2000)
  assert.deepEqual([requests[3].url, requests[3].asked], ['old', 'bytes=500-1999'])
})

test('One that breaks off when all of it has come is not asked for again', async (t) => {
  const requests = server(t)
  const line = lineOf({ flight: 1000, fills: 0 })
  const little = line.ask('little', 1, { span: [0, 900] })
  await soon()
  requests[0].send(900, true)
  await soon()
  const much = line.ask('much', 100, { span: [0, 900] })
  await soon()
  requests[1].send()
  same(await much.bytes, 0, 900)
  same(await little.bytes, 0, 900)
  assert.deepEqual(names(requests), ['little', 'much'])
})

test('All that was asked for before a leap steps back together', async (t) => {
  const requests = server(t)
  const line = lineOf({ flight: 1, most: 1 })
  const here = ['a', 'b', 'c'].map((url) => line.ask(url, 9).bytes)
  await soon()
  line.behind(0.01)
  const there = ['d', 'e'].map((url) => line.ask(url, 2).bytes)
  for (let i = 1; i < 6; i++) {
    await soon()
    requests[i].send()
  }
  await Promise.all([...here, ...there])
  assert.deepEqual(names(requests).slice(0, 3), ['a', 'd', 'e'])
})

test('Parts that lie next to each other travel as one, unless one is hardly missed', async (t) => {
  const requests = server(t)
  const line = lineOf({ flight: 1, most: 1 })
  const spans = [
    [100, 200],
    [0, 100],
    [200, 350],
    [350, 400],
  ]
  const all = spans.map((span, i) => line.ask('one', i === 3 ? 0.1 : 2, { span, past: true }).bytes)
  await soon()
  assert.deepEqual([requests[0].asked, requests[0].cache], ['bytes=0-349', 'no-store'])
  requests[0].send()
  await soon()
  assert.equal(requests[1].asked, 'bytes=350-399')
  requests[1].send()
  ;(await Promise.all(all)).forEach((bytes, i) => same(bytes, ...spans[i]))
})

test('What nobody wants any more is taken off the line, but not what others wait for', async (t) => {
  const requests = server(t)
  const line = lineOf({ flight: 1, most: 1 })
  const alone = line.ask('alone', 1)
  const two = [line.ask('two', 0, { span: [0, 100] }), line.ask('two', 0, { span: [100, 200] })]
  const waits = line.ask('waits', 0)
  await soon()
  waits.drop()
  alone.drop()
  await assert.rejects(alone.bytes, { name: 'AbortError' })
  await assert.rejects(waits.bytes, Dropped)
  await soon()
  two[0].drop()
  await soon()
  assert.ok(requests[0].stopped && !requests[1].stopped)
  requests[1].send()
  same(await two[1].bytes, 100, 200)
  assert.deepEqual(names(requests), ['alone', 'two'])
})

test('One that breaks is asked for again from where it broke, and after four times it fails', async (t) => {
  t.mock.method(console, 'warn', () => {})
  const requests = server(t)
  const line = lineOf({ pause: async () => {} })
  const one = line.ask('one', 1, { span: [10, 1000] })
  const whole = line.ask('whole', 1)
  await soon()
  for (const request of requests.slice(0, 2)) request.send(90)
  await soon()
  for (const request of requests.slice(0, 2)) request.fail()
  await soon()
  assert.deepEqual(
    requests
      .slice(2)
      .map(({ asked }) => asked)
      .sort(),
    ['bytes=100-999', 'bytes=90-3999'],
  )
  for (const request of requests.slice(2)) request.send()
  same(await one.bytes, 10, 1000)
  same(await whole.bytes, 0, 4000)
  const bad = line.ask('bad', 1)
  const failed = assert.rejects(bad.bytes, /broken/)
  for (let i = 0; i < 4; i++) {
    await soon()
    requests.at(-1).fail()
  }
  await failed
  assert.equal(names(requests).filter((url) => url === 'bad').length, 4)
})

test('A server that knows nothing of parts does as well', async (t) => {
  const requests = server(t, { parts: false })
  const line = lineOf()
  const { bytes } = line.ask('one', 1, { span: [1000, 3000] })
  await soon()
  for (let i = 0; i < 8; i++) requests[0].send(500)
  same(await bytes, 1000, 3000)
})

test('Beside what is missed much more only a little else is on its way, and it breaks off', async (t) => {
  const requests = server(t)
  const line = lineOf({ flight: 4000, fills: 1000 })
  for (let i = 0; i < 9; i++) line.ask(`low ${i}`, 1, { span: [0, 1000] }).bytes.catch(() => {})
  await soon()
  assert.equal(requests.length, 4)
  const high = line.ask('high', 100, { span: [0, 300] })
  await soon()
  // One goes on, as what is missed more doesn't fill the line by itself.
  assert.equal(requests.filter(({ over }) => !over).length, 2)
  requests.at(-1).send()
  same(await high.bytes, 0, 300)
  await soon()
  assert.equal(requests.filter(({ over }) => !over).length, 4)
})

test('Two that want the same file get it in one go, and nothing below the floor sets out', async (t) => {
  const requests = server(t)
  const line = lineOf()
  line.floor(2)
  const all = [line.ask('a', 1).bytes, line.ask('a', 1).bytes]
  await soon()
  assert.equal(requests.length, 0)
  line.floor(0)
  await soon()
  all.push(line.ask('a', 5).bytes)
  requests[0].send()
  for (const bytes of await Promise.all(all)) same(bytes, 0, 4000)
  assert.equal(requests.length, 1)
})

test('One that goes silent is given up and asked for again', async (t) => {
  t.mock.method(console, 'warn', () => {})
  const requests = server(t)
  const line = lineOf({ pause: async () => {}, waits: 20 })
  const { bytes } = line.ask('one', 1, { span: [0, 100] })
  const stays = setInterval(() => {}, 10)
  while (requests.length < 2) await soon()
  requests[1].send()
  same(await bytes, 0, 100)
  clearInterval(stays)
})

test('Whoever asks from elsewhere stands in the same line', async (t) => {
  const requests = server(t)
  const line = lineOf({ flight: 1, most: 1 })
  const { port1, port2 } = new MessageChannel()
  letIn(line, port1)
  const far = lineAt(port2)
  const first = line.ask('first', 50)
  await soon()
  const mine = line.ask('mine', 2)
  const theirs = far.ask('theirs', 1)
  const never = far.ask('never', 1)
  never.drop()
  await assert.rejects(never.bytes, Dropped)
  theirs.rank(3)
  await soon()
  for (let i = 0; i < 3; i++) {
    requests[i].send()
    await soon()
  }
  same(await theirs.bytes, 0, 4000)
  await Promise.all([first.bytes, mine.bytes])
  assert.deepEqual(names(requests), ['first', 'theirs', 'mine'])
  port1.close()
})
