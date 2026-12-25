import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Texture } from 'three'
import { decodeFalls } from '../../src/places/bridge/shops/closedShops.ts'
import {
  batikFinishes,
  cecilFinishes,
  jourdainFinishes,
  beckerFinishes,
  gimelFinishes,
  linaFinishes,
  pleyelFinishes,
  reineFinishes,
  siegelFinishes,
  dumasFinishes,
  alexandreFinishes,
  acropoleFinishes,
  tetardFinishes,
  decodeStock,
  enamelFinishes,
  herbstFinishes,
  kissFinishes,
  maxFinishes,
  stockMaterials,
  weilFinishes,
} from '../../src/places/bridge/shops/shopStock.ts'

// The packed display as the browser reads it, for offline bakes and ray tests.
function read(file, shop, finishes) {
  const data = gunzipSync(readFileSync(new URL('../../src/' + file, import.meta.url)))
  const materials = stockMaterials(new Texture(), finishes)
  return decodeStock(new Uint8Array(data).buffer, shop, finishes).map((geometry, i) => ({
    geometry,
    material: materials[i],
  }))
}
export const simultaneStock = read('places/bridge/shops/simultane.bin')
export const weilStock = read('places/bridge/shops/weil.bin', 'Weil', weilFinishes)
export const enamelStock = read('places/bridge/shops/enamel.bin', 'Émaillés', enamelFinishes)
export const maxStock = read('places/bridge/shops/max.bin', 'MAX', maxFinishes)
export const batikStock = read('places/bridge/shops/batik.bin', 'Batik', batikFinishes)
export const herbstStock = read('places/bridge/shops/herbst.bin', 'Herbst', herbstFinishes)
export const cecilStock = read('places/bridge/shops/cecil.bin', 'Cécil', cecilFinishes)
export const jourdainStock = read('places/bridge/shops/jourdain.bin', 'Jourdain', jourdainFinishes)
export const beckerStock = read('places/bridge/shops/becker.bin', 'Becker', beckerFinishes)
export const gimelStock = read('places/bridge/shops/gimel.bin', 'Gimel', gimelFinishes)
export const linaStock = read('places/bridge/shops/lina.bin', 'Lina Mouton', linaFinishes)
export const pleyelStock = read('places/bridge/shops/pleyel.bin', 'Pleyel', pleyelFinishes)
export const siegelStock = read('places/bridge/shops/siegel.bin', 'Siégel', siegelFinishes)
export const dumasStock = read('places/bridge/shops/dumas.bin', 'Dumas', dumasFinishes)
export const alexandreStock = read('places/bridge/shops/alexandre.bin', 'Alexandre', alexandreFinishes)
export const acropoleStock = read('places/bridge/shops/acropole.bin', 'Acropole', acropoleFinishes)
export const tetardStock = read('places/bridge/shops/tetard.bin', 'Tétard', tetardFinishes)
export const reineStock = read('places/bridge/shops/reine.bin', 'Reine', reineFinishes)
export const kissStock = read('places/bridge/shops/kiss.bin', 'Paul Kiss', kissFinishes)
// Every display, for the tests and tools that build the street in Node.
const packed = gunzipSync(readFileSync(new URL('../../src/places/bridge/shops/curtains.bin', import.meta.url)))
export const falls = decodeFalls(new Uint8Array(packed).buffer)
export const displays = {
  falls,
  simultane: Promise.resolve(simultaneStock),
  weil: Promise.resolve(weilStock),
  emailles: Promise.resolve(enamelStock),
  max: Promise.resolve(maxStock),
  batik: Promise.resolve(batikStock),
  herbst: Promise.resolve(herbstStock),
  cecil: Promise.resolve(cecilStock),
  jourdain: Promise.resolve(jourdainStock),
  becker: Promise.resolve(beckerStock),
  gimel: Promise.resolve(gimelStock),
  lina: Promise.resolve(linaStock),
  pleyel: Promise.resolve(pleyelStock),
  siegel: Promise.resolve(siegelStock),
  dumas: Promise.resolve(dumasStock),
  alexandre: Promise.resolve(alexandreStock),
  acropole: Promise.resolve(acropoleStock),
  tetard: Promise.resolve(tetardStock),
  reine: Promise.resolve(reineStock),
  kiss: Promise.resolve(kissStock),
}
