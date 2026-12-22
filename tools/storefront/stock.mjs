import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Texture } from 'three'
import { decodeStock, stockMaterials, weilFinishes } from '../../src/shopStock.ts'

// The packed display as the browser reads it, for offline bakes and ray tests.
function read(file, shop, finishes) {
  const data = gunzipSync(readFileSync(new URL('../../src/' + file, import.meta.url)))
  const materials = stockMaterials(new Texture(), finishes)
  return decodeStock(new Uint8Array(data).buffer, shop, finishes).map((geometry, i) => ({
    geometry,
    material: materials[i],
  }))
}
export const simultaneStock = read('simultane.bin')
export const weilStock = read('weil.bin', 'Weil', weilFinishes)
