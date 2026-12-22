import * as T from 'three'
import type { Pictures } from './renderer/pictures.ts'

// A shop's display, cut and draped offline by the tools in tools/storefront.
// One print atlas serves every finish of the shop.
// SLT1: counts, then position, normal with light, uv and index per finish.
export const stockScale = 6
export type Finish =
  | 'cloth'
  | 'goods'
  | 'gloss'
  | 'glaze'
  | 'wood'
  | 'wax'
  | 'fur'
  | 'steel'
  | 'iron'
  | 'forge'
  | 'crystal'
  | 'plate'
  | 'stone'
  | 'bronze'
  | 'glow'
export const simultaneFinishes: Finish[] = ['cloth', 'goods', 'gloss']
export const weilFinishes: Finish[] = ['wood', 'gloss', 'goods', 'wax', 'cloth', 'fur']
export const enamelFinishes: Finish[] = ['wood', 'glaze', 'goods', 'cloth']

export const maxFinishes: Finish[] = ['gloss', 'goods', 'wax', 'cloth', 'fur']
export const batikFinishes: Finish[] = ['gloss', 'glaze', 'wood', 'goods', 'wax', 'cloth']

// Three shares of one hammered metal, because an index reaches 65,535 corners.
export const kissFinishes: Finish[] = [
  'steel',
  'iron',
  'forge',
  'wood',
  'goods',
  'gloss',
  'glaze',
  'cloth',
]

export const hebrardFinishes: Finish[] = ['plate', 'wood', 'goods', 'gloss', 'glaze', 'cloth', 'crystal']

export function decodeStock(data: ArrayBuffer, shop = 'Simultané', finishes = simultaneFinishes) {
  const words = 1 + 2 * finishes.length
  const header = new Uint32Array(data, 0, words)
  if (header[0] !== 0x31544c53) throw Error('Invalid shop display')
  let at = 4 * words
  return finishes.map((finish, i) => {
    const count = header[1 + 2 * i],
      corners = header[2 + 2 * i]
    const g = new T.BufferGeometry()
    g.name = shop + ' · ' + finish
    const position = new T.InterleavedBuffer(new Int16Array(data, at, count * 4), 4)
    g.setAttribute('position', new T.InterleavedBufferAttribute(position, 3, 0, true))
    at += count * 8
    const packed = new Int8Array(data, at, count * 4)
    const normal = new T.InterleavedBuffer(packed, 4)
    g.setAttribute('normal', new T.InterleavedBufferAttribute(normal, 3, 0, true))
    // The same light on all three channels keeps the vertex format standard.
    const light = new Uint8Array(count * 4)
    for (let k = 0; k < count; k++) {
      light.fill(packed[4 * k + 3] * 2, 4 * k, 4 * k + 3)
      light[4 * k + 3] = 255
    }
    const shade = new T.InterleavedBuffer(light, 4)
    g.setAttribute('color', new T.InterleavedBufferAttribute(shade, 3, 0, true))
    at += count * 4
    g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(data, at, count * 2), 2, true))
    at += count * 4
    g.setIndex(new T.BufferAttribute(new Uint16Array(data, at, corners), 1))
    at += Math.ceil((corners * 2) / 4) * 4
    return g
  })
}

// Clear glass shows what stands behind it. It closes towards its outline, and
// round every fleck and bubble that the print puts in the wall.
function crystal(lit: T.MeshStandardMaterialParameters) {
  const material = new T.MeshStandardMaterial({
    ...lit,
    transparent: true,
    depthWrite: false,
    roughness: 0.06,
    envMapIntensity: 1.5,
  })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float edge = 1.0 - abs(dot(normal, normalize(vViewPosition)));
      float print = dot(sampledDiffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
      // The bake leaves bright only what mirrors the lamps and the open front.
      float glint = smoothstep(0.52, 0.8, vColor.r);
      float shine = max(max(totalSpecular.r, totalSpecular.g), totalSpecular.b);
      diffuseColor.a = clamp(0.24 + 0.55 * edge * edge * edge + 0.62 * smoothstep(0.75, 0.15, print) + shine + 0.7 * glint, 0.0, 1.0);
      outgoingLight *= 1.0 - 0.75 * edge * edge * (1.0 - min(1.0, 2.0 * shine + glint));
      outgoingLight += 0.4 * glint;
      #include <opaque_fragment>`,
    )
  }
  material.customProgramCacheKey = () => 'crystal'
  return material
}

// Polished copper and silver. The bake holds what the metal mirrors, so its
// glow follows the baked light instead of lying evenly over the piece.
function plate(lit: T.MeshStandardMaterialParameters) {
  const material = new T.MeshStandardMaterial({
    ...lit,
    emissiveIntensity: 0.6,
    metalness: 0.85,
    roughness: 0.3,
    envMapIntensity: 0.9,
  })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n      totalEmissiveRadiance *= vColor.rgb;',
    )
  }
  material.customProgramCacheKey = () => 'plate'
  return material
}

export function stockMaterials(map: T.Texture, finishes = simultaneFinishes) {
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  // Shaded lamps behind the window head light the goods evenly, day and night.
  const lit = { map, vertexColors: true, emissive: 0xffe9c8, emissiveMap: map, emissiveIntensity: 0.17 }
  // Forged iron, waxed: a soft metal sheen that follows every hammer mark.
  const forged = () =>
    new T.MeshStandardMaterial({ ...lit, metalness: 0.8, roughness: 0.34, envMapIntensity: 1.4 })
  const make: Record<Finish, () => T.MeshStandardMaterial> = {
    cloth: () => new T.MeshStandardMaterial({ ...lit, roughness: 0.92, side: T.DoubleSide }),
    goods: () => new T.MeshStandardMaterial({ ...lit, roughness: 0.62 }),
    gloss: () => new T.MeshStandardMaterial({ ...lit, roughness: 0.31 }),
    // Glass fused to iron, bright at every edge.
    glaze: () => new T.MeshStandardMaterial({ ...lit, roughness: 0.13, envMapIntensity: 0.6 }),
    // Joinery on the street face takes daylight only.
    // A lamp of zero strength lets it share one program with the goods.
    wood: () => new T.MeshStandardMaterial({ ...lit, emissiveIntensity: 0, roughness: 0.36 }),
    steel: forged,
    iron: forged,
    forge: forged,
    // Fronts stand in daylight only: plaster, marble and leather, then metal.
    stone: () => new T.MeshStandardMaterial({ ...lit, emissiveIntensity: 0, roughness: 0.66 }),
    bronze: () =>
      new T.MeshStandardMaterial({ ...lit, emissiveIntensity: 0, metalness: 0.75, roughness: 0.36 }),
    // Alabaster and frosted glass with a lamp behind them.
    glow: () => new T.MeshStandardMaterial({ ...lit, emissiveIntensity: 1.5, roughness: 0.6 }),
    plate: () => plate(lit),
    crystal: () => crystal(lit),
    wax: () => new T.MeshStandardMaterial({ ...lit, roughness: 0.42 }),
    // Strands thin out from shell to shell through the alpha of the atlas.
    fur: () =>
      new T.MeshStandardMaterial({
        ...lit,
        emissiveIntensity: 0.3,
        roughness: 0.95,
        side: T.DoubleSide,
        alphaTest: 0.5,
        // Hairs shade one another from the open sky at every angle.
        envMapIntensity: 0.6,
      }),
  }
  return finishes.map((finish) => {
    const material = make[finish]()
    // A pelt under many thin shells would speckle itself with shadow.
    if (finish === 'fur') material.userData.fine = true
    return material
  })
}

export async function loadStock(
  loader: Pictures,
  mesh: string,
  prints: string,
  shop = 'Simultané',
  finishes = simultaneFinishes,
) {
  const [map, response] = await Promise.all([loader.loadAsync(prints), fetch(mesh)])
  if (!response.ok || !response.body) throw Error('Cannot load the display of ' + shop)
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  const materials = stockMaterials(map, finishes)
  return decodeStock(await new Response(stream).arrayBuffer(), shop, finishes).map((geometry, i) => ({
    geometry,
    material: materials[i],
  }))
}
