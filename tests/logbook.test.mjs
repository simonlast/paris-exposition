import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bytesOf, openVisit, paces, watchCard } from '../src/app/logbook.ts'

const shelfOf = () => {
  const kept = new Map()
  return {
    kept,
    getItem: (k) => kept.get(k) ?? null,
    setItem: (k, v) => void kept.set(k, v),
    removeItem: (k) => void kept.delete(k),
  }
}

test('a visit that fell outlives a row of reloads, and the log stays small', () => {
  const keeps = shelfOf()
  openVisit(keeps, 'a').ended('fell')
  for (let i = 0; i < 20; i++) {
    const visit = openVisit(keeps, 'b' + i)
    for (let k = 0; k < 500; k++) {
      visit.event('e'.repeat(1000))
      visit.second('s'.repeat(1000))
    }
  }
  const ids = JSON.parse(keeps.getItem('paris-log')).map((v) => v.id)
  assert.equal(ids.length, 6)
  assert.equal(ids[0], 'a')
  assert.equal(ids.at(-1), 'b19')
  assert.ok([...keeps.kept.keys()].every((k) => k === 'paris-log' || ids.includes(k.split(' ')[1])))
  assert.ok([...keeps.kept.values()].join('').length < 600_000)
})

test('the next visit knows whether the one before said goodbye', () => {
  const keeps = shelfOf()
  assert.equal(openVisit(keeps, 'a').before, undefined)
  const b = openVisit(keeps, 'b')
  assert.equal(b.before.left, undefined)
  b.ended('left')
  assert.equal(openVisit(keeps, 'c').before.left, true)
  // Two tabs don't undo what the other wrote.
  b.ended('fell')
  assert.deepEqual(
    JSON.parse(keeps.getItem('paris-log')).map((v) => v.id),
    ['a', 'b', 'c'],
  )
})

test('a browser that keeps nothing breaks nothing', () => {
  const full = {
    getItem: () => '{broken',
    removeItem() {},
    setItem() {
      throw Error('full')
    },
  }
  const visit = openVisit(full, 'a')
  visit.event('one')
  visit.second('two')
  visit.ended('fell')
})

test('pictures count with their smaller sizes, layers and samples', () => {
  assert.equal(bytesOf({ size: [4, 4], format: 'rgba8unorm' }), 64)
  assert.equal(bytesOf({ size: [4, 4], format: 'rgba8unorm', mipLevelCount: 3 }), 84)
  assert.equal(bytesOf({ size: [4, 4, 2], format: 'bc7-rgba-unorm' }), 32)
  assert.equal(bytesOf({ size: { width: 8, height: 8 }, format: 'depth32float', sampleCount: 4 }), 1024)
  assert.equal(bytesOf({ size: [2, 2], format: 'rg11b10ufloat' }), 16)
  assert.equal(bytesOf({ size: [2, 2], format: 'rgba16float' }), 32)
})

test('it tells what a card holds, what it refuses and why it was lost', async () => {
  globalThis.GPUBuffer = class {
    destroy() {}
  }
  let lose, refuse
  const device = {
    queue: { writeBuffer() {}, writeTexture() {}, onSubmittedWorkDone: () => new Promise(() => {}) },
    createBuffer: () => new globalThis.GPUBuffer(),
    createTexture: () => ({}),
    createRenderPipelineAsync: async () => ({}),
    createComputePipelineAsync: async () => ({}),
    addEventListener: (_, f) => (refuse = f),
    lost: new Promise((done) => (lose = done)),
  }
  const adapter = { info: { vendor: 'apple' }, limits: {}, requestDevice: async () => device }
  const gpu = { requestAdapter: async () => adapter },
    told = []
  const card = watchCard(gpu, (text) => told.push(text))
  assert.equal(card.now(0), 'no card yet')
  const given = await (await gpu.requestAdapter()).requestDevice()
  const one = given.createBuffer({ size: 600 * 1048576, usage: 128 })
  given.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
  given.queue.writeBuffer(one, 0, new Float32Array(262144))
  assert.match(card.now(0), /holds 604 MB \(buffers 600, rgba8unorm 4\), sent 1 MB/)
  one.destroy()
  one.destroy()
  assert.match(card.now(2000), /silent for 2000 ms, holds 4 MB/)
  for (let i = 0; i < 3; i++) refuse({ error: new RangeError('no room') })
  lose({ reason: 'unknown', message: 'gone' })
  await new Promise((done) => setTimeout(done))
  assert.equal(told.filter((t) => t.includes('no room')).length, 1)
  assert.match(told.at(-1), /CARD LOST, reason "unknown": gone. It held 4 MB/)
  delete globalThis.GPUBuffer
})

test('the pace tells the slow place first, and what made its pictures late', () => {
  const pace = paces()
  const at = (x, gap, held, page = 5, card = 9) => {
    pace.drew({ x, z: 0, aloft: false, gap, page, held, moved: 0, dots: '10x10' })
    pace.card(card)
  }
  for (let i = 0; i < 50; i++) at(0, 16.7, false)
  for (let i = 0; i < 50; i++) at(100, 40, i < 35, i < 45 ? 5 : 30, i > 33 && i < 39 ? 30 : 9)
  const [slow, quick] = pace.text().split('\n')
  assert.match(slow, /^near 105,0: 25.0 a second over 50 pictures, half up to 50 ms/)
  assert.match(slow, /late 50 \(card 40, page 5, other 5\), each takes the page 7.5, the card 11.1 ms/)
  assert.match(quick, /^near 0,0: 59.9 a second .* late 0 /)
  for (let i = 0; i < 100; i++) at(1000 + 20 * i, 16, false)
  assert.equal(pace.text().split('\n').length, 30)
})

test('A flight leaves the places where somebody walked in the log', () => {
  const pace = paces()
  const at = (x, aloft) =>
    pace.drew({ x, z: 0, aloft, gap: 20, page: 5, held: false, moved: 0, dots: '10x10' })
  for (let i = 0; i < 20; i++) at(0, false)
  for (let x = 0; x < 3000; x += 2) at(x, true)
  const lines = pace.text().split('\n')
  assert.ok(lines.some((line) => /^near 0,0: .* over 20 pictures/.test(line)))
  assert.equal(lines.length, 1 + 15)
})

test('pictures that were only moved are never told as drawn ones', () => {
  const pace = paces()
  for (let i = 0; i < 30; i++) {
    const place = { x: 0, z: 0, aloft: false, page: 5, held: false, dots: '10x10' }
    pace.drew({ ...place, gap: 100 / 3, moved: 1 })
    // The card is told of each of its two parts.
    pace.card(12)
    pace.card(14)
  }
  const [line] = pace.text().split('\n')
  assert.match(line, /: 30\.0 a second over 30 pictures, and 30\.0 a second only moved,/)
  assert.match(line, /the card 26\.0 ms/)
})
