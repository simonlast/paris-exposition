import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { walkProbes } from '../src/light/walkProbes.ts'

test('Every baked walk probe has a unique scene receiver and an asset', () => {
  const files = readdirSync(new URL('../src/light/', import.meta.url)).filter((f) =>
    f.endsWith('-probe.webp'),
  )
  assert.deepEqual(walkProbes.map((s) => s.id + '-probe.webp').sort(), files.sort())
  for (const { eye, layout } of walkProbes) {
    assert.ok(['camera', 'environment'].includes(layout))
    assert.ok([eye.x, eye.y, eye.z, eye.yaw, eye.pitch].every(Number.isFinite))
  }
})
test('Probe baker rejects unknown selectors before capturing or writing', () => {
  const attempt = spawnSync(process.execPath, ['tools/probe.mjs', '--check', '--typo'], {
    encoding: 'utf8',
  })
  assert.equal(attempt.status, 1)
  assert.match(attempt.stderr, /Expected --check/)
})
