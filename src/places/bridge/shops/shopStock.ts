import * as T from 'three'
import type { Pictures } from '../../../renderer/pictures.ts'
import { arrive } from '../../../loading/arrive.ts'
import { shapesOf } from '../../../loading/workshop/arrivals.ts'

// A shop's display, cut and draped offline by the tools in tools/storefront.
// One print atlas serves every finish of the shop.
// SLT1: counts, then position, normal with light, uv and index per finish.
export const stockScale = 6
type Finish =
  | 'cloth'
  | 'silk'
  | 'velvet'
  | 'goods'
  | 'gloss'
  | 'glaze'
  | 'lustre'
  | 'wood'
  | 'wax'
  | 'fur'
  | 'tulle'
  | 'steel'
  | 'iron'
  | 'forge'
  | 'silver'
  | 'plate'
  | 'crystal'
export const simultaneFinishes: Finish[] = ['cloth', 'goods', 'gloss']
export const weilFinishes: Finish[] = ['wood', 'gloss', 'goods', 'wax', 'cloth', 'fur']
export const enamelFinishes: Finish[] = ['wood', 'glaze', 'goods', 'cloth']

export const maxFinishes: Finish[] = ['gloss', 'goods', 'wax', 'cloth', 'fur']
export const batikFinishes: Finish[] = ['gloss', 'glaze', 'wood', 'goods', 'wax', 'cloth']
export const herbstFinishes = batikFinishes
export const cecilFinishes: Finish[] = ['gloss', 'wood', 'goods', 'wax']
export const beckerFinishes: Finish[] = ['gloss', 'goods', 'wax', 'cloth', 'silk', 'lustre']
export const gimelFinishes: Finish[] = ['gloss', 'goods', 'wax', 'cloth']
export const siegelFinishes: Finish[] = ['gloss', 'goods', 'wax', 'cloth', 'silk', 'glaze']
export const dumasFinishes: Finish[] = ['cloth', 'goods', 'gloss']
export const reineFinishes: Finish[] = ['wood', 'gloss', 'goods', 'wax', 'cloth', 'silk', 'fur', 'glaze']
export const linaFinishes: Finish[] = ['gloss', 'goods', 'wax', 'cloth', 'silk', 'tulle']
export const pleyelFinishes: Finish[] = ['gloss', 'lustre', 'goods', 'steel', 'cloth']
export const jourdainFinishes: Finish[] = ['glaze', 'lustre', 'gloss', 'goods', 'wood', 'cloth']
export const alexandreFinishes: Finish[] = [
  'steel',
  'iron',
  'forge',
  'gloss',
  'goods',
  'wax',
  'cloth',
  'silk',
  'glaze',
  'lustre',
]

export const acropoleFinishes: Finish[] = [
  'steel',
  'iron',
  'forge',
  'wax',
  'glaze',
  'gloss',
  'goods',
  'lustre',
]

export const tetardFinishes: Finish[] = [
  'steel',
  'iron',
  'forge',
  'silver',
  'plate',
  'crystal',
  'cloth',
  'goods',
  'gloss',
]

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
    const Index = count > 65535 ? Uint32Array : Uint16Array
    g.setIndex(new T.BufferAttribute(new Index(data, at, corners), 1))
    at += Math.ceil((corners * Index.BYTES_PER_ELEMENT) / 4) * 4
    return g
  })
}

// Woven stuff. One texel of a shop's prints is about half a millimetre of cloth, which is
// one yarn, so close by the threads can be told apart: each has its own tone, and here
// and there runs thicker. Fibres that stand off the cloth catch the light where it
// turns away from the eye: a breath on cotton, a bright edge on velvet.
// The yarns go by the prints as they were drawn, not by the size that is on the card just now. That
// one shrinks with distance (src/renderer/keep.ts), and may only do so if no finish asks for it.
const dots = 2048
function woven(material: T.MeshStandardMaterial, yarn: number, nap: number) {
  material.customProgramCacheKey = () => 'woven' + yarn + '/' + nap
  material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        float yarnTone(float i,float along){
          float a=fract(sin(i*12.9898)*43758.5453),b=fract(sin(i*78.233+3.1)*24634.6345);
          return (a-.5)+.9*smoothstep(.72,1.,sin(along*(.02+.03*b)+40.*a));
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        vec2 yarn=vMapUv*${dots}.;
        vec2 step2=fwidth(yarn);
        vec2 clear=1.-smoothstep(vec2(.3),vec2(1.1),step2);
        if(clear.x+clear.y>0.){
          vec2 cell=floor(yarn),at=fract(yarn)-.5;
          float over=mod(cell.x+cell.y,2.);
          vec2 round2=1.-4.*at*at;
          float lift=mix(round2.x,round2.y,over);
          float tone=mix(yarnTone(cell.x,yarn.y),yarnTone(cell.y+7.,yarn.x),over);
          diffuseColor.rgb*=1.+${yarn.toFixed(2)}*min(clear.x,clear.y)*(.55*(lift-.6)+.5*tone);
        }
        float turned=1.-abs(dot(normal,normalize(vViewPosition)));
        diffuseColor.rgb*=1.+${nap.toFixed(2)}*turned*turned*turned;`,
      )
  }
  return material
}

export function stockMaterials(map: T.Texture, finishes = simultaneFinishes) {
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  // No lamp is known behind these windows, so the goods have daylight only. A lamp
  // of zero strength keeps them in the program that other finishes share.
  const lit = { map, vertexColors: true, emissive: 0xffe9c8, emissiveMap: map, emissiveIntensity: 0 }
  // Forged iron, waxed: a soft metal sheen that follows every hammer mark.
  const forged = () =>
    new T.MeshStandardMaterial({ ...lit, metalness: 0.8, roughness: 0.34, envMapIntensity: 1.4 })
  // Polished silver mirrors the shop and the street, see streetMaterials.ts.
  const polished = () =>
    new T.MeshStandardMaterial({ map, vertexColors: true, metalness: 0.9, roughness: 0.2 })
  const make: Record<Finish, () => T.MeshStandardMaterial> = {
    cloth: () =>
      woven(new T.MeshStandardMaterial({ ...lit, roughness: 0.92, side: T.DoubleSide }), 0.5, 0.16),
    // Its pile drinks the light that falls straight on it.
    velvet: () =>
      woven(new T.MeshStandardMaterial({ ...lit, roughness: 0.98, side: T.DoubleSide }), 0.12, 1.5),
    // Satin and lamé, seen from both sides.
    silk: () =>
      woven(new T.MeshStandardMaterial({ ...lit, roughness: 0.4, side: T.DoubleSide }), 0.18, 0.35),
    goods: () => new T.MeshStandardMaterial({ ...lit, roughness: 0.62 }),
    gloss: () => new T.MeshStandardMaterial({ ...lit, roughness: 0.31 }),
    // Glass fused to iron, bright at every edge.
    glaze: () => new T.MeshStandardMaterial({ ...lit, roughness: 0.13, envMapIntensity: 0.6 }),
    // Black glaze. The even daylight of the room must not turn it grey.
    lustre: () => new T.MeshStandardMaterial({ ...lit, roughness: 0.2, envMapIntensity: 0.22 }),
    // Joinery on the street face takes daylight only.
    // A lamp of zero strength lets it share one program with the goods.
    wood: () => new T.MeshStandardMaterial({ ...lit, emissiveIntensity: 0, roughness: 0.36 }),
    steel: forged,
    iron: forged,
    forge: forged,
    silver: polished,
    plate: polished,
    // Cut crystal covers part of the samples of each pixel, as the net does.
    crystal: () =>
      new T.MeshStandardMaterial({
        ...lit,
        emissiveIntensity: 0.05,
        roughness: 0.05,
        opacity: 0.5,
        alphaToCoverage: true,
        envMapIntensity: 2,
      }),
    wax: () => new T.MeshStandardMaterial({ ...lit, roughness: 0.42 }),
    // Strands thin out from shell to shell through the alpha of the atlas.
    fur: () =>
      new T.MeshStandardMaterial({
        ...lit,
        roughness: 0.95,
        side: T.DoubleSide,
        // Each hair covers a share of the samples, so its edge stays soft.
        alphaToCoverage: true,
        // Hairs shade one another from the open sky at every angle.
        envMapIntensity: 0.6,
      }),
    // Net you can see through. It covers part of the samples of each pixel, so
    // it needs no sorting against the window in front of it.
    tulle: () =>
      new T.MeshStandardMaterial({
        ...lit,
        roughness: 0.95,
        side: T.DoubleSide,
        alphaToCoverage: true,
        envMapIntensity: 0.6,
      }),
  }
  return finishes.map((finish) => {
    const material = make[finish]()
    // A pelt under many thin shells would speckle itself with shadow.
    if (finish === 'fur' || finish === 'tulle') material.userData.fine = true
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
  const goods = async () => {
    const response = await arrive(mesh)
    if (!response.ok || !response.body) throw Error('Cannot load the display of ' + shop)
    const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
    return { shapes: decodeStock(await new Response(stream).arrayBuffer(), shop, finishes) }
  }
  const [map, { shapes }] = await Promise.all([
    loader.loadAsync(prints),
    shapesOf('goods of ' + shop, goods),
  ])
  const materials = stockMaterials(map, finishes)
  return shapes.map((geometry, i) => ({ geometry, material: materials[i] }))
}
