import test from 'node:test'
import assert from 'node:assert/strict'
import { crowded, shops } from '../tools/storefront/clear_rims.mjs'

// From afar a plain swatch must not show the colours of its neighbours in the shop's picture.
test('plain cloth, metal and paint of every shop keep clear of their neighbours', async () => {
  assert.ok(shops.length >= 19, 'only ' + shops)
  for (const shop of shops) {
    const { found } = await crowded(shop)
    assert.deepEqual(Object.keys(found), [], `${shop}: run node tools/storefront/clear_rims.mjs ${shop}`)
  }
})
