import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resting } from '../../src/marquetry/turns.ts'

test('work that never has to wait lets others have a turn', async () => {
  let turns = 0,
    longest = 0,
    last = performance.now()
  const other = setInterval(() => turns++, 1)
  const rest = resting(5)
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let i = 0; i < 50; i++) {
        const pause = rest()
        if (pause) {
          longest = Math.max(longest, performance.now() - last)
          await pause
          last = performance.now()
        }
        for (const until = performance.now() + 0.5; performance.now() < until;);
        await undefined
      }
    }),
  )
  clearInterval(other)
  assert.ok(turns >= 5, `${turns} turns`)
  // Each of the four may have been in the middle of something.
  assert.ok(longest < 60, `${longest} ms at a stretch`)
})
