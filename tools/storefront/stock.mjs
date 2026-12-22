import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Texture } from 'three'
import { fitGroup, groups } from '../../src/fittedShops.ts'
import {
  batikFinishes,
  decodeStock,
  enamelFinishes,
  hebrardFinishes,
  kissFinishes,
  maxFinishes,
  stockMaterials,
  weilFinishes,
} from '../../src/shopStock.ts'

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
export const enamelStock = read('enamel.bin', 'Émaillés', enamelFinishes)
export const maxStock = read('max.bin', 'MAX', maxFinishes)
export const kissStock = read('kiss.bin', 'Paul Kiss', kissFinishes)
export const hebrardStock = read('hebrard.bin', 'Hébrard', hebrardFinishes)
export const batikStock = read('batik.bin', 'Batik', batikFinishes)
const unpacked = (url) => new Uint8Array(gunzipSync(readFileSync(url))).buffer
export const boutiqueStock = Object.values(groups).flatMap((group) =>
  fitGroup(
    group,
    new Texture(),
    Object.fromEntries(Object.entries(group.shops).map(([name, shop]) => [name, unpacked(shop.mesh)])),
  ),
)
// Every display, for the tests and tools that build the street in Node.
export const displays = {
  simultane: Promise.resolve(simultaneStock),
  weil: Promise.resolve(weilStock),
  emailles: Promise.resolve(enamelStock),
  max: Promise.resolve(maxStock),
  kiss: Promise.resolve(kissStock),
  hebrard: Promise.resolve(hebrardStock),
  batik: Promise.resolve(batikStock),
  boutiques: Promise.resolve(boutiqueStock),
}
