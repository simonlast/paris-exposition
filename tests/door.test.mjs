import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bench, isComing } from '../src/marquetry/ahead.ts'
import { behindOf, doorOf, markOf } from '../tools/door.mjs'
import { keyOf } from '../tools/shown.mjs'

// It lets go of what it has read after some seconds, which no test waits for.
const later = globalThis.setTimeout
globalThis.setTimeout = (then, ms) => {
  const timer = later(then, ms)
  return ms > 1000 ? timer.unref() : timer
}
const wayOf = (name) => ({
  layout: [0],
  vertex: { module: name, entryPoint: 'main', buffers: [] },
  primitive: { topology: 'triangle-list' },
})
const ways = ['wall', 'sky', 'grass', 'lamp'].map(wayOf)
const file = { layouts: [{ entries: [] }], ways }

test('what shows nothing at the gate comes last, in its own order', () => {
  const behind = [markOf(wayOf('lamp')), 'a program that is gone', markOf(wayOf('sky'))]
  const { door, ways } = doorOf(file, behind)
  assert.equal(door, 2)
  assert.deepEqual(
    ways.map((way) => way.vertex.module),
    ['wall', 'grass', 'lamp', 'sky'],
  )
  // One that changed has another mark, and the door waits for it.
  assert.equal(doorOf(file, [markOf({ ...wayOf('sky'), layout: [1] })]).door, 4)
})

test('what a Mac counted decides on what comes behind the door', () => {
  const inEye = (name) => ({ ...wayOf(name), multisample: { count: 4 } })
  const names = ['wall', 'floor', 'hidden', 'street']
  const ways = [...names.map(inEye), ...['light', 'joined', 'joined shade'].map(wayOf)]
  const read = (name) => (name.startsWith('joined') ? `${name} joinedShift` : name)
  const keys = (...some) => some.map((i) => keyOf(ways[i], read))
  const count = {
    // The walk needs the street, and nobody drew with it at the gate.
    drawn: keys(0, 1, 2, 4, 5, 6),
    // The light and one joined group showed in pictures that are drawn only once.
    ever: keys(0, 1, 2, 4, 6),
    standing: keys(0, 1),
  }
  assert.deepEqual(behindOf({ ways }, read, count), [ways[3], ways[2], ways[5]].map(markOf))
  // Those that paint no more than a spot come first of all, the largest before the others.
  const few = Object.fromEntries(keys(0, 1).map((key, i) => [key, [30, 200][i]]))
  assert.deepEqual(
    behindOf({ ways }, read, { ...count, few }),
    [ways[1], ways[0], ways[3], ways[2], ways[5]].map(markOf),
  )
  // A count that knows them by other names is of no use.
  assert.deepEqual(behindOf({ ways }, read, { ...count, standing: ['other'] }), [])
})

test('a draw may be left out until its program is made, but never for good', async () => {
  const asked = new Map()
  const device = {
    createBindGroupLayout: (text) => ({ text }),
    createPipelineLayout: () => ({}),
    createShaderModule: ({ code }) => ({ code, getCompilationInfo: async () => ({ messages: [] }) }),
    createRenderPipeline: ({ vertex }) => ({ at: 'once', code: vertex.module.code }),
    createRenderPipelineAsync: ({ vertex }) =>
      new Promise((done, fail) => asked.set(vertex.module.code.split('\n').at(-1), { done, fail })),
  }
  const makes = bench(device)
  const door = doorOf(
    file,
    ['sky', 'grass', 'lamp'].map((name) => markOf(wayOf(name))),
  )
  let open = false
  const ready = makes.ahead(door, (name) => name).then(() => (open = true))
  const turn = () => new Promise((done) => setTimeout(done, 20))
  await turn()
  // Those behind the door take nothing from the first.
  assert.deepEqual([...asked.keys()], ['wall'])
  assert.ok(!open)
  asked.get('wall').done({ code: 'wall' })
  await ready
  const drawn = (name, waits) =>
    makes.pipeline(
      {
        ...wayOf(name),
        layout: makes.layout([makes.group({ entries: [] })]),
        vertex: { ...wayOf(name).vertex, module: makes.shader(name) },
      },
      waits,
    )
  assert.deepEqual(drawn('wall', true), { code: 'wall' })
  const sky = drawn('sky', true)
  assert.ok(isComing(sky) && !sky.over)
  // What is drawn only once can't wait.
  assert.equal(drawn('grass', false).at, 'once')
  await turn()
  // While the first view is still drawn, the card is left alone.
  assert.deepEqual([...asked.keys()], ['wall'])
  const behind = makes.behind()
  await turn()
  // They come one by one, so that no picture has to wait for all of their texts.
  assert.deepEqual([...asked.keys()], ['wall', 'sky'])
  await new Promise((done) => setTimeout(done, 400))
  asked.get('sky').done({ code: 'sky' })
  // A card that can't make one ahead is asked again when it is drawn.
  asked.get('lamp').fail(Error('no'))
  await behind
  assert.ok(sky.over)
  assert.deepEqual(drawn('sky', true), { code: 'sky' })
  assert.equal(drawn('lamp', true).at, 'once')
})

test('what a picture lacks is made first, and whoever waits has more made at a time', async () => {
  const asked = []
  let made = []
  const device = {
    createBindGroupLayout: (text) => ({ text }),
    createPipelineLayout: () => ({}),
    createShaderModule: ({ code }) => ({ code, getCompilationInfo: async () => ({ messages: [] }) }),
    createRenderPipeline: () => ({ at: 'once' }),
    createRenderPipelineAsync: ({ vertex }) => {
      asked.push(vertex.module.code.split('\n').at(-1))
      return new Promise((done) => made.push(() => done({ code: vertex.module.code })))
    },
  }
  const makes = bench(device)
  const names = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
  const turn = (ms = 20) => new Promise((done) => setTimeout(done, ms))
  await makes.ahead({ layouts: file.layouts, ways: names.map(wayOf), door: 0 }, (name) => name)
  assert.deepEqual(asked, [])
  const drawn = (name) =>
    makes.pipeline(
      {
        ...wayOf(name),
        layout: makes.layout([makes.group({ entries: [] })]),
        vertex: { ...wayOf(name).vertex, module: makes.shader(name) },
      },
      true,
    )
  let ended = 0
  const end = () => ended++
  void makes.behind(1).then(end)
  await turn()
  assert.deepEqual(asked, ['a'])
  const lacked = drawn('g')
  assert.ok(isComing(lacked))
  made.shift()()
  await turn()
  assert.deepEqual(asked, ['a', 'g'])
  // Somebody waits: three at a time, and all at once.
  void makes.behind(3, true).then(end)
  await turn()
  assert.deepEqual(asked, ['a', 'g', 'b', 'c'])
  while (made.length) {
    for (const one of made.splice(0)) one()
    await turn()
  }
  assert.deepEqual([...asked].sort(), names)
  assert.equal(ended, 2)
  assert.ok(lacked.over && !isComing(drawn('g')))
  // More that a second file knows.
  await makes.ahead({ layouts: file.layouts, ways: ['h', 'i'].map(wayOf), door: 0 }, (name) => name)
  void makes.behind().then(end)
  await turn()
  assert.equal(asked.at(-1), 'i')
  made.shift()()
  await turn()
  assert.equal(ended, 3)
})
