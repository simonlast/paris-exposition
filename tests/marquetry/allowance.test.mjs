import assert from 'node:assert/strict'
import test from 'node:test'
import { allowanceOf } from '../../src/marquetry/allowance.ts'

/** Some kinds of work that all want to go on in every picture. Gives what each picture did. */
function play(kinds, { room = 4, pictures = 200, bound = true } = {}) {
  let now = 0
  const all = allowanceOf(() => now)
  const turns = kinds.map(({ name, draws }) => all.of(name, draws))
  return Array.from({ length: pictures }, (_, n) => {
    now += 10
    all.begin(room)
    const did = []
    let took = 0
    kinds.forEach(({ name, ms, must }, i) => {
      const due = must?.(n)
      if (bound && !due && !turns[i].may()) return
      turns[i].run(() => (now += ms))
      did.push(name)
      took += ms
    })
    return { did, took }
  })
}
const loading = [
  { name: 'shapes', ms: 2 },
  { name: 'mirror', ms: 3, draws: true },
  { name: 'shadow', ms: 3, draws: true },
  { name: 'pictures', ms: 1.5 },
]
const longest = (pictures) => Math.max(...pictures.slice(1).map(({ took }) => took))

test('However much arrives, no picture takes more than its room for it', () => {
  // Each with an allowance of its own, all of them come at once.
  assert.equal(longest(play(loading, { bound: false })), 9.5)
  const pictures = play(loading)
  assert.ok(longest(pictures) <= 4, `${longest(pictures)} ms`)
  for (const { did } of pictures.slice(1))
    assert.ok(did.filter((name) => /mirror|shadow/.test(name)).length < 2, `${did}`)
})

test('Everything goes on, and nothing waits longer than there are others', () => {
  for (const room of [0.5, 4]) {
    const last = {}
    play(loading, { room }).forEach(({ did }, n) => {
      assert.ok(did.length, `nothing in picture ${n}`)
      for (const name of did) last[name] = n
      for (const { name } of loading)
        assert.ok(n - (last[name] ?? 0) <= loading.length, `${name} waits since ${last[name]}, ${n}`)
    })
  }
})

test('What could not wait leaves less for the others', () => {
  const pictures = play([{ name: 'eye', ms: 4, draws: true, must: (n) => n % 2 === 0 }, ...loading])
  // Only who has waited for long comes all the same.
  const full = pictures.filter(({ did }) => did[0] === 'eye')
  const alone = full.filter(({ did }) => did.length === 1)
  assert.ok(alone.length > 0.7 * full.length, `${alone.length} of ${full.length}`)
  assert.ok(pictures.some(({ did }) => did.includes('mirror')))
})

test('Who no longer asks holds nobody up', () => {
  let now = 0
  const all = allowanceOf(() => now)
  const [one, other] = [all.of('one'), all.of('other')]
  const work = (turn) => turn.may() && (turn.run(() => (now += 3)), true)
  all.begin(4)
  assert.ok(work(one) && !work(other))
  // The one that waited goes first now, and asks no more after that.
  all.begin(4)
  assert.ok(!work(one))
  all.begin(4)
  all.begin(4)
  assert.ok(work(one))
})

test('For what can stop at any moment there is a rest, and always a little', () => {
  let now = 0
  const all = allowanceOf(() => now)
  assert.equal(all.share(7, 1, false), 7)
  all.begin(5)
  all.of('one').run(() => (now += 3))
  assert.equal(all.share(7, 1, false), 2)
  all.of('one').run(() => (now += 9))
  assert.equal(all.share(7, 1, false), 1)
  // A new place without its ground is not for later.
  assert.equal(all.share(7, 1, true), 7)
})

test('What draws in every picture keeps the others waiting only for a while', () => {
  const eager = [{ name: 'eye', ms: 9, draws: true, must: () => true }, ...loading]
  for (const { name } of loading) {
    const turns = play(eager).flatMap(({ did }, n) => (did.includes(name) ? [n] : []))
    const gaps = turns.map((n, i) => n - (turns[i - 1] ?? 0))
    assert.ok(turns.at(-1) > 150 && Math.max(...gaps) <= 24, `${name}: ${gaps}`)
  }
})
