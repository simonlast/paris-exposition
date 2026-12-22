// The whole district without a renderer: stand-in textures, everything else real.
// `mod` loads a file of src through Vite. Returns the scene and what went into it.
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import { linaStock } from './linaStock.mjs'
import { displays } from './storefront/stock.mjs'

// Files it reads besides code, for whoever keeps the result.
export const reads = ['gilding', 'architecture', 'gantDisplay', 'south/laliqueCeiling', 'trees'].map(
  (name) => `src/${name}.bin`,
)
const read = async (name) => {
  const data = await readFile(new URL(`../src/${name}.bin`, import.meta.url))
  // Zipped files begin so.
  const whole = data[0] === 0x1f && data[1] === 0x8b ? gunzipSync(data) : data
  return whole.buffer.slice(whole.byteOffset, whole.byteOffset + whole.byteLength)
}

export async function assemble(mod) {
  T.TextureLoader.prototype.loadAsync = async () => new T.Texture()
  const { streetMaterials } = await mod('streetMaterials')
  const coats = { scans: new T.Texture(), wear: new T.Texture() }
  const finishes = await streetMaterials(Promise.resolve(linaStock), Promise.resolve(coats), displays)
  const { decodeGilding } = await mod('gilding')
  const forms = decodeGilding(await read('gilding'))
  globalThis.window = {}
  const { decodeForms } = await mod('architectureForms')
  const { reliefTemplate } = await mod('kit')
  for (const [key, shape] of decodeForms(await read('architecture'))) reliefTemplate(key, shape)
  const { decodeDisplay, displayKey } = await mod('gantDisplay')
  for (const [side, shape] of decodeDisplay(await read('gantDisplay')))
    reliefTemplate(displayKey(side), shape)
  const { carveCeiling } = await mod('south/laliqueCeiling')
  carveCeiling(await read('south/laliqueCeiling'))
  const { readTrees } = await mod('treeMesh')
  const { district } = await mod('district')
  // Drawing the beds empties the list of plants, so keep a copy for the checks.
  const { seedlings } = await mod('bedding')
  const sown = seedlings(),
    plants = []
  sown.push = (...beds) => {
    plants.push(...beds.flatMap((b) => b.plants))
    return Array.prototype.push.apply(sown, beds)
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
      trees: readTrees(await read('trees')),
    },
    forms,
    (await mod('bridgeIron')).castIron(),
  )
  return { ...built, scene, finishes, forms, plants }
}
