import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { dayLight } from '../src/light/look.ts'
import { parisLight } from '../src/light/parisLight.ts'

// Two branches that each add a photograph join without a conflict, and then the first
// entry silently wins over the one that was judged against the plate.
test('every photograph has one entry in each table of the light', () => {
  const text = readFileSync('tools/light/photoHours.ts', 'utf8')
  for (const table of text.split(/^(?=(?:export )?(?:function|const) )/m)) {
    const ids = [...table.matchAll(/^\s*case '([^']+)':/gm)].map((m) => m[1])
    const twice = ids.filter((id, i) => ids.indexOf(id) !== i)
    assert.deepEqual(twice, [], table.split('\n')[0])
  }
})

test('the walk stands in the light that Simon accepted', () => {
  const { sun, sky } = dayLight(parisLight().sun.y, 0.05)
  const near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 0.03, `${v} for ${b[i]}`))
  near(sun, [5.312, 4.639, 3.679])
  near(sky, [0.909, 1, 1.172])
})
