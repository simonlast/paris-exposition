import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { facadeLater } from '../src/renderer/facadeLater.ts'

const scan = (size = 1024) => {
  const map = new T.DataTexture(new Uint8Array(4 * size * size), size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  return map
}
const facade = () => ({
  scans: new T.DataArrayTexture(new Uint8Array(4 * 1024 * 1024 * 5), 1024, 1024, 5),
  wear: scan(),
  stone: scan(),
})

test('Walls are built with scans that are filled later, and nothing empty goes to the card', async () => {
  let come
  const { facade: held, filled } = facadeLater(() => new Promise((done) => (come = done)))
  const { scans, wear, stone } = held
  for (const map of [scans, wear, stone]) assert.equal(map.version, 0)
  const real = facade()
  come(real)
  await filled
  for (const name of ['scans', 'wear', 'stone']) {
    assert.ok(held[name].version > 0)
    assert.equal(held[name].image, real[name].image)
    for (const key of ['wrapS', 'wrapT', 'minFilter', 'magFilter', 'generateMipmaps', 'anisotropy'])
      assert.equal(held[name][key], real[name][key], `${name}: ${key}`)
  }
  assert.deepEqual([held.scans, held.wear, held.stone], [scans, wear, stone])
  // The page lets go of the largest once the card has it.
  scans.onUpdate(scans)
  assert.equal(scans.image.data, null)
})

test('Whoever waits for the scans hears that they did not come, or in another size', async () => {
  await assert.rejects(
    facadeLater(async () => Promise.reject(Error('Cannot load'))).filled,
    /Cannot load/,
  )
  await assert.rejects(facadeLater(async () => ({ ...facade(), wear: scan(512) })).filled, /512 by 512/)
})
