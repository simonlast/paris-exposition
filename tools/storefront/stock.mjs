import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { Texture } from 'three'
import { decodeFalls } from '../../src/closedShops.ts'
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
export const batikStock = read('batik.bin', 'Batik', batikFinishes)
export const herbstStock = read('herbst.bin', 'Herbst', herbstFinishes)
export const cecilStock = read('cecil.bin', 'Cécil', cecilFinishes)
export const jourdainStock = read('jourdain.bin', 'Jourdain', jourdainFinishes)
export const beckerStock = read('becker.bin', 'Becker', beckerFinishes)
export const gimelStock = read('gimel.bin', 'Gimel', gimelFinishes)
export const linaStock = read('lina.bin', 'Lina Mouton', linaFinishes)
export const pleyelStock = read('pleyel.bin', 'Pleyel', pleyelFinishes)
export const siegelStock = read('siegel.bin', 'Siégel', siegelFinishes)
export const dumasStock = read('dumas.bin', 'Dumas', dumasFinishes)
export const alexandreStock = read('alexandre.bin', 'Alexandre', alexandreFinishes)
export const acropoleStock = read('acropole.bin', 'Acropole', acropoleFinishes)
export const tetardStock = read('tetard.bin', 'Tétard', tetardFinishes)
export const reineStock = read('reine.bin', 'Reine', reineFinishes)
export const kissStock = read('kiss.bin', 'Paul Kiss', kissFinishes)
// Every display, for the tests and tools that build the street in Node.
const packed = gunzipSync(readFileSync(new URL('../../src/curtains.bin', import.meta.url)))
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
