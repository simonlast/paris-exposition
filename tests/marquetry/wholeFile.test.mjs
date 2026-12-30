import assert from 'node:assert/strict'
import test from 'node:test'
import { shelf } from '../../src/marquetry/shelf.ts'
import {
  atOnce,
  fetchHead,
  inFront,
  inTwo,
  lasting,
  thenInTwo,
  wholeFile,
} from '../../src/marquetry/wholeFile.ts'

function disk() {
  let bytes = new Uint8Array(0)
  return {
    read: (to, { at }) => (to.set(bytes.subarray(at, at + to.length)), to.length),
    write(from, { at }) {
      const all = new Uint8Array(Math.max(bytes.length, at + from.length))
      all.set(bytes)
      all.set(from, at)
      bytes = all
      return from.length
    },
    truncate: (size) => void (bytes = bytes.slice(0, size)),
    getSize: () => bytes.length,
    flush() {},
    spoil: (at) => void (bytes[at] ^= 1),
  }
}
const file = Uint8Array.from({ length: 2_500_000 }, (_, i) => (i * 31) >> 3)
const all = async (stream) => new Uint8Array(await new Response(stream).arrayBuffer())
/** A server that counts, and sends in pieces that fit nothing. */
function server() {
  const asked = []
  return {
    asked,
    async bring(url, init) {
      asked.push(init)
      let at = 0
      const body = new ReadableStream({
        pull: (out) => (at < file.length ? out.enqueue(file.slice(at, (at += 333_333))) : out.close()),
      })
      return { ok: true, status: 200, body }
    },
  }
}

test('a file that came once is read from the shelf, on the next visit as well', async () => {
  const [parts, list, far] = [disk(), disk(), server()]
  assert.deepEqual(await all(await wholeFile('a', shelf(parts, list), {}, far.bring)), file)
  assert.equal(far.asked[0].cache, 'no-store')
  const next = shelf(parts, list)
  assert.deepEqual(await all(await wholeFile('a', next, {}, far.bring)), file)
  assert.equal(far.asked.length, 1)
  await all(await wholeFile('b', next, {}, far.bring))
  assert.equal(far.asked.length, 2)
})
test('a file that broke off is not taken for whole', async () => {
  const [parts, list, far] = [disk(), disk(), server()]
  const kept = shelf(parts, list)
  const reader = (await wholeFile('a', kept, {}, far.bring)).getReader()
  await reader.read()
  await reader.cancel()
  assert.deepEqual(await all(await wholeFile('a', kept, {}, far.bring)), file)
  assert.equal(far.asked.length, 2)
})
test('a spoilt part ends the reading, and the file is fetched again afterwards', async () => {
  const [parts, list, far] = [disk(), disk(), server()]
  await all(await wholeFile('a', shelf(parts, list), {}, far.bring))
  parts.spoil(1_200_000)
  const kept = shelf(parts, list)
  await assert.rejects(async () => all(await wholeFile('a', kept, {}, far.bring)))
  assert.deepEqual(await all(await wholeFile('a', kept, {}, far.bring)), file)
  assert.equal(far.asked.length, 2)
})
test('without a shelf the browser keeps it', async () => {
  const far = server()
  assert.deepEqual(await all(await wholeFile('a', undefined, {}, far.bring)), file)
  assert.equal(far.asked[0].cache, undefined)
})
/** One that knows parts, as ours do, and tells how many bytes it sent. */
function partly(bytes = file) {
  const far = { asked: [], sent: 0 }
  far.bring = async (url, { headers, signal } = {}) => {
    far.asked.push(headers?.Range)
    const [, from, to] = /=(\d+)-(\d*)/.exec(headers?.Range ?? '=0-').map(Number)
    if (from >= bytes.length) return new Response(null, { status: 416 })
    let at = from
    const end = Math.min(bytes.length, to ? to + 1 : Infinity)
    const body = new ReadableStream({
      pull(out) {
        if (signal?.aborted) return out.error(signal.reason)
        if (at >= end) return out.close()
        const some = bytes.slice(at, Math.min(end, at + 333_333))
        at += some.length
        far.sent += some.length
        out.enqueue(some)
      },
    })
    return new Response(body, { status: headers?.Range ? 206 : 200 })
  }
  return far
}
test('a file that broke off goes on where it stopped', async () => {
  const [kept, far] = [shelf(disk(), disk()), partly()]
  const stop = new AbortController()
  const reader = (await wholeFile('a', kept, { signal: stop.signal }, far.bring)).getReader()
  for (let got = 0; got < 1.5e6;) got += (await reader.read()).value.length
  stop.abort()
  await reader.read().catch(() => {})
  far.sent = 0
  assert.deepEqual(await all(await wholeFile('a', kept, {}, far.bring)), file)
  assert.equal(far.asked[1], `bytes=${1 << 20}-`)
  assert.equal(far.sent, file.length - (1 << 20))
  assert.deepEqual(await all(await wholeFile('a', kept, {}, far.bring)), file)
  assert.equal(far.asked.length, 2)
})
test('the first parts can come in advance', async () => {
  const [kept, far] = [shelf(disk(), disk()), partly()]
  while (await fetchHead('a', kept, 1.5e6, {}, far.bring));
  assert.deepEqual(far.asked, ['bytes=0-1048575', 'bytes=1048576-2097151'])
  assert.deepEqual(await all(await wholeFile('a', kept, {}, far.bring)), file)
  assert.equal(far.asked.at(-1), `bytes=${2 << 20}-`)
  assert.equal(await fetchHead('a', kept, 9e6, {}, far.bring), false)
  assert.equal(far.asked.length, 3)
})
test('a file that ends with a part is whole once that has come', async () => {
  const two = file.slice(0, 2 << 20)
  const [kept, far] = [shelf(disk(), disk()), partly(two)]
  while (await fetchHead('a', kept, 9e6, {}, far.bring));
  assert.deepEqual(await all(await wholeFile('a', kept, {}, far.bring)), two)
})
test('of a file in two the rest comes only once it may, and on the next visit nothing', async () => {
  const far = partly()
  const asked = []
  const bring = (url, init) => (asked.push(init.headers?.Range), far.bring(url, init))
  let go
  const line = inTwo(1_100_000, new Promise((done) => (go = done)), bring)
  const [parts, list] = [disk(), disk()]
  const reading = all(await wholeFile('a', shelf(parts, list), {}, line))
  await new Promise((done) => setTimeout(done, 50))
  assert.deepEqual(asked, ['bytes=0-1099999'])
  go()
  assert.deepEqual(await reading, file)
  assert.deepEqual(asked, ['bytes=0-1099999', 'bytes=1100000-'])
  assert.deepEqual(await all(await wholeFile('a', shelf(parts, list), {}, line)), file)
  assert.equal(asked.length, 2)
})
test('the end of a file in two can wait once more', async () => {
  const far = partly()
  const asked = []
  const bring = (url, init) => (asked.push(init.headers?.Range), far.bring(url, init))
  let first, second
  const [one, two] = [new Promise((done) => (first = done)), new Promise((done) => (second = done))]
  const line = inTwo(1_100_000, one, thenInTwo(1_900_000, two, bring))
  const reading = all(await wholeFile('a', shelf(disk(), disk()), {}, line))
  const pause = () => new Promise((done) => setTimeout(done, 50))
  await pause()
  assert.deepEqual(asked, ['bytes=0-1099999'])
  first()
  await pause()
  assert.deepEqual(asked, ['bytes=0-1099999', 'bytes=1100000-1899999'])
  second()
  assert.deepEqual(await reading, file)
  assert.equal(asked.length, 3)
})
test('a file in two goes on where it broke off, in its first half and in the rest', async () => {
  for (const until of [1_200_000, 2_300_000]) {
    const far = partly()
    const kept = shelf(disk(), disk())
    const line = inTwo(1_500_000, Promise.resolve(), far.bring)
    const reader = (await wholeFile('a', kept, {}, line)).getReader()
    for (let got = 0; got < until;) got += (await reader.read()).value.length
    await reader.cancel()
    assert.deepEqual(await all(await wholeFile('a', kept, {}, line)), file)
  }
})
test('a file shorter than its first part, and a server without parts, give all of it', async () => {
  for (const [bytes, far] of [
    [3e6, partly()],
    [2_500_000, partly()],
    [1e6, server()],
  ])
    assert.deepEqual(
      await all(await wholeFile('a', undefined, {}, inTwo(bytes, Promise.resolve(), far.bring))),
      file,
    )
})

test('a file goes on coming while nobody reads yet', async () => {
  let sent = 0,
    ended
  const slow = () =>
    new ReadableStream({
      pull: (out) =>
        sent < file.length ? out.enqueue(file.slice(sent, (sent += 100_000))) : out.close(),
      cancel: (why) => void (ended = why),
    })
  const whole = atOnce(slow())
  await new Promise((done) => setTimeout(done, 50))
  assert.equal(sent, file.length)
  assert.deepEqual(await all(whole), file)

  // Whoever has enough says so, and a line that breaks is heard of.
  sent = 0
  await atOnce(slow()).cancel('enough')
  assert.equal(ended, 'enough')
  const broken = atOnce(new ReadableStream({ pull: () => Promise.reject(Error('gone')) }))
  await assert.rejects(all(broken), /gone/)
})

/** A line that breaks after so many bytes each time, and once doesn't answer at all. */
function breaking(t, every, parts = true) {
  t.mock.method(console, 'warn', () => {})
  const asked = []
  const bring = async (_, { headers } = {}) => {
    const [, first = 0, last = file.length - 1] =
      /(\d+)-(\d*)/.exec(new Headers(headers).get('Range') ?? '') ?? []
    asked.push(Number(first))
    if (asked.length === 2) throw TypeError('Failed to fetch')
    let at = parts ? Number(first) : 0
    const end = Math.min(at + every, 1 + Number(last || file.length - 1))
    const body = new ReadableStream({
      pull(out) {
        if (at < end) return out.enqueue(file.slice(at, (at = Math.min(end, at + 100_000))))
        if (end === 1 + Number(last || file.length - 1)) out.close()
        else out.error(TypeError('network error'))
      },
    })
    return new Response(body, { status: parts && headers ? 206 : 200 })
  }
  return { asked, bring }
}
test('A large file that breaks off goes on where it stopped', async (t) => {
  const { asked, bring } = breaking(t, 1_000_000)
  const body = await wholeFile('a', undefined, {}, lasting(bring, [0, 0, 0]))
  assert.deepEqual(await all(body), file)
  assert.equal(asked.length, 4)
  assert.ok(asked[2] > 800_000 && asked[3] > 1_600_000)
  // Not for ever, and not for whoever stopped it.
  await assert.rejects(all(await wholeFile('a', undefined, {}, lasting(breaking(t, 1e5).bring, [0]))))
  const gone = breaking(t, 1_000_000)
  await assert.rejects(
    all(await wholeFile('a', undefined, { signal: AbortSignal.abort() }, lasting(gone.bring, [0]))),
  )
  assert.equal(gone.asked.length, 1)
})
test('Also with a server that knows nothing of parts, and from the middle of a file', async (t) => {
  const { bring } = breaking(t, file.length, false)
  let broke = false
  const once = async (url, init) => {
    if (broke) return bring(url, init)
    broke = true
    await bring(url, init)
    const start = new ReadableStream({
      pull: (out) =>
        out.sent
          ? out.error(TypeError('network error'))
          : ((out.sent = 1), out.enqueue(file.slice(0, 5000))),
    })
    return new Response(start)
  }
  assert.deepEqual(await all((await lasting(once, [0, 0])('a')).body), file)
  const part = breaking(t, 1_000_000)
  const headers = { Range: 'bytes=700000-2299999' }
  const answer = await lasting(part.bring, [0, 0])('a', { headers })
  assert.equal(answer.status, 206)
  assert.deepEqual(await all(answer.body), file.slice(700_000, 2_300_000))
})
test('all of a file but its beginning goes in front of the others, and lets them go when it is through', async () => {
  const far = partly(),
    asked = [],
    many = []
  const bring = (url, init) => {
    asked.push([new Headers(init.headers).get('Range'), init.priority])
    return far.bring(url, init)
  }
  let walk = () => {}
  const walks = new Promise((done) => (walk = done))
  // Each part tells how many others may be beside it from then on.
  const line = inFront(1_100_000, (n) => many.push(n), bring, { few: 6, briefly: 60 })
  const first = Promise.resolve()
  const reading = all(
    await wholeFile(
      'a',
      undefined,
      { priority: 'low' },
      inTwo(1_100_000, first, thenInTwo(1_900_000, walks, line)),
    ),
  )
  await new Promise((done) => setTimeout(done, 40))
  assert.deepEqual(asked, [
    ['bytes=0-1099999', 'low'],
    ['bytes=1100000-1899999', 'high'],
  ])
  assert.deepEqual(many, [6, Infinity])
  walk()
  assert.deepEqual(await reading, file)
  assert.deepEqual(asked.at(-1), ['bytes=1900000-', 'high'])
  assert.deepEqual(many.slice(0, 4), [6, Infinity, 6, Infinity])
  // The clock of the part before must not let the others go beside this one.
  const slow = []
  const never = inFront(
    0,
    (n) => slow.push(n),
    () => new Promise(() => {}),
    { few: 6, briefly: 60 },
  )
  void never('a')
  await new Promise((done) => setTimeout(done, 30))
  void never('a')
  await new Promise((done) => setTimeout(done, 45))
  assert.deepEqual(slow, [6, 6])
  await new Promise((done) => setTimeout(done, 40))
  assert.deepEqual(slow, [6, 6, Infinity])
  const fails = inFront(
    0,
    (n) => slow.push(n),
    () => Promise.reject(Error('gone')),
  )
  await assert.rejects(fails('a'), /gone/)
  assert.deepEqual(slow.slice(3), [6, Infinity])
})
