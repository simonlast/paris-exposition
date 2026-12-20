import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { future } from '../src/future.ts'
import { matches } from '../src/matches.ts'
import lamps from '../src/lampSources.json' with { type: 'json' }

test('The comparison queue links each source to a registered view without borrowing its camera', () => {
  const graded = new Set(matches.map((m) => m.id))
  assert.equal(new Set(future.map((t) => t.id)).size, future.length)
  for (const t of future) {
    assert.ok(!graded.has(t.id) && graded.has(t.related), t.id)
    assert.equal(new URL(t.source).protocol, 'https:')
    assert.ok(t.question && t.credit && t.locator)
    for (const file of [t.preview, t.full]) if (file) assert.ok(existsSync('public/' + file), file)
  }
})
test('Bridge lamp controls preserve full originals, source links and attribution', () => {
  for (const lamp of lamps) {
    const t = future.find((f) => f.id === lamp.id)
    assert.equal(t.kind, 'Later detail')
    assert.doesNotMatch(t.title, /undefined/)
    assert.ok(t.credit.includes(lamp.author) && t.licenseUrl && t.license)
    assert.equal(
      createHash('sha256')
        .update(readFileSync('public/' + t.full))
        .digest('hex'),
      lamp.sha256,
    )
  }
})
