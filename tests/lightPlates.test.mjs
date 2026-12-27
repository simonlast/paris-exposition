import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { dayLight } from '../src/light/look.ts'
import { comparisonViews } from '../src/archive/matches.ts'

const { photos } = JSON.parse(readFileSync(new URL('../src/archive/surveys/lightPlates.json', import.meta.url)))

test('every photograph with traced light has its files', () => {
  for (const [id, mark] of Object.entries(photos)) {
    assert.ok(
      comparisonViews.some((m) => m.id === id),
      id + ' is no comparison',
    )
    if (mark) assert.match(mark, /^[0-9a-f]{10}$/)
    else
      for (const part of ['sky', 'sun', 'depth'])
        assert.ok(
          existsSync(new URL(`../public/light/plates/${id}-${part}.webp`, import.meta.url)),
          `${id} lacks its ${part}`,
        )
  }
})

test('the walk stands in the light that Simon accepted', () => {
  const { sun, sky } = dayLight(Math.sin((42.8 * Math.PI) / 180), 0.05)
  const near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 0.03, `${v} for ${b[i]}`))
  near(sun, [5.312, 4.639, 3.679])
  near(sky, [0.909, 1, 1.172])
})
