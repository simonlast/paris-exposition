import * as T from 'three'
import type { Pictures } from './renderer/pictures.ts'

// Everything on show at plot 16, cut and draped offline by
// tools/storefront/simultane.mjs. One print atlas serves three finishes.
// SLT1: counts, then position, normal with light, uv and index per finish.
export const stockScale = 6
const finishes = ['cloth', 'goods', 'gloss'] as const

export function decodeStock(data: ArrayBuffer) {
  const header = new Uint32Array(data, 0, 7)
  if (header[0] !== 0x31544c53) throw Error('Invalid shop display')
  let at = 28
  return finishes.map((finish, i) => {
    const count = header[1 + 2 * i],
      corners = header[2 + 2 * i]
    const g = new T.BufferGeometry()
    g.name = 'Simultané · ' + finish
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

export function stockMaterials(map: T.Texture) {
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  // Shaded lamps behind the window head light the goods evenly, day and night.
  const lit = { map, vertexColors: true, emissive: 0xffe9c8, emissiveMap: map, emissiveIntensity: 0.17 }
  return [
    new T.MeshStandardMaterial({ ...lit, roughness: 0.92, side: T.DoubleSide }),
    new T.MeshStandardMaterial({ ...lit, roughness: 0.62 }),
    new T.MeshStandardMaterial({ ...lit, roughness: 0.31 }),
  ]
}

export async function loadStock(loader: Pictures, mesh: string, prints: string) {
  const [map, response] = await Promise.all([loader.loadAsync(prints), fetch(mesh)])
  if (!response.ok || !response.body) throw Error('Cannot load the Simultané display')
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  const materials = stockMaterials(map)
  return decodeStock(await new Response(stream).arrayBuffer()).map((geometry, i) => ({
    geometry,
    material: materials[i],
  }))
}
