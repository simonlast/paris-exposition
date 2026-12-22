import * as T from 'three'

// A periodic patch of a young wind sea, synthesised once at startup from a
// directional spectrum. Wavelengths span 1/6 to 1/70 of the tile, so three
// copies at unrelated scales cover five metres down to a few centimetres.
// Slopes, rather than normals, average correctly in the mip chain.
export const tile = 256
// One stored unit is this many standard deviations of the slope.
export const slopeRange = 4

function transform(re: Float64Array, im: Float64Array, start: number, stride: number) {
  for (let i = 1, j = 0; i < tile; i++) {
    let bit = tile >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i >= j) continue
    const a = start + i * stride,
      b = start + j * stride
    ;[re[a], re[b]] = [re[b], re[a]]
    ;[im[a], im[b]] = [im[b], im[a]]
  }
  for (let size = 2; size <= tile; size *= 2) {
    const half = size / 2
    for (let k = 0; k < half; k++) {
      const c = Math.cos((2 * Math.PI * k) / size),
        s = Math.sin((2 * Math.PI * k) / size)
      for (let i = k; i < tile; i += size) {
        const a = start + i * stride,
          b = a + half * stride
        const x = re[b] * c - im[b] * s,
          y = re[b] * s + im[b] * c
        re[b] = re[a] - x
        im[b] = im[a] - y
        re[a] += x
        im[a] += y
      }
    }
  }
}

export function waveSlopes() {
  const count = tile * tile
  const re = new Float64Array(count),
    im = new Float64Array(count)
  let seed = 1925
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (let j = 0; j < tile; j++)
    for (let i = 0; i < tile; i++) {
      const phase = 2 * Math.PI * random(),
        size = Math.sqrt(-2 * Math.log(random() + 1e-9))
      const x = i < tile / 2 ? i : i - tile,
        y = j < tile / 2 ? j : j - tile
      const k = Math.hypot(x, y)
      if (k < 4 || k > 90) continue
      // Slope energy per mode of an equilibrium range, k^-2 in the plane,
      // with a soft peak. The crests run across +x, with a broad spread.
      const across = Math.max(0, x / k)
      const energy = Math.exp(-((9 / k) ** 2)) * Math.exp(-((k / 62) ** 2)) * k ** -2
      const a = size * Math.sqrt(energy * (0.13 + across * across))
      // The two slope components are real, so pack them as one complex field.
      const c = Math.cos(phase) * a,
        s = Math.sin(phase) * a
      const add = (u: number, v: number, sx: number, sy: number, p: number, q: number) => {
        const n = ((u + tile) % tile) + tile * ((v + tile) % tile)
        // i*h*(sx + i*sy), where h=p+iq.
        re[n] += -(q * sx + p * sy)
        im[n] += p * sx - q * sy
      }
      add(x, y, x / k, y / k, c, s)
      add(-x, -y, -x / k, -y / k, c, -s)
    }
  for (let j = 0; j < tile; j++) transform(re, im, j * tile, 1)
  for (let i = 0; i < tile; i++) transform(re, im, i, tile)
  let sum = 0
  for (let i = 0; i < count; i++) sum += re[i] * re[i] + im[i] * im[i]
  const scale = 127.5 / (slopeRange * Math.sqrt(sum / count))
  const bytes = new Uint8Array(2 * count)
  for (let i = 0; i < count; i++) {
    bytes[2 * i] = Math.max(0, Math.min(255, Math.round(127.5 + re[i] * scale)))
    bytes[2 * i + 1] = Math.max(0, Math.min(255, Math.round(127.5 + im[i] * scale)))
  }
  return bytes
}

export function waveMap() {
  const tex = new T.DataTexture(waveSlopes(), tile, tile, T.RGFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.anisotropy = 8
  tex.needsUpdate = true
  return tex
}
