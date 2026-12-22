import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { denser, finer, loose } from '../tools/proof/detail.js'
import {
  ledger,
  atRest,
  compare,
  difference,
  flicker,
  patches,
  seen,
  slowest,
} from '../tools/proof/measure.js'
import { clips, flights, places, stills, surprises } from '../tools/proof/views.mjs'
import { costs, summary } from '../tools/proof/score.mjs'
import { page } from '../tools/proof/scorePage.mjs'

const order = ['old', 'new', 'new', 'old', 'old', 'new', 'new', 'old']
const runs = (value) => order.map((side, i) => ({ side, value: value(side, i) }))

test('a real difference between versions is found, and noise is not called one', () => {
  const noise = [1, 1.04, 0.98, 1.02, 0.97, 1.01, 1.03, 0.99]
  const faster = compare(runs((s, i) => (s === 'old' ? 100 : 70) * noise[i]))
  assert.equal(faster.verdict, 'new is lower')
  assert.ok(Math.abs(faster.ratio - 0.7) < 0.03)
  const rough = [1, 1.3, 0.8, 1.2, 0.9, 1.25, 1, 1.1]
  assert.equal(compare(runs((_, i) => 100 * rough[i])).verdict, 'not shown')
  assert.equal(compare(runs(() => 100)).verdict, 'the same within 5%')
  // A machine that slows down steadily does not make either version look worse.
  assert.ok(Math.abs(compare(runs((_, i) => 100 * 1.05 ** i)).ratio - 1) < 1e-9)
  assert.equal(slowest([...Array(19).fill(1), 50]), 50)
})

const w = 96,
  h = 64
const picture = (f) => {
  const data = new Uint8ClampedArray(4 * w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set([...f(x, y), 255], 4 * (y * w + x))
  return data
}
test('the difference people see is nought for the same picture and lies where the change is', () => {
  const plain = picture((x, y) => [90 + x, 120, 60 + y])
  const spot = picture((x, y) => (x >= 64 && y < 32 ? [220, 40, 40] : [90 + x, 120, 60 + y]))
  const a = seen(plain, w, h, 59)
  assert.equal(Math.max(...difference(a, seen(plain, w, h, 59))), 0)
  const map = difference(a, seen(spot, w, h, 59))
  const [worst] = patches(map, w, h)
  assert.deepEqual([worst.x, worst.y], [64, 0])
  assert.ok(worst.value > 0.4)
  const black = seen(
      picture(() => [0, 0, 0]),
      w,
      h,
      59,
    ),
    white = seen(
      picture(() => [255, 255, 255]),
      w,
      h,
      59,
    )
  assert.ok(Math.abs(difference(black, white)[2000] - 0.968) < 0.01)
})
test('a steady mistake does not count as flicker, a restless one does', () => {
  const f = (v) => Float32Array.from(v)
  const truth = [f([0.2, 0.5]), f([0.3, 0.5])]
  const steady = flicker(f([0.4, 0.5]), f([0.3, 0.5]), truth[1], truth[0])
  assert.ok(Math.max(...steady) < 1e-6)
  assert.ok(flicker(f([0.3, 0.9]), f([0.2, 0.5]), truth[1], truth[0])[1] > 0.39)
})

test('finer shapes are closed, larger by the square, and stay where they were', () => {
  for (const n of [2, 3, 5]) {
    const g = new T.SphereGeometry(1, 24, 16)
    // One closed skin: corners at the same place count as one.
    const before = g.index.count
    g.setDrawRange(30, 60)
    finer(g, n)
    assert.equal(g.index.count, before * n * n)
    assert.deepEqual([g.drawRange.start, g.drawRange.count], [30 * n * n, 60 * n * n])
    const { position } = g.attributes
    let most = 0
    const edges = new Map()
    const key = (i) => [0, 1, 2].map((k) => Math.round(position.getComponent(i, k) * 1e5) + 0).join()
    for (let i = 0; i < position.count; i++)
      most = Math.max(most, Math.hypot(position.getX(i), position.getY(i), position.getZ(i)))
    assert.ok(most < 1.004)
    for (let i = 0; i < g.index.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => key(g.index.array[i + k]))
      for (const [p, q] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        const e = p < q ? p + '|' + q : q + '|' + p
        edges.set(e, (edges.get(e) ?? 0) + 1)
      }
    }
    assert.ok(
      [...edges.values()].every((v) => v === 2),
      'a gap at ' + n,
    )
  }
  // Boxes keep hard edges as separate corners. They must still meet.
  const box = finer(new T.BoxGeometry(1, 1, 1), 3)
  const { position } = box.attributes
  const places = new Set()
  for (let i = 0; i < position.count; i++)
    places.add([0, 1, 2].map((k) => position.getComponent(i, k).toFixed(6)).join())
  // The corners, two on each edge, two on the diagonal of each face, one in each triangle.
  assert.equal(places.size, 8 + 12 * 2 + 6 * 2 + 12)
})

test('every view and movement has a name of its own', () => {
  const names = [...stills, ...clips].map((v) => v.name)
  assert.equal(new Set(names).size, names.length)
  for (const { frames, lead } of clips) assert.ok(frames.length > lead + 2)
  for (const { frames } of flights) assert.equal(frames.length, 48)
})

test('a scene is at rest when only its shadow and reflections still take turns', () => {
  const turns = (i) => (i % 3 ? 5e6 : 9e6)
  const frames = (n, count) => Array.from({ length: n }, (_, i) => count(i))
  assert.ok(atRest(frames(60, turns), 60))
  assert.ok(!atRest(frames(59, turns), 60))
  assert.ok(
    !atRest(
      frames(60, (i) => turns(i) + i * 2e4),
      60,
    ),
  )
})

test('foliage gets more and smaller leaves, not leaves cut in pieces', () => {
  const corners = []
  for (let i = 0; i < 50; i++) corners.push(i, 0, 0, i + 0.5, 0, 0, i, 0.5, 0)
  const leaves = new T.BufferGeometry()
  leaves.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
  leaves.addGroup(30, 60)
  assert.equal(loose(new T.SphereGeometry(1, 32, 16)), undefined)
  denser(leaves, 3)
  assert.equal(leaves.index.count, 50 * 3 * 9)
  assert.deepEqual([leaves.groups[0].start, leaves.groups[0].count], [270, 540])
  assert.equal(new Set(loose(leaves)).size, 450)
  let area = 0
  const p = leaves.attributes.position,
    [a, b, c] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
  for (let i = 0; i < leaves.index.count; i += 3) {
    ;[a, b, c].forEach((v, k) => v.fromBufferAttribute(p, leaves.index.getX(i + k)))
    area += b.sub(a).cross(c.sub(a)).length() / 2
  }
  assert.ok(Math.abs(area - 50 * 0.125) < 1e-3)
  leaves.computeBoundingBox()
  assert.ok(leaves.boundingBox.min.x >= -1e-6 && leaves.boundingBox.max.x <= 49.5 + 1e-6)
})

test('each commit meets other places that nobody could tune for', () => {
  const cameras = Array.from({ length: 40 }, (_, i) => ({ id: i, x: i, z: 0, y: 1.6, yaw: 0, pitch: 0 }))
  const names = (sha) => surprises(cameras, sha).map((p) => p.name)
  assert.deepEqual(names('2afa05e1'), names('2afa05e1'))
  assert.notDeepEqual(names('2afa05e1'), names('49784dc5'))
  assert.equal(new Set([...places, ...surprises(cameras, '49784dc5')].map((p) => p.name)).size, 16)
})

test('the benchmark keeps speed, closeness and freezes apart', () => {
  const visit = (side, ms, freeze) => ({
    side,
    first: 9000,
    settled: 9000,
    memory: { buffers: 1, textures: 1 },
    stills: { garden: { all: [ms], own: [1], triangles: 1e6, calls: 1 } },
    flights: { rise: { all: [...Array(39).fill(ms), freeze] } },
  })
  const looks = {
    stills: [
      {
        name: 'garden',
        old: { mean: 0.1, worst: 0.4 },
        new: { mean: 0.1, worst: 0.2 },
        between: { worst: 0.1 },
      },
    ],
    clips: [],
  }
  const speed = { visits: [visit('old', 100, 100), visit('new', 50, 6000)] }
  const entry = summary({
    sha: 'a',
    now: '',
    next: '?core=new',
    gpu: true,
    looks,
    speed,
    date: '2026-12-22T00:00:00Z',
  })
  assert.deepEqual([entry.total.now.ms, entry.total.next.ms], [100, 50])
  assert.deepEqual([entry.total.now.worst, entry.total.next.worst], [0.4, 0.2])
  assert.equal(entry.total.next.longest, 6000)
  assert.match(page([entry]), /"longest":6000/)
})

test('the parts of a frame add up to the whole of it', () => {
  const work = (all, own = 10) => ({ all, own })
  const round = (drift) => ({
    '': work(100 * drift),
    pixels: work(60 * drift),
    draws: work(18 * drift),
    'nothing, sent twice': work(103 * drift),
    'pass scene': work(30 * drift),
  })
  const { parts, passes, off } = ledger([round(1), round(1.02), round(0.98), round(1), round(1)])
  const { whole, ...rest } = parts
  assert.ok(Math.abs(Object.values(rest).reduce((a, b) => a + b) - whole) < 1e-9)
  assert.deepEqual(Object.keys(passes), ['scene'])
  assert.ok(Math.abs(passes.scene - 70) < 1e-9 && Math.abs(parts.sending - 3) < 1e-9)
  assert.ok(off.parts.whole > 0 && off.parts.whole < 3)
})

test('where a frame goes joins the attempt it measured', () => {
  const side = { parts: { whole: 5 }, passes: {}, off: {}, rounds: 3 }
  const entry = costs({
    old: 'abc',
    new: 'abc?core=new',
    places: { garden: { old: side, new: side }, map: { old: side } },
  })
  assert.equal(entry.id, 'abc?core=new')
  assert.deepEqual(
    entry.costs.map((p) => p.name),
    ['garden'],
  )
  assert.match(page([entry]), /"whole":5/)
})

test('the benchmark says what more detail costs', () => {
  const visit = (side, ms) => ({ side, stills: { garden: { all: [ms, ms, ms] } } })
  const scale = {
    steps: [
      { n: 1, visits: [visit('old', 100), visit('new', 50)] },
      { n: 3, visits: [visit('old', 140), visit('new', 60), { side: 'new', failed: 'Out of memory' }] },
    ],
  }
  const { total } = summary({ sha: 'abc', now: '', next: '?core=gpu', gpu: true, scale })
  assert.deepEqual([total.now.more, total.next.more, total.now.same], [140, 60, 100])
})
