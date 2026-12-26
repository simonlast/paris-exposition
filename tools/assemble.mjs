// The whole district without a renderer: stand-in textures, everything else real.
// `mod` loads a file of src through Vite. Returns the scene and what went into it.
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { displays } from './storefront/stock.mjs'

// Files it reads besides code, for whoever keeps the result.
export const reads = [
  'kit/gilding',
  'places/architecture',
  'places/gant/gantDisplay',
  'places/south/laliqueCeiling',
  'plants/trees',
].map((name) => `src/${name}.bin`)
const read = async (name) => {
  const data = await readFile(new URL(`../src/${name}.bin`, import.meta.url))
  // Zipped files begin so.
  const whole = data[0] === 0x1f && data[1] === 0x8b ? gunzipSync(data) : data
  return whole.buffer.slice(whole.byteOffset, whole.byteOffset + whole.byteLength)
}

export async function assemble(mod) {
  T.TextureLoader.prototype.loadAsync = async () => new T.Texture()
  const { streetMaterials } = await mod('kit/streetMaterials')
  const coats = { scans: new T.Texture(), wear: new T.Texture() }
  const finishes = await streetMaterials(Promise.resolve(coats), displays)
  const { decodeGilding } = await mod('kit/gilding')
  const forms = decodeGilding(await read('kit/gilding'))
  globalThis.window = {}
  const { decodeForms } = await mod('places/architectureForms')
  const { reliefTemplate } = await mod('kit/kit')
  for (const [key, shape] of decodeForms(await read('places/architecture'))) reliefTemplate(key, shape)
  const { decodeDisplay, displayKey } = await mod('places/gant/gantDisplay')
  for (const [side, shape] of decodeDisplay(await read('places/gant/gantDisplay')))
    reliefTemplate(displayKey(side), shape)
  const { carveCeiling } = await mod('places/south/laliqueCeiling')
  carveCeiling(await read('places/south/laliqueCeiling'))
  const { readTrees } = await mod('plants/treeMesh')
  const { district } = await mod('places/district')
  // Drawing the beds empties the list of plants, so keep a copy for the checks.
  const { seedlings } = await mod('plants/bedding')
  const sown = seedlings(),
    beds = []
  sown.push = (...sowing) => {
    beds.push(...sowing)
    return Array.prototype.push.apply(sown, sowing)
  }
  const scene = new T.Scene()
  const built = district(
    scene,
    finishes,
    {
      atlas: new T.Texture(),
      bark: new T.Texture(),
      slopes: new T.Texture(),
      plants: new Proxy({}, { get: () => new T.Texture() }),
      trees: readTrees(await read('plants/trees')),
    },
    forms,
    (await mod('places/bridge/bridgeIron')).castIron(),
  )
  return { ...built, scene, finishes, forms, beds, plants: beds.flatMap((b) => b.plants) }
}
