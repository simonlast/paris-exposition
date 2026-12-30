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
  // Every page asks for them itself.
  assert.equal(makes.ways(String).ways.length, 0)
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
