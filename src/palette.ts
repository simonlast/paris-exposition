import * as T from 'three'

// PAL1. Static indexed metre geometry with solid glTF metal/rough finishes.
// U selects one finish. V is the local surface visibility. No seams, custom
// shader, or material groups per part. See tools/blender/pack.mjs.
export function decodePalette(data: ArrayBuffer) {
  if (data.byteLength < 16) throw Error('Missing palette header')
  const [magic, count, indices, size] = new Uint32Array(data, 0, 4)
  if (
    magic !== 0x314c4150 ||
    !count ||
    count > 65535 ||
    !indices ||
    indices % 3 ||
    !size ||
    size > 128 ||
    data.byteLength !== 16 + 20 * count + 2 * indices + 8 * size
  )
    throw Error('Invalid palette mesh')
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(data, 16, 3 * count), 3))
  g.setAttribute(
    'normal',
    new T.BufferAttribute(new Int16Array(data, 16 + 12 * count, 3 * count), 3, true),
  )
  g.setAttribute('uv', new T.BufferAttribute(new Uint8Array(data, 16 + 18 * count, 2 * count), 2, true))
  g.setIndex(new T.BufferAttribute(new Uint16Array(data, 16 + 20 * count, indices), 1))
  const start = 16 + 20 * count + 2 * indices
  function table(offset: number) {
    const map = new T.DataTexture(new Uint8Array(data, start + offset, size * 4), size, 1)
    map.needsUpdate = true
    return map
  }
  const map = table(0),
    finish = table(4 * size)
  map.colorSpace = T.SRGBColorSpace
  // A single-channel ramp feeds interpolated vertex visibility to the
  // standard indirect-light calculation without darkening the albedo.
  const aoMap = new T.DataTexture(
    Uint8Array.from({ length: 256 }, (_, i) => i),
    1,
    256,
    T.RedFormat,
  )
  aoMap.unpackAlignment = 1
  aoMap.needsUpdate = true
  const material = new T.MeshStandardMaterial({
    aoMap,
    aoMapIntensity: 0.88,
    map,
    roughnessMap: finish,
    metalnessMap: finish,
    metalness: 1,
  })
  return { geometry: g, material }
}

export async function loadPalette(url: URL) {
  const response = await fetch(url)
  if (!response.ok) throw Error('Cannot load palette mesh ' + url.pathname)
  return decodePalette(await response.arrayBuffer())
}
