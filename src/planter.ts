import * as T from 'three'
import { box, relief } from './kit.ts'

// A47104S resolves plants spilling over both edges of the white hull,
// small red spots amongst lighter tips and a much darker rooted layer.
// Species and colours are uncertain. The card planes are fixed in the
// box, so turning along the rail exposes the gaps between individual sprays.
export function spray() {
  const position: number[] = [],
    normal: number[] = [],
    uv: number[] = []
  const color: number[] = [],
    bend: number[] = [],
    index: number[] = []
  for (let j = 0; j < 7; j++) {
    const a = 2.4 * j,
      dx = Math.sin(a),
      dz = Math.cos(a)
    const high = j < 3,
      trailing = j === 3 || j === 5
    const root = position.length / 3
    const w = high ? 0.224 : 0.231
    for (const tip of trailing ? [0, 0.5, 1] : [0, 1]) {
      const reach = 0.044 + (high ? 0.088 : 0.278) * tip
      const h =
        tip === 0
          ? -0.035
          : high
            ? 0.326 + 0.046 * dx
            : trailing && tip === 1
              ? -0.125
              : 0.119 + 0.041 * dz
      for (const s of [-1, 1]) {
        position.push(dx * reach + s * w * dz, h, dz * reach - s * w * dx)
        const n = new T.Vector3(dx + 0.38 * s * dz, high ? 0.91 : 0.32, dz - 0.38 * s * dx).normalize()
        normal.push(n.x, n.y, n.z)
        uv.push((high && j === 1 ? 0.25 : 0.75) + s * 0.244, 0.506 + tip * 0.488)
        const light = 0.54 + tip * (high ? 1.21 : 0.69) + dx * 0.12
        color.push(light * 1.07, light, light * 0.84)
        bend.push(0, 0, 0, tip * 0.12)
      }
    }
    index.push(root, root + 1, root + 2, root + 2, root + 1, root + 3)
    if (trailing) index.push(root + 2, root + 3, root + 4, root + 4, root + 3, root + 5)
  }
  // Small cupped heads. Use the opaque fibre patch of the same atlas,
  // with the warmth in the vertex colours. No extra sampler or pass.
  {
    const x = 0.123,
      y = 0.352,
      z = 0.078
    // Extend a stem from behind the lower leaves into the cup.
    const k = position.length / 3
    for (const t of [0, 1]) {
      for (const sign of [-1, 1]) {
        position.push(x * (0.35 + 0.65 * t) + sign * 0.0035, y * t - 0.018 * (1 - t), z * t)
        normal.push(0, 0.32, 0.95)
        bend.push(0, 0, 0, 0.1 * t)
        color.push(0.68, 1.16, 0.41)
        uv.push(0.75 + sign * 0.003, 0.25 + t * 0.005)
      }
    }
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
    const root = position.length / 3
    position.push(x, y, z)
    normal.push(0, 1, 0)
    bend.push(0, 0, 0, 0.1)
    color.push(1.18, 0.52, 0.08)
    uv.push(0.751, 0.251)
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6,
        dx = Math.cos(a),
        dz = Math.sin(a)
      const r = 0.039 + 0.008 * Math.sin(3 * a)
      position.push(x + dx * r, y + 0.015 + 0.031 * dz, z + 0.029 * dz)
      normal.push(-dx * 0.39, 0.74, -0.51 - 0.39 * dz)
      bend.push(0, 0, 0, 0.1)
      color.push(6.4, 0.89, 0.57)
      uv.push(0.75 + dx * 0.004, 0.25 + dz * 0.004)
      if (j % 2) index.push(root, root + j + 1, root + j)
    }
  }
  const g = new T.BufferGeometry()
  g.name = 'Planter spray'
  for (const [key, data, size] of [
    ['position', position, 3],
    ['normal', normal, 3],
    ['uv', uv, 2],
    ['color', color, 3],
    ['bend', bend, 4],
  ] as const)
    g.setAttribute(key, new T.Float32BufferAttribute(data, size))
  return g.setIndex(index)
}

export function flowerBoxes(
  start: number,
  end: number,
  y: number,
  z: number,
  { trough = true, plant = spray, every = 0.36 } = {},
) {
  if (trough) box((start + end) / 2, y, z, end - start, 0.25, 0.32, 0xf1e9d8)
  const n = Math.round((end - start) / every)
  for (let j = 0; j < n; j++) {
    const a = j * 2.4 + z + start
    const x = start + ((j + 0.5) * (end - start)) / n
    const h = 0.9 + 0.15 * Math.cos(a) + 0.17 * Math.sin(a * 0.23)
    relief(
      plant === spray ? 'boat-spray' : 'boat-thin-spray',
      plant,
      x,
      y + 0.25,
      z + 0.026 * Math.sin(a),
      1.17 + 0.12 * Math.cos(a * 5),
      h,
      1.11,
      j % 3 ? 0xfff2de : 0xb2d7c8,
      j * 137.5 + start * 38,
    )
  }
}
