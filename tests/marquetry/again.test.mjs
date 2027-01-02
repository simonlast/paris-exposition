import assert from 'node:assert/strict'
import test from 'node:test'
import { againOn } from '../../src/marquetry/again.ts'

globalThis.GPUBufferUsage = { UNIFORM: 1, COPY_DST: 2, STORAGE: 4 }

// A card that only remembers what it was told.
function stage(count, rare = () => false, mirrored = () => false, { shows, small } = {}) {
  let written = 0
  /** All that the card was told to write into. */
  const filled = new Set()
  const device = {
    createBuffer: ({ size }) => ({
      size,
      words: new Int32Array(size / 4),
      destroy: () => assert.fail('destroyed while a picture may still draw from it'),
    }),
    queue: {
      writeBuffer(to, at, from, start, many) {
        filled.add(to)
        to.words.set(start === undefined ? from : from.subarray(start, start + many), at / 4)
      },
      submit() {},
    },
    createShaderModule: () => ({}),
    createComputePipeline: () => ({ getBindGroupLayout() {} }),
    // The one thing it computes: values are written to where they belong.
    createCommandEncoder: () => ({
      beginComputePass() {
        let lists
        return {
          setPipeline() {},
          setBindGroup: (_i, { entries }) => (lists = entries.map(({ resource }) => resource)),
          dispatchWorkgroups() {
            const [to, values, numbers] = lists
            filled.add(numbers.buffer)
            for (let i = 0; i < to.size / 4; i += 2)
              numbers.buffer.words[to.buffer.words[i]] = values.buffer.words[to.buffer.words[i + 1]]
          },
          end() {},
        }
      },
      finish() {},
    }),
    createBindGroup: ({ entries }) => ({ entries, buffer: entries[0].resource.buffer }),
    createRenderBundleEncoder() {
      const draws = []
      let group, at, index
      return {
        setPipeline: (way) => draws.push({ way }),
        setVertexBuffer() {},
        setIndexBuffer: (x) => (index = x),
        setBindGroup(i, g, offsets) {
          if (i === 0) [group, at] = [g, offsets]
        },
        drawIndexedIndirect: (args, n) =>
          ++written && draws.push({ n, args, buffer: group.buffer, at, index }),
        finish: () => draws,
      }
    },
  }
  // The last kind has a number that no other has, in the place where others have the time.
  const kinds = [0, 1, 2, 3].map((kind) => ({
    data: [{ i: new Int32Array(8) }, { i: new Int32Array(4) }],
    numbers: { kind },
    locations: new Map([
      ['view', { places: [{ stage: 0, offset: 0, stride: 16, count: 1, rows: 3, columns: 1 }] }],
      ['look', { places: [{ stage: 0, offset: 16, stride: 16, count: 1, rows: 1, columns: 1 }] }],
      ...(kind
        ? [
            [
              kind > 2 ? 'rare' : 'time',
              { places: [{ stage: 1, offset: 0, stride: 16, count: 1, rows: 1, columns: 1 }] },
            ],
          ]
        : []),
    ]),
  }))
  /** What nobody needs once the picture is handed over. */
  const dropped = []
  let list = againOn(device, (thing) => thing && dropped.push(thing))(['view'], shows)
  let own = {}
  const pictures = Array.from({ length: count }, () => ({}))
  const pipelines = kinds.map(() => ({}))
  const viewOf = ({ view: [x, y, z] }, n) => (mirrored(n) ? [-x, y, 0] : [x, y, z])
  /** One frame. Gives how many were drawn the usual way and how many were wrong. */
  return {
    list,
    filled,
    dropped,
    now: () => list,
    /** From now on another camera is drawn, which knows what this one did. */
    copy() {
      const before = list
      list = list.copy((own = { index: 'its own corners', args: 'its own counts' }))
      return () => ((list = before), (own = {}))
    },
    frame(world) {
      const due = pictures.map((_, n) => list.due(n))
      list.next()
      // Whoever has to be drawn the usual way was told of before.
      pictures.forEach((_, n) => assert.ok(due[n] || !list.needs(n), `${n} was not due`))
      // As when pictures sharpen or arrive.
      if (world.sharper) {
        for (let n = 0; n < count; n++) if (world.sharper(n)) pictures[n] = {}
        list.check()
      }
      written = 0
      const shown = new Map()
      for (let n = 0; n < count; n++) {
        const truth = [...viewOf(world, n), world.looks[n], world.time]
        const kind = rare(n) ? 3 : n % 3
        const program = kinds[kind]
        if (world.away?.(n) || !list.needs(n)) continue
        program.data[0].i.set(truth.slice(0, 3))
        program.data[0].i[4] = truth[3]
        program.data[1].i[0] = kind > 2 ? world.rare : kind ? world.time : 0
        const drawn = {
          with: ({ index, args }) => ({ ...drawn, index, args }),
          program,
          pipeline: pipelines[kind],
          pictures: pictures[n],
          vertices: [],
          index: own.index ?? world.list,
          args: own.args,
          uses: [],
          offset: n,
          ...(shows && { bare: {}, small }),
          into: {},
          holds: () => ((drawn.pictures = pictures[n]), true),
        }
        list.note(n, drawn)
        shown.set(n, 'usual')
      }
      const usual = shown.size
      let wrong = 0,
        changes = 0
      // The card takes the small triangles of these out of the usual draw, so each needs its second one.
      const bundles = list.play(),
        apart = new Set(shows && list.smalls()),
        second = new Set()
      for (const { full: draws } of bundles)
        for (const { way, n, args, buffer, at, index } of draws) {
          if (way) {
            changes++
            continue
          }
          if (n < 0) {
            second.add(~n)
            continue
          }
          assert.equal(index, own.index ?? world.list, `${n} draws from a list that is gone`)
          assert.equal(
            args,
            shows ? shows.to.draws : own.args,
            `${n} goes by the counts of another camera`,
          )
          assert.ok(!shown.has(n), `${n} is drawn twice`)
          shown.set(n, 'again')
          const [a, b] = at.map((x) => x / 4)
          const is = [...buffer.words.subarray(a, a + 3), buffer.words[a + 4]]
          const should = [...viewOf(world, n), world.looks[n]]
          if (rare(n)) (is.push(buffer.words[b]), should.push(world.rare))
          else if (n % 3) (is.push(buffer.words[b]), should.push(world.time))
          wrong += is.join() !== should.join()
        }
      if (!world.away) assert.equal(shown.size, count, 'every one is drawn')
      for (const [n, how] of shown)
        if (how === 'again') assert.equal(second.has(n), apart.has(n), `small triangles of ${n}`)
      return { usual, wrong, written, changes, apart: apart.size }
    },
  }
}

test('Draws are repeated with the numbers of the present frame', () => {
  const { frame } = stage(300)
  const world = { view: [1, 2, 3], time: 0, looks: Array.from({ length: 300 }, (_, n) => n % 7) }
  frame(world)
  frame(world)
  for (let i = 0; i < 100; i++) {
    world.view = [i, 2 * i, 3]
    const { usual, wrong } = frame(world)
    assert.equal(wrong, 0)
    assert.ok(usual < 20, `${usual} the usual way`)
  }
})

test('A number that nobody announced is right from the first frame in which it changes', () => {
  const { frame } = stage(300)
  const world = { view: [1, 2, 3], time: 0, looks: Array.from({ length: 300 }, (_, n) => n % 7) }
  // Long still, as the place of a shadow map while somebody rests.
  for (let i = 0; i < 200; i++) frame(world)
  const wrong = []
  for (let i = 1; i < 60; i++) {
    world.time = i
    wrong.push(frame(world).wrong)
  }
  assert.equal(
    wrong.reduce((a, b) => a + b),
    0,
  )
})

test('Draws that are mirrored take the camera along as well as the others', () => {
  const { frame, list } = stage(
    600,
    () => false,
    (n) => n % 6 === 1,
  )
  const world = { view: [1, 2, 3], time: 0, looks: Array.from({ length: 600 }, (_, n) => n % 7) }
  let wrong = 0,
    most = 0
  for (let i = 1; i < 400; i++) {
    // At times only what is not mirrored gets another value, as when somebody walks straight on.
    world.view = i % 9 > 4 ? [i, 2 * i, i] : [...world.view.slice(0, 2), i]
    const found = frame(world)
    if (i < 30) continue
    wrong += found.wrong
    most = Math.max(most, found.usual)
  }
  assert.equal(wrong, 0)
  assert.equal(list.told.own, 0)
  assert.ok(most < 24, `${most} the usual way`)
})

test('When a number of a few draws first changes, only those are drawn the usual way', () => {
  const { frame, list } = stage(600, (n) => n % 50 === 7)
  const looks = Array.from({ length: 600 }, (_, n) => n % 7)
  const world = { view: [1, 2, 3], time: 0, rare: 0, looks }
  for (let i = 0; i < 200; i++) {
    world.view = [i, 2 * i, 3]
    world.time = i
    frame(world)
  }
  let wrong = 0
  for (let i = 200; i < 500; i++) {
    world.view = [i, 2 * i, 3]
    world.time = i
    world.rare = i
    const found = frame(world)
    assert.ok(found.usual < 40, `${found.usual} the usual way in frame ${i}`)
    // Each has its turn within 64 frames, so somebody notices by then.
    if (i > 266) wrong += found.wrong
  }
  assert.equal(wrong, 0)
  assert.equal(list.told.own, 0)
})

test('What moves in one draw alone is not carried over to others', () => {
  // Whichever it is: each has its turn at another time.
  for (const alone of [3, 17, 40, 50, 60]) {
    const { frame, list } = stage(300)
    const world = { view: [1, 2, 3], time: 0, looks: Array.from({ length: 300 }, () => 5) }
    for (let i = 0; i < 5; i++) frame(world)
    let wrong = 0
    for (let i = 1; i < 600; i++) {
      world.looks[alone] = 5 + i
      world.view = [i, 0, 0]
      const found = frame(world).wrong
      assert.ok(found <= 1, `${found} wrong in frame ${i}`)
      // It is asked ever more seldom whether others have its value again, and each time it has to be found anew.
      if (i > 300) wrong += found
    }
    assert.equal(wrong, 0)
    assert.equal(list.told.own, 1)
  }
})

test('Values that draws hold together split and stay right', () => {
  const { frame, list } = stage(300)
  const world = { view: [1, 2, 3], time: 0, looks: Array.from({ length: 300 }, (_, n) => n % 3) }
  for (let i = 0; i < 5; i++) frame(world)
  let wrong = 0
  for (let i = 1; i < 900; i++) {
    world.view = [i, 1, i % 5]
    if (i % 3) world.time = i
    if (i < 40) world.looks[7] = i
    const found = frame(world).wrong
    if (i > 80) wrong += found
  }
  assert.equal(wrong, 0)
  assert.equal(list.told.own, 0)
})

test('Numbers that came apart in one picture are right again after it, also when one leaps', () => {
  // As when something comes between two draws of one picture. Then all is as before.
  let odd = false
  const count = 300
  const s = stage(count, undefined, (n) => odd && n % 2 === 1)
  const world = { view: [1, 2, 3], time: 0, looks: new Array(count).fill(5), list: {} }
  const frames = (many) => Array.from({ length: many }, () => s.frame(world))
  frames(90)
  odd = true
  world.view = [4, 5, 6]
  frames(1)
  odd = false
  const settles = frames(20)
  assert.deepEqual(settles.filter(({ wrong }) => wrong).length, 0, 'the very next picture is right')
  for (let leap = 1; leap < 4; leap++) {
    world.view = [1000 * leap, 7, leap]
    const after = frames(100)
    assert.equal(
      after.filter(({ wrong }) => wrong).length,
      0,
      `leap ${leap}: no draw keeps the old view`,
    )
    const usual = after.reduce((sum, one) => sum + one.usual, 0) / after.length
    assert.ok(usual < 0.1 * count, `leap ${leap}: ${usual} of ${count} are drawn the usual way`)
  }
})

test('A name that comes apart again and again does not have all drawn the usual way', () => {
  const count = 300
  const s = stage(count)
  const looks = new Array(count).fill(5)
  const world = { view: [1, 2, 3], time: 0, looks, list: {} }
  let usual = 0
  const many = 1200
  for (let i = 0; i < many; i++) {
    // Every few pictures another one begins to move by itself, and goes on.
    for (let n = 0; n < Math.min(100, i / 10); n++) looks[3 * n] = i + n
    usual += s.frame(world).usual
  }
  assert.ok(usual / many < 0.5 * count, `${usual / many} of ${count} in a picture`)
  // And once nothing moves any more, a leap finds all of them right.
  for (let i = 0; i < 700; i++) s.frame(world)
  world.view = [9, 8, 7]
  for (let i = 0; i < 100; i++) assert.equal(s.frame(world).wrong, 0)
})

test('Draws that stay away for a while are repeated again once they are back', () => {
  for (const away of [() => true, (n) => n < 3, (n) => n % 2, (n) => n % 64 === 5]) {
    const { frame, list } = stage(300)
    const world = { view: [1, 2, 3], time: 0, looks: Array.from({ length: 300 }, (_, n) => n % 7) }
    let i = 0
    const go = (frames) => {
      for (const end = i + frames; i < end; i++) {
        world.view = [i, 2 * i, 3]
        world.time = i
        frame(world)
      }
    }
    go(90)
    for (let round = 0; round < 3; round++) {
      world.away = away
      go(20)
      world.away = undefined
      go(20)
    }
    assert.equal(list.told.own, 0)
  }
})

test('Whoever leaves comes back alone, in the place it had', () => {
  const { frame, list } = stage(300)
  const world = { view: [1, 2, 3], time: 0, looks: Array.from({ length: 300 }, (_, n) => n % 7) }
  let last
  const go = (i) => {
    world.view = [i, 2 * i, 3]
    world.time = i
    const { usual, wrong } = frame(world)
    // Nobody can know that the time will move until it does.
    if (i > 5) assert.equal(wrong, 0)
    return usual
  }
  for (let i = 1; i < 90; i++) last = go(i)
  assert.ok(last < 20)
  const size = () =>
    list
      .play()
      .find(({ full }) => full.length)
      .full.find(({ buffer }) => buffer).buffer.size
  const before = size()
  for (let i = 90; i < 900; i++) {
    list.leave(i % 300)
    const usual = go(i)
    assert.ok(usual < 24, `${usual} the usual way`)
  }
  assert.equal(size(), before)
})

test('With another list all is written down again, and nothing drawn the usual way', () => {
  const { frame, list } = stage(300)
  const world = { view: [1, 2, 3], time: 0, looks: Array(300).fill(1), list: { was: 1 } }
  for (let i = 0; i < 90; i++) frame(world)
  const now = { was: 0 }
  list.renew(world.list, now)
  world.list = now
  const { usual, wrong } = frame(world)
  assert.equal(wrong, 0)
  assert.ok(usual < 20, `${usual} the usual way`)
})

test('What draws while something moves is written down before, not in the first moving picture', () => {
  const { frame } = stage(640)
  const looks = Array.from({ length: 640 }, (_, n) => n % 7)
  const world = { view: [1, 2, 3], time: 0, looks }
  for (let i = 0; i < 45; i++) {
    const { wrong, written } = frame(world)
    assert.equal(wrong, 0)
    if (i > 3) assert.ok(written <= 60, `${written} written down at rest in picture ${i}`)
  }
  for (let i = 1; i < 20; i++) {
    world.view = [i, 2 * i, 3]
    world.time = i
    const { wrong, written } = frame(world)
    assert.equal(wrong, 0)
    assert.ok(written <= 60, `${written} of 640 written down in moving picture ${i}`)
  }
})

test('A mirror that lives for a few pictures writes nothing down for later', () => {
  const { frame, copy } = stage(640)
  const looks = Array.from({ length: 640 }, (_, n) => n % 7)
  const world = { view: [1, 2, 3], time: 0, looks }
  for (let i = 0; i < 40; i++) frame(world)
  copy()
  for (let i = 0; i < 8; i++) {
    const { wrong, written } = frame(world)
    assert.equal(wrong, 0)
    if (i > 3) assert.equal(written, 0, `picture ${i}`)
  }
})

test('What gets other pictures in every frame does not have the others written down again', () => {
  const { frame } = stage(600)
  const looks = Array.from({ length: 600 }, (_, n) => n % 7)
  const world = { view: [1, 2, 3], time: 0, looks, sharper: (n) => n % 60 === 7 }
  let most = 0
  for (let i = 0; i < 300; i++) {
    world.view = [i, 2 * i, 3]
    const { wrong, written } = frame(world)
    assert.equal(wrong, 0)
    if (i > 20 && i < 100) most = Math.max(most, written)
    // They are done, and go back to where they were.
    if (i === 100) world.sharper = () => false
  }
  assert.ok(most <= 30, `${most} written down`)
  let later = 0
  for (let i = 0; i < 100; i++) later += frame(world).written
  assert.equal(later, 0)
})

test('What gets another picture only now and then stays where it is', () => {
  const { frame } = stage(640)
  const looks = Array.from({ length: 640 }, (_, n) => n % 7)
  const world = { view: [1, 2, 3], time: 0, looks }
  for (let i = 0; i < 20; i++) frame(world)
  // After a jump: three others in every frame, each of them three times, some ten frames apart.
  let all = 0
  for (let i = 0; i < 200; i++) {
    world.sharper = (n) => [0, 10, 21].some((late) => i >= late && Math.floor(n / 3) === i - late)
    const { wrong, written } = frame(world)
    assert.equal(wrong, 0)
    all += written
  }
  assert.ok(all / 200 < 110, `${all / 200} written down in a frame`)
})

test('Numbers that the last frame was drawn with are left alone', () => {
  const { frame, list, filled } = stage(300)
  const world = { view: [1, 2, 3], time: 0, looks: Array.from({ length: 300 }, (_, n) => n % 7) }
  const drawnWith = () =>
    new Set(list.play().flatMap(({ full }) => full.flatMap(({ buffer }) => buffer ?? [])))
  for (let i = 0; i < 90; i++) frame(world)
  let before = drawnWith()
  for (let i = 1; i < 90; i++) {
    world.view = [i, 2 * i, 3]
    world.time = i
    if (i % 9 === 0) world.looks[i] = i
    filled.clear()
    frame(world)
    if (i > 5) for (const one of before) assert.ok(!filled.has(one), `written over in frame ${i}`)
    before = drawnWith()
    assert.ok(before.size < 2)
  }
  // At rest nothing is written.
  for (let i = 0; i < 700; i++) frame(world)
  filled.clear()
  for (let i = 0; i < 70; i++) frame(world)
  assert.equal(filled.size, 0)
})

test('Few of the draws that are repeated are due with the next frame', () => {
  const { frame, list } = stage(400)
  const looks = Array.from({ length: 400 }, (_, n) => n % 7)
  let due = 0
  for (let i = 0; i < 200; i++) {
    frame({ view: [i, 2, 3], time: i, looks })
    if (i >= 100) for (let n = 0; n < 400; n++) due += +list.due(n)
  }
  assert.ok(due < 100 * 60, `${due / 100} of 400`)
})

const shows = {
  to: { index: 'what shows', draws: 'how much of it' },
  into: () => ({}),
  draw() {},
  small: (n) => ~n,
}

test('The way of drawing changes only where the next draw has another', () => {
  const small = { made: {} }
  const { frame } = stage(600, undefined, undefined, { shows, small })
  const looks = Array(600).fill(0)
  let last
  for (let i = 0; i < 20; i++) last = frame({ list: shows.to.index, view: [i, 2, 3], time: i, looks })
  assert.ok(last.usual < 40)
  // Each draw is there twice. In their own order, with the small ones between, it was 1,200.
  assert.ok(last.changes <= 150, `${last.changes} changes for 600 draws`)
})

test('What was drawn once is repeated, also if the eye and the clock moved meanwhile', () => {
  const { frame } = stage(300)
  const looks = Array(300).fill(1)
  assert.equal(frame({ view: [1, 2, 3], time: 0, looks }).usual, 300)
  const { usual, wrong } = frame({ view: [4, 5, 6], time: 1, looks })
  assert.equal(wrong, 0)
  assert.ok(usual < 24, `${usual} the usual way in the second picture`)
})

test('Another camera begins with what one knows, and leaves that one as it is', () => {
  const count = 300
  const { frame, copy, now } = stage(count, (n) => n % 50 === 7)
  const world = {
    view: [1, 2, 3],
    time: 0,
    rare: 5,
    looks: Array.from({ length: count }, (_, n) => n % 7),
  }
  for (let i = 0; i < 6; i++) frame({ ...world, view: [i, 2, 3], time: i })
  const back = copy()
  for (let i = 0; i < 8; i++) {
    const { usual, wrong } = frame({ ...world, view: [90 + i, 7, i], time: 40 + i })
    assert.equal(wrong, 0, `picture ${i}`)
    assert.equal(now().told.searched, 0, 'it looks anew for whom to watch')
    assert.ok(usual < 0.2 * count, `${usual} of ${count} drawn the usual way in picture ${i}`)
  }
  back()
  const { usual, wrong } = frame({ ...world, view: [6, 2, 3], time: 6 })
  assert.equal(wrong, 0)
  assert.ok(usual < 0.2 * count)
})

// `destroy` of any buffer fails above, so growing is held by every test in here.
test('A camera that ends in the middle of a picture leaves its numbers until that is handed over', () => {
  const { frame, list, filled, dropped } = stage(300)
  const world = { view: [1, 2, 3], time: 0, looks: Array.from({ length: 300 }, (_, n) => n % 7) }
  for (let i = 0; i < 5; i++) frame({ ...world, time: i })
  list.end()
  for (const buffer of filled) assert.ok(dropped.includes(buffer))
})

test('A finish for small triangles that comes late is taken up a few parts at a time, and none goes missing', () => {
  const small = {}
  const { frame, list } = stage(600, undefined, undefined, { shows, small })
  const world = { view: [1, 2, 3], looks: Array.from({ length: 600 }, (_, n) => n % 7) }
  // What it draws from are the lists of what shows.
  Object.assign(world, { list: shows.to.index })
  let time = 0
  const next = () => frame({ ...world, time: time++ })
  for (let i = 0; i < 100; i++) next()
  // Some are written now and then, as each part has its turn.
  let before = list.told.made,
    calm = 0
  for (let i = 0; i < 80; i++) {
    assert.equal(next().apart, 0)
    calm = Math.max(calm, list.told.made - before)
    before = list.told.made
  }
  small.made = { label: 'at the corners' }
  let most = 0,
    apart = 0
  for (let i = 0; i < 60; i++) {
    ;({ apart } = next())
    most = Math.max(most, list.told.made - before)
    before = list.told.made
  }
  assert.equal(apart, 600, 'all have it in the end')
  assert.ok(most <= calm + 4, `${most} lists written in one picture, ${calm} before`)
})
