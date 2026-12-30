import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { follows, mouse, trackpad, wheel } from '../tools/gate/hand.mjs'
import { judge, spreadOf } from '../tools/gate/verdict.mjs'
import { way, within } from '../src/app/moved.ts'
import { lastOf } from '../src/marquetry/beats.ts'

const none = { console: 0, lost: 0, black: 0, dark: 0, snaps: 0, without: 0 }
const runs = (live, now, faults = none) =>
  [live[0], now[0], now[1], live[1]].map((values, i) => ({
    side: i === 0 || i === 3 ? 'live' : 'new',
    place: 'court',
    values,
    faults: i === 0 || i === 3 ? none : faults,
  }))
const spread = { 'card@court': 0.2, 'drawn@court': 1, 'memory@court': 0.05 }

test('A version that is faster and nowhere worse goes live', () => {
  const r = judge({ runs: runs([{ card: 14 }, { card: 14.2 }], [{ card: 12 }, { card: 12.1 }]), spread })
  assert.equal(r.answer, 'yes')
})

test('Nobody pays for speed with memory', () => {
  const r = judge({
    runs: runs(
      [
        { card: 14, memory: 8 },
        { card: 14, memory: 8 },
      ],
      [
        { card: 10, memory: 9 },
        { card: 10, memory: 9 },
      ],
    ),
    spread,
  })
  assert.equal(r.answer, 'no')
  assert.deepEqual(
    r.worse.map((w) => w.name),
    ['memory'],
  )
})

test('What chance can explain is no gain and no loss, and needs more runs', () => {
  const wild = { ...spread, 'card@court': 2 }
  const r = judge({
    runs: runs([{ card: 14 }, { card: 14 }], [{ card: 12 }, { card: 12 }]),
    spread: wild,
  })
  assert.equal(r.answer, 'not yet')
  const unknown = judge({ runs: runs([{ card: 14 }, { card: 14 }], [{ card: 12 }, { card: 12 }]) })
  assert.equal(unknown.answer, 'not yet')
})

test('A version that changes nothing has to say what it is for', () => {
  const same = runs([{ card: 14 }, { card: 14 }], [{ card: 14 }, { card: 14.1 }])
  assert.equal(judge({ runs: same, spread }).answer, 'no gain')
  assert.equal(judge({ runs: same, spread, gains: ['No more dark walls'] }).answer, 'yes')
})

test('A new fault stops a release, however fast it is, and one nobody looked for holds it', () => {
  const [live, now] = [
    [{ card: 14 }, { card: 14 }],
    [{ card: 10 }, { card: 10 }],
  ]
  assert.equal(judge({ runs: runs(live, now, { ...none, dark: 1 }), spread }).answer, 'no')
  const { dark, ...rest } = none
  const some = runs(live, now, rest).map((r) => ({ ...r, faults: { ...rest } }))
  assert.equal(judge({ runs: some, spread }).answer, 'not yet')
})

test('What was measured on one side only is unknown', () => {
  const r = judge({
    runs: runs(
      [
        { card: 14, off: 1 },
        { card: 14, off: 1 },
      ],
      [{ card: 10 }, { card: 10 }],
    ),
    spread,
  })
  assert.equal(r.answer, 'not yet')
})

test('Spread comes from runs of the same build, not from the step between two', () => {
  const list = [10, 10.2, 9.8, 10].map((card) => ({ side: 'live', place: 'court', values: { card } }))
  list.push(...[20, 20.2, 19.8].map((card) => ({ side: 'new', place: 'court', values: { card } })))
  assert.ok(Math.abs(spreadOf(list)['card@court'] - 0.18) < 0.02)
  assert.deepEqual(spreadOf(list.slice(0, 3)), {})
})

test('A hand is uneven, comes back the same and ends where it should', () => {
  assert.deepEqual(mouse({ speed: 600 }), mouse({ speed: 600 }))
  for (const events of [mouse({ speed: 600 }), trackpad(), wheel()]) {
    const gaps = events.slice(1).map(([t], i) => t - events[i][0])
    assert.ok(gaps.every((g) => g > 0))
    assert.ok(Math.max(...gaps) > 1.3 * Math.min(...gaps))
  }
  assert.equal(
    wheel().reduce((sum, [, d]) => sum + d, 0),
    0,
  )
})

// Where the eye is in each turn of the screen, led by a mouse, 0.19 degrees a pixel.
const beat = 1000 / 60
function asked(speed) {
  const events = mouse({ speed: speed / 0.19 })
  const list = []
  for (let k = 0, i = 0, yaw = 0; k * beat < 6000; k++) {
    while (i < events.length && events[i][0] <= k * beat) yaw += events[i++][1] * 0.19
    list.push(yaw)
  }
  return list
}
// What moved pictures show of it, on a card that always has them in time: the kindest case.
function moved(list, every) {
  const goes = way()
  const at = (yaw) => ({ x: 0, y: 1.6, z: 0, yaw, pitch: 0 })
  let kept, before, next
  return list.map((yaw, k) => {
    goes.was(at(yaw), k * beat)
    const shown = kept ? within(at(yaw), kept, before) : at(yaw)
    if (next && k - next.k >= every - 1) [before, kept, next] = [kept, next.v, undefined]
    if (!kept) kept = at(yaw)
    else next ??= { k, v: goes.ahead(goes.lasts(lastOf(every))) }
    return shown.yaw
  })
}

test('A view that follows each turn has nothing to hide', () => {
  const list = asked(120)
  assert.deepEqual(follows(list, list), { off: 0, held: 0, uneven: 1 })
  // Always one picture late is a delay, but no jitter.
  const late = follows(list, [list[0], ...list.slice(0, -1)])
  assert.ok(late.uneven < 1.05 && late.off > 1)
})

// Live from 55.78 to 55.82, and what every check of the time let pass. Whoever wants moved pictures back for
// everybody makes this one pass first.
test('Pictures that are moved in between keep up with an uneven hand, or are off', () => {
  const list = asked(120)
  const keepsUp = [2, 3].every((every) => {
    const { off, uneven } = follows(list, moved(list, every))
    return off < 0.5 && uneven < 1.1
  })
  const world = readFileSync('src/app/world.ts', 'utf8')
  const off = world.includes('paceOf(() => !!mover && probe?.every === 0)')
  assert.ok(keepsUp || off, 'they hold the view back and then let it jump')
})
// It goes once moved pictures are mended: until then it shows that the check above would have caught them.
test('The check for an uneven hand finds the fault of 55.82', () => {
  const list = asked(120)
  for (const every of [2, 3]) {
    const { off } = follows(list, moved(list, every))
    assert.ok(off > 0.5, `${every}: ${off}`)
  }
})
