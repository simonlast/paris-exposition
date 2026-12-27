import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { future } from '../src/places/bridge/shops/future.ts'
import { matches, findMatch } from '../src/archive/matches.ts'
import originals from '../research/photographs/originals.json' with { type: 'json' }
import lamps from '../src/archive/surveys/lampSources.json' with { type: 'json' }

test('The comparison queue links each source to a registered view without borrowing its camera', () => {
  const graded = new Set(matches.map((m) => m.id))
  assert.equal(new Set(future.map((t) => t.id)).size, future.length)
  for (const t of future) {
    assert.ok(!graded.has(t.id) && t.related !== t.id && findMatch(t.related), t.id)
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

test('Study cameras cover real archive scans without entering the graded grid', async () => {
  const { studies, studyCrops, measurementLenses, studyMeasurements } =
    await import('../tools/studies.mjs')
  for (const lens of [...studies, ...measurementLenses]) {
    const t = future.find((t) => t.id === lens.id)
    assert.ok(studies.includes(lens) ? t?.full : t?.source.startsWith('https://'))
    for (const k of ['x', 'y', 'z', 'eye', 'pitch', 'yaw', 'shift', 'fov', 'aspect'])
      assert.ok(Number.isFinite(lens[k]), lens.id + ' ' + k)
    assert.ok((studies.includes(lens) ? studyCrops : studyMeasurements).some(([id]) => id === lens.id))
  }
  for (const [id, name, width, height, x, y, w, h] of [...studyCrops, ...studyMeasurements]) {
    const pose = [...studies, ...measurementLenses].find((p) => p.id === id)
    assert.equal(pose?.aspect, width / height, id)
    assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= width && y + h <= height, name)
  }
})
test('The quay and gallery studies preserve the full sources used for registration', () => {
  for (const [id, hash] of [
    ['750', '05c578b7847c813d634e0bab997b97d22b11a950bfbf3a23ce7f1f38f552341d'],
    ['A47099', 'f50add40af1473d04824cb1460db1de9717c2fd7779829e3ea5a74fbcbd1b288'],
    ['A45572S', 'a8a05b48a619711810feb422e229e768d95d99c71ca8dbf0da2ecd1c505befa4'],
    ['PH2641', '2c210d651cfcf32b09e82bf0a573af17be711ae89762c49875290ae5b5bad6d6'],
    ['A73765X', 'e6757d8744488a5174922413cb75853a6b4fd4602fa9b9a3741de94553c0c8bd'],
  ]) {
    const t = future.find((v) => v.id === id)
    assert.equal(t.kind, 'Period photograph')
    // Some were saved smaller for the site. The checksum of the museum's file is on record.
    const original = originals[t.full.replace(/^.*photos\//, '')]?.sha256
    assert.equal(
      original ??
        createHash('sha256')
          .update(readFileSync('public/' + t.full))
          .digest('hex'),
      hash,
      id,
    )
  }
})
