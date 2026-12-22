import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Texture } from 'three'
import { decodeStock, stockMaterials } from '../../src/simultaneStock.ts'

// The packed display as the browser reads it, for offline bakes and ray tests.
const data = gunzipSync(readFileSync(new URL('../../src/simultane.bin', import.meta.url)))
const materials = stockMaterials(new Texture())
export const simultaneStock = decodeStock(new Uint8Array(data).buffer).map((geometry, i) => ({
  geometry,
  material: materials[i],
}))
