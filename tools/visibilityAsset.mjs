import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

// Byte per receiver. Only the offline command traces rays. During
// checks validate both the input recipe and the exact stored output.
export function visibilityAsset(name, fingerprint, count, bake) {
  const file = new URL('../src/baked/' + name + '.json', import.meta.url)
  const check = process.argv.includes('--check')
  const saved = check ? readFileSync(file, 'utf8') : null
  const bytes = check ? Buffer.from(JSON.parse(saved).exposure, 'base64') : bake()
  assert.equal(bytes.length, count)
  const digest = createHash('sha256').update(bytes).digest('hex')
  const payload =
    JSON.stringify({ fingerprint, digest, exposure: bytes.toString('base64') }, null, 2) + '\n'
  if (check)
    assert.ok(payload === saved, 'Stale visibility. Rebuild ' + name + ' with node ' + process.argv[1])
  else writeFileSync(file, payload)
  console.log(name, check ? 'verified' : 'written', bytes.length, 'vertices')
}
