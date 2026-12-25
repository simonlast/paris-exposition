import { setSmoothNormals } from '../../geometry/mold.ts'
import * as T from 'three'

export const pi = Math.PI
type Vertex = [x: number, y: number, z: number, tone: number, exposure?: number]
export type Profile = [number, number, number?][]

// A one-segment bevel has the topology of a 3×3 grid on each face.
// Keep the grid indexed, including the separate normals at the arrises.
// The outer row of each grid rounds away from the flat centre.
export function bevel(w: number, h: number, d: number, edge: number) {
  const box = new T.BoxGeometry(1, 1, 1, 3, 3, 3)
  const { position, normal } = box.attributes
  const r = Math.min(edge, w / 2, h / 2, d / 2)
  const n = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    n.set(x - Math.sign(x) / 6, y - Math.sign(y) / 6, z - Math.sign(z) / 6).normalize()
    position.setXYZ(
      i,
      Math.sign(x) * (w / 2 - r) + r * n.x,
      Math.sign(y) * (h / 2 - r) + r * n.y,
      Math.sign(z) * (d / 2 - r) + r * n.z,
    )
    normal.setXYZ(i, n.x, n.y, n.z)
  }
  return box
}

// Keep the long component and index loops independent of attribute
// lookups. Each sees only the source and destination typed arrays.
function packNormals(src: Float32Array, dst: T.TypedArray, offset: number) {
  // Unit vectors stay in [-1,1]. Quantize once after all transforms.
  for (let i = 0; i < src.length; i++) dst[offset + i] = Math.round(src[i] * 32767)
}

function appendIndices(src: T.TypedArray, dst: T.TypedArray, offset: number, vertex: number) {
  for (let i = 0; i < src.length; i++) dst[offset + i] = src[i] + vertex
}

export class Masonry {
  parts: T.BufferGeometry[] = []
  add(g: T.BufferGeometry, shade = 1) {
    const pos = g.getAttribute('position'),
      tones = [],
      uv = []
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i)
      tones.push(shade, shade, 1)
      uv.push(x + 0.66 * z, y - 0.71 * z)
    }
    g.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    if (!g.index) g.setIndex(Array.from({ length: pos.count }, (_, i) => i))
    this.parts.push(g)
  }
  block(x: number, y: number, z: number, w: number, h: number, d: number, edge = 0.012, shade = 1) {
    const g = edge ? bevel(w, h, d, edge) : new T.BoxGeometry(w, h, d)
    this.add(g.translate(x, y + h / 2, z), shade)
  }
  patch(n: number, m: number, f: (u: number, v: number) => Vertex, flip = false) {
    const pos = [],
      tone = [],
      uv = [],
      indices = []
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const [x, y, z, t, sky = 1] = f(i / n, j / m)
        pos.push(x, y, z)
        tone.push(t, t, sky)
        uv.push(x + 0.731 * z, y - 0.57 * z)
        if (i && j) {
          const c = j * (n + 1) + i,
            a = c - n - 2,
            b = a + 1,
            d = c - 1
          if (flip) indices.push(a, d, b, b, d, c)
          else indices.push(a, b, d, b, c, d)
        }
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(tone, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(indices)
    setSmoothNormals(g)
    this.parts.push(g)
    return g
  }
  turned(x: number, y: number, z: number, profile: Profile) {
    return this.patch(16, profile.length - 1, (u, v) => {
      const [h, r, c = 1] = profile[Math.round(v * (profile.length - 1))]
      return [x + r * Math.cos(2 * pi * u), y + h, z - r * Math.sin(2 * pi * u), c]
    })
  }
  finish(root: T.Object3D, mat: T.Material) {
    // Pack straight into the shared mesh. The parts have metric UVs and
    // independent RGB data, including custom exposure and material channels.
    let count = 0,
      length = 0
    for (const g of this.parts) {
      count += g.attributes.position.count
      length += g.index!.count
    }
    const geometry = new T.BufferGeometry()
    const Index = count > 65535 ? T.Uint32BufferAttribute : T.Uint16BufferAttribute
    const index = new Index(length, 1)
    geometry.setIndex(index)
    const buffers: Record<string, T.BufferAttribute> = {
      position: new T.BufferAttribute(new Float32Array(count * 3), 3),
      color: new T.BufferAttribute(new Float32Array(count * 3), 3),
      uv: new T.BufferAttribute(new Float32Array(count * 2), 2),
      normal: new T.Int16BufferAttribute(count * 3, 3, true),
    }

    let vertex = 0,
      cursor = 0
    for (const g of this.parts) {
      const keys = Object.keys(g.attributes)
      if (keys.length !== 4) throw Error('Incomplete stone attributes')
      for (const name of keys) {
        const src = g.attributes[name],
          dst = buffers[name]
        if (
          !dst ||
          src.normalized ||
          src.itemSize !== dst.itemSize ||
          !(src.array instanceof Float32Array) ||
          src.array.length !== dst.itemSize * g.attributes.position.count
        )
          throw Error('Unexpected stone attribute ' + name)
        const offset = vertex * src.itemSize
        if (name === 'normal') packNormals(src.array, dst.array, offset)
        else dst.array.set(src.array, offset)
      }
      const indices = g.index!.array
      appendIndices(indices, index.array, cursor, vertex)
      cursor += indices.length
      vertex += g.attributes.position.count
    }
    for (const name of Object.keys(this.parts[0].attributes)) geometry.setAttribute(name, buffers[name])
    const mesh = new T.Mesh(geometry, mat)
    mesh.castShadow = mesh.receiveShadow = true
    root.add(mesh)
    return mesh
  }
}

// Cosine-weighted solid angle of an aperture. Integrate the projected
// horizontal strips from the receiver to a rectangle with the width
// and approximate area of the vault. The high arch is not rectangular.
export function aperture(run: number, width: number, height: number) {
  const d = Math.max(0.001, run),
    r = Math.hypot(d, height)
  return (Math.atan(width / d) - (d / r) * Math.atan(width / r)) / (2 * pi)
}
// Positive run is into the passage. Both surveyed mouths admit sky,
// even though the straight lining stops where the skew begins. Keep
// the same exterior horizon approximation and small bounce floor as SW.
export function floorExposure(
  run: number,
  lateral: number,
  radius: number,
  height: number,
  span: number,
) {
  if (run <= 0) return 0.5 + Math.atan((-2 * run) / height) / pi
  const x = Math.min(Math.abs(lateral), radius)
  const light = (d: number) => aperture(d, radius - x, height) + aperture(d, radius + x, height)
  return Math.max(0.012, light(run) + light(span - run))
}

export function roll(t: number) {
  return 0.163 * Math.pow(Math.max(0, Math.sin(pi * t)), 0.66) - 0.042
}
export function shade(t: number, i: number) {
  return (
    (0.128 + 0.905 * Math.pow(Math.max(0, Math.sin(pi * t)), 0.42)) * (0.971 + 0.04 * Math.sin(i * 8.16))
  )
}

// R is the local stone tone, G selects the floor finish. B holds the
// visible fraction of the hemisphere used for indirect illumination.
export function stoneVisibility(parts: T.BufferGeometry[], data: { exposure: string }) {
  const bytes = atob(data.exposure)
  let offset = 0
  for (const g of parts) {
    const color = g.attributes.color
    for (let i = 0; i < color.count; i++) color.setZ(i, bytes.charCodeAt(offset++) / 255)
  }
  if (offset !== bytes.length) throw Error('Stale stone visibility')
}
