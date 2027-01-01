import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gzipSync } from 'node:zlib'
import { fetcher, unpack, unpackSmall } from '../../src/marquetry/files.ts'

test('Files come a few at a time, and one that fails is asked for again', async (t) => {
  t.mock.method(console, 'warn', () => {})
  let open = 0,
    most = 0
  const asked = new Map()
  t.mock.method(globalThis, 'fetch', async (url) => {
    const times = (asked.get(url) ?? 0) + 1
    asked.set(url, times)
    most = Math.max(most, ++open)
    await new Promise((done) => setTimeout(done, 2))
    open--
    if (url === '3' && times < 3) throw TypeError('Failed to fetch')
    if (url === 'gone') return new Response('', { status: 404 })
    // A file that was cut off arrives, and only unpacking it fails.
    const whole = gzipSync(Buffer.from('file ' + url))
    return new Response(url === '5' && times < 2 ? whole.subarray(0, 12) : whole)
  })
  const fetched = fetcher(4, async () => {})
  const names = Array.from({ length: 20 }, (_, i) => String(i))
  const [gone, ...came] = await Promise.allSettled(['gone', ...names].map((name) => fetched(name)))
  assert.equal(gone.status, 'rejected')
  assert.deepEqual(
    came.map(({ value }) => Buffer.from(value).toString()),
    names.map((name) => 'file ' + name),
  )
  assert.equal(most, 4)
  assert.deepEqual([asked.get('3'), asked.get('5'), asked.get('7')], [3, 2, 1])
})

test('A part of a file comes as it is, also from a server that only sends whole ones', async (t) => {
  t.mock.method(console, 'warn', () => {})
  const file = Buffer.from('0123456789')
  t.mock.method(globalThis, 'fetch', async (url, { headers }) => {
    const [, from, to] = headers.Range.match(/^bytes=(\d+)-(\d+)$/).map(Number)
    if (url === 'whole') return new Response(file)
    return new Response(file.subarray(from, url === 'short' ? to : to + 1), { status: 206 })
  })
  const fetched = fetcher(2, async () => {})
  for (const url of ['parts', 'whole'])
    assert.equal(Buffer.from(await fetched(url, [3, 7])).toString(), '3456')
  await assert.rejects(fetched('short', [3, 7]))
  // Whoever keeps parts gets them past the browser's store, and nobody else does.
  await fetched('parts', [3, 7])
  await fetched('parts', [3, 7], true)
  assert.deepEqual(
    fetch.mock.calls.slice(-2).map(({ arguments: [, { cache }] }) => cache),
    ['default', 'no-store'],
  )
})

test('A small part unpacked in one go is what the browser would make of it', async () => {
  const file = Uint8Array.from({ length: 2 ** 15 }, (_, i) => (i * i) >> 7)
  const packed = new Uint8Array(gzipSync(file))
  assert.deepEqual(await unpackSmall(packed), file)
  assert.deepEqual(await unpackSmall(packed), await unpack(packed))
})

test('A part that never comes is given up and asked for again', async (t) => {
  t.mock.method(console, 'warn', () => {})
  let asked = 0
  t.mock.method(globalThis, 'fetch', (_, { signal }) => {
    if (asked++) return Promise.resolve(new Response('3456', { status: 206 }))
    return new Promise((_, failed) => signal.addEventListener('abort', () => failed(signal.reason)))
  })
  // Node ends if only a timer of a signal is left.
  const awake = setInterval(() => {}, 1000)
  const got = await fetcher(1, async () => {}, 30)('parts', [3, 7])
  clearInterval(awake)
  assert.equal(Buffer.from(got).toString(), '3456')
  assert.equal(asked, 2)
})

test('In a rush what is on the line waits and begins anew, but for what the rush needs', async (t) => {
  const open = [],
    begun = []
  t.mock.method(globalThis, 'fetch', (url, { headers, signal }) => {
    const [, from, to] = headers.Range.match(/^bytes=(\d+)-(\d+)$/).map(Number)
    begun.push(url + from)
    return new Promise((done, failed) => {
      const one = {
        name: url + from,
        answer: () => done(new Response('x'.repeat(to + 1 - from), { status: 206 })),
      }
      open.push(one)
      signal.addEventListener('abort', () => {
        open.splice(open.indexOf(one), 1)
        failed(signal.reason)
      })
    })
  })
  const turn = () => new Promise((done) => setTimeout(done))
  const awake = setInterval(() => {}, 1000)
  const fetched = fetcher(2)
  const came = []
  const ask = (url, from) => fetched(url, [from, from + 4]).then(() => came.push(url + from))
  const all = [ask('a', 0), ask('a', 4), ask('a', 8)]
  await turn()
  assert.deepEqual(begun, ['a0', 'a4'])
  fetched.rush(true)
  all.push(ask('b', 0))
  await turn()
  // More than two at a time may go, and only what is new or called for: one that was on the line,
  // and one that had not had its turn yet.
  fetched.wake('a', 6)
  fetched.wake('a', 8)
  await turn()
  assert.deepEqual(open.map(({ name }) => name).sort(), ['a4', 'a8', 'b0'])
  assert.equal(fetched.rushing(), 3)
  for (const { answer } of open.splice(0)) answer()
  await turn()
  assert.equal(fetched.rushing(), 0)
  assert.deepEqual(came.sort(), ['a4', 'a8', 'b0'])
  fetched.rush(false)
  for (let k = 0; k < 9; k++) {
    await turn()
    for (const { answer } of open.splice(0)) answer()
  }
  await Promise.all(all)
  clearInterval(awake)
  assert.deepEqual(came.sort(), ['a0', 'a4', 'a8', 'b0'])
})

test('Fewer files come at a time while something else needs the line, and then all go on', async (t) => {
  let open = 0
  const answers = []
  t.mock.method(globalThis, 'fetch', () => {
    open++
    return new Promise((done) =>
      answers.push(() => {
        open--
        done(new Response(gzipSync(Buffer.from('file'))))
      }),
    )
  })
  const fetched = fetcher(4)
  const soon = () => new Promise((done) => setTimeout(done, 5))
  // Unpacking a file takes longer on a busy machine, so wait for what should happen.
  const reaches = async (count) => {
    for (let i = 0; i < 400 && open !== count; i++) await soon()
  }
  const all = Promise.all(Array.from({ length: 12 }, (_, i) => fetched(String(i))))
  assert.equal(open, 4)
  fetched.atATime(1)
  for (let i = 0; i < 3; i++) answers.shift()()
  await soon()
  assert.equal(open, 1, 'what was on the line ends, and nothing new begins')
  answers.shift()()
  await reaches(1)
  assert.equal(open, 1, 'one goes on beside it')
  fetched.atATime(Infinity)
  await reaches(4)
  assert.equal(open, 4, 'and then as many as at first')
  while (answers.length) {
    answers.shift()()
    await soon()
  }
  assert.equal((await all).length, 12)
})

test('Parts that wait and follow each other travel in one request', async (t) => {
  t.mock.method(console, 'warn', () => {})
  const file = Uint8Array.from({ length: 1_000_000 }, (_, i) => (i * 7) >> 3)
  const asked = []
  let broken = false
  t.mock.method(globalThis, 'fetch', async (url, { headers }) => {
    const [, from, to] = headers.Range.match(/^bytes=(\d+)-(\d+)$/).map(Number)
    asked.push([url, from, to + 1])
    await new Promise((done) => setTimeout(done, 2))
    if (broken) throw TypeError('Failed to fetch')
    return new Response(file.subarray(from, to + 1), { status: 206 })
  })
  const fetched = fetcher(1, async () => {})
  const spans = [
    [0, 10],
    [100, 200],
    [300, 400],
    [200, 300],
    [90, 100],
    [500, 600],
  ]
  const came = await Promise.all(spans.map((span) => fetched('a', span, true)))
  assert.deepEqual(
    came,
    spans.map((span) => file.slice(...span)),
  )
  assert.deepEqual(asked.splice(0), [
    ['a', 0, 10],
    ['a', 90, 400],
    ['a', 500, 600],
  ])
  // Neither parts of other files, nor so many that others wait long for them.
  await Promise.all([
    fetched('a', [0, 1]),
    fetched('a', [1, 300_000]),
    fetched('b', [300_000, 300_001]),
    fetched('a', [300_000, 600_000]),
  ])
  assert.equal(asked.splice(0).length, 4)
  // All of them hear of it if it fails, and the next one goes.
  broken = true
  const lost = Promise.allSettled([1, 2, 3].map((n) => fetched('a', [n, n + 1])))
  assert.ok((await lost).every(({ status }) => status === 'rejected'))
  broken = false
  assert.deepEqual(await fetched('a', [5, 9]), file.slice(5, 9))
})

test('A rush breaks off a joined request, and whoever needs one part of it gets it', async (t) => {
  const file = Uint8Array.from({ length: 100 }, (_, i) => i)
  const asked = []
  t.mock.method(globalThis, 'fetch', (url, { headers, signal }) => {
    const [, from, to] = headers.Range.match(/^bytes=(\d+)-(\d+)$/).map(Number)
    asked.push([from, to + 1])
    const many = asked.length
    return new Promise((done, failed) => {
      signal.addEventListener('abort', () => failed(signal.reason))
      if (many !== 2)
        setTimeout(() => done(new Response(file.subarray(from, to + 1), { status: 206 })), 2)
    })
  })
  const fetched = fetcher(1, async () => {})
  const all = [
    [0, 10],
    [10, 20],
    [20, 30],
  ].map((span) => fetched('a', span))
  await all[0]
  await new Promise((done) => setTimeout(done, 5))
  fetched.rush(true)
  fetched.wake('a', 20)
  assert.deepEqual(await all[2], file.slice(20, 30))
  assert.deepEqual(await all[1], file.slice(10, 20))
  fetched.rush(false)
  assert.deepEqual(asked, [
    [0, 10],
    [10, 30],
    [10, 30],
  ])
})

test('A part that breaks off goes on where it stopped', async (t) => {
  t.mock.method(console, 'warn', () => {})
  const file = Buffer.from('0123456789'),
    asked = []
  t.mock.method(globalThis, 'fetch', async (_, { headers }) => {
    const [, from, to] = headers.Range.match(/^bytes=(\d+)-(\d+)$/).map(Number)
    asked.push([from, to])
    let sent = 0
    const body = new ReadableStream({
      pull(on) {
        if (asked.length === 1 && sent === 3) return on.error(TypeError('network error'))
        if (from + sent > to) return on.close()
        on.enqueue(Uint8Array.of(file[from + sent++]))
      },
    })
    return new Response(body, { status: 206 })
  })
  const got = await fetcher(1, async () => {})('parts', [2, 9])
  assert.equal(Buffer.from(got).toString(), '2345678')
  assert.equal(asked.length, 2)
  // The stream may let go of what nobody has read yet, but not of all.
  assert.deepEqual([asked[0], asked[1][1]], [[2, 8], 8])
  assert.ok(asked[1][0] > 2 && asked[1][0] < 6)
})

test('A part that waits behind others is not given up while they come', async (t) => {
  const warned = t.mock.method(console, 'warn', () => {})
  t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
    if (url === 'last') {
      await new Promise((done, failed) => {
        setTimeout(done, 200)
        signal.addEventListener('abort', () => failed(signal.reason))
      })
      return new Response('ab', { status: 206 })
    }
    let sent = 0
    const body = new ReadableStream({
      async pull(on) {
        await new Promise((done) => setTimeout(done, 10))
        if (sent++ === 24) on.close()
        else on.enqueue(Uint8Array.of(1))
      },
    })
    return new Response(body, { status: 206 })
  })
  const fetched = fetcher(2, async () => {}, 100)
  const [long, last] = await Promise.all([fetched('long', [0, 24]), fetched('last', [0, 2])])
  assert.equal(long.length, 24)
  assert.equal(Buffer.from(last).toString(), 'ab')
  assert.equal(warned.mock.callCount(), 0)
})

/** A line on which nothing ends before it is told to. */
function slowLine(t) {
  const open = []
  t.mock.method(globalThis, 'fetch', (url, { headers, signal }) => {
    const [, from, to] = headers.Range.match(/^bytes=(\d+)-(\d+)$/).map(Number)
    return new Promise((done, failed) => {
      const one = { name: `${url}${from}-${to + 1}` }
      one.answer = () => {
        open.splice(open.indexOf(one), 1)
        done(new Response('x'.repeat(to + 1 - from), { status: 206 }))
      }
      open.push(one)
      signal.addEventListener('abort', () => {
        open.splice(open.indexOf(one), 1)
        failed(signal.reason)
      })
    })
  })
  return { open, names: () => open.map(({ name }) => name).sort() }
}
const passes = () => new Promise((done) => setTimeout(done, 1))

test('Who has the line alone gets every place on it, and the others go on after that', async (t) => {
  const { open, names } = slowLine(t)
  const fetched = fetcher(2)
  const came = []
  const ask = (url, from) => fetched(url, [from, from + 4]).then(() => came.push(url + from))
  // Two on the line, and two that wait and lie next to each other.
  const all = [ask('a', 0), ask('a', 20), ask('a', 40), ask('a', 44)]
  await passes()
  assert.deepEqual(names(), ['a0-4', 'a20-24'])
  fetched.alone(true)
  await passes()
  assert.deepEqual(names(), [], 'what was on the line breaks off')
  all.push(ask('b', 0), ask('b', 20), ask('b', 40))
  await passes()
  assert.deepEqual(names(), ['b0-4', 'b20-24'])
  // One of the others is needed now as well, and goes before what waits.
  fetched.wake('a', 22)
  open[0].answer()
  await passes()
  assert.deepEqual(names(), ['a20-24', 'b20-24'])
  for (let k = 0; k < 9; k++) {
    for (const { answer } of [...open]) answer()
    await passes()
  }
  assert.deepEqual(
    came.sort(),
    ['a20', 'b0', 'b20', 'b40'],
    'nobody else goes, although the line is free',
  )
  fetched.alone(false)
  await passes()
  assert.deepEqual(names(), ['a40-44', 'a44-48'])
  for (let k = 0; k < 9; k++) {
    for (const { answer } of [...open]) answer()
    await passes()
  }
  await Promise.all(all)
  assert.equal(came.length, 7)
})

test('Several that went together and broke off can each be called for, and whoever leaps again is alone again', async (t) => {
  const { open, names } = slowLine(t)
  const fetched = fetcher(1)
  const came = []
  const ask = (url, from) => fetched(url, [from, from + 4]).then(() => came.push(url + from))
  const all = [ask('a', 0), ask('a', 20), ask('a', 24), ask('a', 28)]
  open[0].answer()
  await passes()
  assert.deepEqual(names(), ['a20-32'])
  fetched.alone(true)
  await passes()
  all.push(ask('b', 0))
  await passes()
  fetched.wake('a', 24)
  assert.deepEqual(names(), ['b0-4'])
  // From here on nobody needs b any more.
  fetched.alone(true)
  await passes()
  assert.deepEqual(names(), [])
  all.push(ask('c', 0))
  await passes()
  assert.deepEqual(names(), ['c0-4'])
  fetched.alone(false)
  for (let k = 0; k < 9; k++) {
    for (const { answer } of [...open]) answer()
    await passes()
  }
  await Promise.all(all)
  assert.deepEqual(came.sort(), ['a0', 'a20', 'a24', 'a28', 'b0', 'c0'])
})

test('However often others break off, what is called for comes while the line is still taken, and in the end all comes', async (t) => {
  const { open } = slowLine(t)
  for (let seed = 1; seed <= 60; seed++) {
    let state = seed
    const any = (n) => Math.floor(((state = (state * 48271) % 2147483647) / 2147483647) * n)
    const fetched = fetcher(1 + any(4))
    const came = new Set(),
      asked = [],
      needed = new Set()
    let alone = false
    const ask = () => {
      // Many lie side by side, so they go together.
      const at = 4 * asked.length + (any(3) ? 0 : 1000 * asked.length)
      asked.push(at)
      if (alone) needed.add(at)
      fetched('a' + seed, [at, at + 4]).then(() => came.add(at))
    }
    const answer = async (one) => {
      one?.answer()
      await passes()
    }
    for (let k = 0; k < 40; k++) {
      const what = any(6)
      if (what < 2) ask()
      else if (what === 2) {
        if (!alone || !any(3)) {
          fetched.alone((alone = true))
          // Whoever leaps again needs nothing of the last place.
          needed.clear()
        } else fetched.alone((alone = false))
      } else if (what === 3 && alone && asked.length) {
        const at = asked[any(asked.length)]
        needed.add(at)
        fetched.wake('a' + seed, at + any(4))
      } else if (what === 4) await answer(open[any(open.length)])
      // Or the next thing happens before anything has settled.
      else if (any(2)) await passes()
    }
    if (alone) {
      for (let k = 0; k < 60 && [...needed].some((at) => !came.has(at)); k++) await answer(open[0])
      const lost = [...needed].filter((at) => !came.has(at))
      assert.deepEqual(lost, [], `seed ${seed}: called for and never come`)
      fetched.alone(false)
    }
    for (let k = 0; k < 90 && came.size < asked.length; k++) await answer(open[0])
    assert.equal(came.size, asked.length, `seed ${seed}: some never come`)
  }
})
