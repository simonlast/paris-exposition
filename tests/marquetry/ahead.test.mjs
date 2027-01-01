// What only saves time is made last, one after another, and never holds anybody up.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bench } from '../../src/marquetry/ahead.ts'

globalThis.GPUShaderStage ??= { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 }
const turn = () => new Promise((done) => setTimeout(done))
/** A card that makes ways only when told to. */
function card() {
  const open = []
  const device = {
    createBindGroupLayout: (of) => ({ of }),
    createPipelineLayout: (of) => ({ of }),
    createShaderModule: ({ code }) => ({ code, getCompilationInfo: async () => ({ messages: [] }) }),
    createRenderPipeline: ({ label }) => ({ label }),
    createRenderPipelineAsync: ({ label }) =>
      new Promise((done, refuse) => open.push({ label, done: () => done({ label }), refuse })),
  }
  const makes = bench(device)
  const way = (label) => ({
    label,
    layout: makes.layout([makes.group({ entries: [] })]),
    vertex: { module: makes.shader('first ' + label) },
    fragment: { module: makes.shader('second ' + label), targets: [] },
  })
  return { makes, open, way }
}
test('Two that only save time are made one after the other', async () => {
  const { makes, open, way } = card(),
    came = []
  for (const n of ['a', 'b'])
    makes.extra(
      () => way(n),
      (made) => came.push(made.label),
    )
  await turn()
  assert.deepEqual(
    open.map(({ label }) => label),
    ['a'],
  )
  open[0].done()
  await turn()
  assert.deepEqual(came, ['a'])
  assert.equal(open[1].label, 'b')
  assert.equal(makes.owes(), true)
  open[1].done()
  await turn()
  assert.equal(makes.owes(), false)
  // No first picture needs them, so they are only told to who asks for all.
  assert.equal(makes.ways(String).ways.length, 0)
  assert.deepEqual(
    makes.ways(String, true).ways.map(({ label }) => label),
    ['a', 'b'],
  )
})
test('One that a file had made ahead is there at once, and made once', async () => {
  const { makes, open, way } = card()
  const file = {
    layouts: [{ entries: [] }],
    ways: [
      {
        ...way('a'),
        layout: [0],
        vertex: { module: 'first a' },
        fragment: { module: 'second a', targets: [] },
      },
    ],
  }
  const ahead = makes.ahead(file, (name) => name)
  await turn()
  open[0].done()
  await ahead
  let made
  makes.extra(
    () => way('a'),
    (one) => (made = one.label),
  )
  await turn()
  assert.equal(made, 'a')
  assert.equal(open.length, 1)
  assert.equal(makes.owes(), false)
})
test('They wait for the door and for all that comes right behind it', async () => {
  const { makes, open, way } = card()
  const told = (n) => ({
    ...way(n),
    layout: [0],
    vertex: { module: 'first ' + n },
    fragment: { module: 'second ' + n, targets: [] },
  })
  let came = false
  const ahead = makes.ahead(
    { layouts: [{ entries: [] }], ways: [told('door'), told('later')], door: 1 },
    (n) => n,
  )
  makes.extra(
    () => way('small'),
    () => (came = true),
  )
  const next = async (label) => {
    await turn()
    assert.deepEqual(
      open.splice(0).map((one) => (one.done(), one.label)),
      label,
    )
    await turn()
  }
  await next(['door'])
  await ahead
  await next([])
  const behind = makes.behind()
  await next(['later'])
  await behind
  await next(['small'])
  assert.equal(came, true)
})
test('They wait again while a later file is made, and go on after it', async () => {
  const { makes, open, way } = card()
  const file = (n) => ({
    layouts: [{ entries: [] }],
    ways: [{ ...way(n), layout: [0], vertex: { module: n }, fragment: { module: n, targets: [] } }],
  })
  const first = makes.ahead(file('first'), (n) => n)
  await turn()
  open.shift().done()
  await first
  const second = makes.ahead(file('second'), (n) => n)
  let came = false
  makes.extra(
    () => way('small'),
    () => (came = true),
  )
  await turn()
  assert.deepEqual(
    open.map(({ label }) => label),
    ['second'],
  )
  open.shift().done()
  await second
  await turn()
  open.shift().done()
  await turn()
  assert.equal(came, true)
})
test('One that the card refuses is done without, and the next has its turn', async () => {
  const { makes, open, way } = card(),
    came = []
  for (const n of ['a', 'b'])
    makes.extra(
      () => way(n),
      (made) => came.push(made.label),
    )
  makes.extra(
    () => undefined,
    () => assert.fail(),
  )
  await turn()
  open[0].refuse(Error('too much'))
  await turn()
  open[1].done()
  await turn()
  assert.deepEqual(came, ['b'])
  assert.equal(makes.owes(), false)
})

test('Behind the door a picture never waits for a way that nobody asked for', async () => {
  const { makes, open, way } = card()
  const file = (n) => ({
    layouts: [{ entries: [] }],
    ways: [{ ...way(n), layout: [0], vertex: { module: n }, fragment: { module: n, targets: [] } }],
  })
  const first = makes.ahead(file('first'), (n) => n)
  await turn()
  open.shift().done()
  await first
  // Before the door is open nothing may be left out of the first view.
  assert.equal(makes.pipeline(way('gate'), true).label, 'gate')
  let whole = 0
  await makes.behind(() => whole++)
  // What is drawn only once is still made at once.
  assert.equal(makes.pipeline(way('sky'), false).label, 'sky')
  const rare = way('rare'),
    odd = way('odd')
  const left = makes.pipeline(rare, true)
  assert.equal(left.over, false)
  assert.equal(makes.pipeline(rare, true), left)
  assert.equal(makes.pipeline(odd, true).over, false)
  assert.deepEqual(
    open.map(({ label }) => label),
    ['rare', 'odd'],
    'each is made once, beside the pictures',
  )
  open.shift().done()
  await turn()
  assert.equal(left.over, true)
  assert.equal(makes.pipeline(rare, true).label, 'rare')
  assert.ok(makes.lacks() && !whole)
  // One that the card refuses there is tried once more in the old way, and not for ever.
  open.shift().refuse(Error('too much'))
  await turn()
  assert.ok(!makes.lacks() && whole === 1)
  assert.equal(makes.pipeline(odd, true).label, 'odd')
  assert.equal(open.length, 0)
})
test('What a later file has asked for is not made twice when a picture needs it first', async () => {
  const { makes, open, way } = card()
  const file = (n) => {
    const { layout, ...told } = way(n)
    return {
      layouts: [{ entries: [] }],
      ways: [
        {
          ...told,
          layout: [0],
          vertex: { module: 'first ' + n },
          fragment: { module: 'second ' + n, targets: [] },
        },
      ],
    }
  }
  const first = makes.ahead(file('first'), (n) => n)
  await turn()
  open.shift().done()
  await first
  await makes.behind()
  const later = makes.ahead(file('later'), (n) => n)
  await turn()
  assert.equal(makes.pipeline(way('later'), true).over, false)
  assert.equal(open.length, 1)
  open.shift().done()
  await later
  await turn()
  assert.equal(makes.pipeline(way('later'), true).label, 'later')
  assert.equal(makes.told.late, 1)
})

test('What a picture lacks most is made next, and else the file keeps its order', async () => {
  const { makes, open, way } = card()
  const told = (n) => ({
    ...way(n),
    layout: [0],
    vertex: { module: 'first ' + n },
    fragment: { module: 'second ' + n, targets: [] },
  })
  const names = ['door', 'a', 'b', 'c', 'pool', 'crown']
  const ahead = makes.ahead({ layouts: [{ entries: [] }], ways: names.map(told), door: 1 }, (n) => n, 1)
  await turn()
  open.shift().done()
  await ahead
  const behind = makes.behind()
  await new Promise((done) => setTimeout(done, 20))
  const lacks = (n, many) => makes.leave(makes.pipeline(way(n), true), many)
  const next = async () => {
    const [{ label, done }] = open.splice(0)
    done()
    await turn()
    return label
  }
  // One leaps while the first is under way. Of `c` nothing is in sight, as of most.
  lacks('c', 0)
  lacks('crown', 5000)
  lacks('pool', Infinity)
  // A mirror sees nothing of it, which doesn't matter.
  lacks('crown', 0)
  assert.equal(await next(), 'a')
  assert.equal(await next(), 'pool')
  assert.equal(await next(), 'crown')
  assert.equal(await next(), 'b')
  assert.equal(await next(), 'c')
  await behind
})

test('Behind the door as many are made at once as the page has room for, and more while a picture lacks one', async () => {
  const { makes, open, way } = card()
  const told = (n) => ({
    ...way(n),
    layout: [0],
    vertex: { module: 'first ' + n },
    fragment: { module: 'second ' + n, targets: [] },
  })
  const names = Array.from({ length: 12 }, (_, i) => 'way ' + i)
  await makes.ahead({ layouts: [{ entries: [] }], ways: names.map(told), door: 0 }, (n) => n)
  let pace = 1,
    more = 4
  const behind = makes.behind(undefined, (lacks) => (lacks ? Math.max(pace, more) : pace))
  const later = () => new Promise((done) => setTimeout(done, 700))
  await later()
  assert.equal(open.length, 1, 'whoever moves is held up by one at most')
  // One of them would show in the picture of now.
  const lacks = makes.pipeline(way('way 9'), true)
  assert.equal(lacks.over, false)
  makes.leave(lacks, 500)
  await new Promise((done) => setTimeout(done, 120))
  assert.equal(open.length, 2)
  assert.equal(open[1].label, 'way 9', 'that one comes next')
  more = 1
  await later()
  assert.equal(open.length, 2, 'or one by one all the same')
  pace = 8
  await later()
  await later()
  assert.equal(open.length, 8)
  for (let i = 0; i < 12; i++) {
    open.shift()?.done()
    await new Promise((done) => setTimeout(done, 60))
  }
  await behind
  assert.equal(open.length, 0)
})
