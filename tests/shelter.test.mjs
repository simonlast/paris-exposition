import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { lower, extent, counts } from '../src/light/skyGrid.ts'
import { loadShelter } from '../src/renderer/shelter.ts'
import * as T from 'three'
test('District sky exposure separates open air, the passage and the river arch', async () => {
  const body = await readFile(new URL('../src/baked/shelter.bin', import.meta.url))
  assert.ok(body.length < 2_500_000, 'District sky transfer exceeds 2.5 MB')
  const url = URL.createObjectURL(new Blob([body]))
  try {
    const texture = await loadShelter(url)
    const { data, width, height, depth } = texture.image
    assert.deepEqual([width, height, depth], counts)
    assert.equal(texture.format, T.RedFormat)
    assert.equal(texture.minFilter, T.LinearFilter)
    assert.equal(texture.magFilter, T.LinearFilter)
    assert.ok(data.byteLength <= 8 * 1024 * 1024)
    const probe = (...p) => {
      const [x, y, z] = p.map((v, i) => Math.floor(((v - lower[i]) * counts[i]) / extent[i]))
      return data[x + width * (y + height * z)] / 255
    }
    assert.ok(probe(0, 21, 10) > 0.95)
    assert.ok(probe(0, -5, 0) < 0.18)
    assert.ok(probe(-55, -6, 15) > 0.65)
    assert.ok(probe(11.25, 4, -6.4) < probe(11.25, 3, -3) - 0.1)
    assert.ok(probe(8.35, 3, -24) < probe(1.33, 3, -24) - 0.1)
    texture.dispose()
  } finally {
    URL.revokeObjectURL(url)
  }
})
