import assert from 'node:assert/strict'
import { test } from 'node:test'
import { aside } from '../../src/marquetry/aside.ts'

/** Workers of three kinds that have work for `ms` each, a millisecond at a time, on a clock of its own. */
async function run(urgent, until) {
  let time = 0
  const clock = {
    now: () => time,
    wait: async (ms) => void ((time += ms), await new Promise((done) => setImmediate(done))),
  }
  const turns = aside(() => urgent(time), { clock })
  const worked = [0, 0, 0]
  let most = 0
  await Promise.all(
    worked.map(async (_, who) => {
      while (time < until) {
        await turns.enter()
        const from = time
        do (time++, worked[who]++)
        while (!turns.over())
        most = Math.max(most, time - from)
        turns.leave()
      }
    }),
  )
  return { worked, most }
}
test('all get their turns, one at a time', async () => {
  const { worked, most } = await run(() => false, 2400)
  assert.equal(most, 8)
  for (const ms of worked) assert.ok(ms > 780, worked.join())
})
test('beside something urgent it takes little, but goes on', async () => {
  const { worked, most } = await run(() => true, 2400)
  const all = worked.reduce((a, b) => a + b)
  assert.equal(most, 2)
  assert.ok(all > 40 && all < 0.04 * 2400, String(all))
})
test('it goes on at once when nothing is urgent any more', async () => {
  const { worked } = await run((time) => time < 1000, 2000)
  assert.ok(worked.reduce((a, b) => a + b) > 980)
})
