import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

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
