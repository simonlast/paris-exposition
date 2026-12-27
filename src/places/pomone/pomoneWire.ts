import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'
import { relief, group } from '../../kit/kit.ts'
import { wireSeats } from './pomoneSeats.ts'

type Point = [number, number, number]

// A47152S and A47153S. Follow the continuous highlight around the top and
// down to the narrow seat returns. Wire gauges and hidden bends are estimates.
function frame() {
  const xyz: number[] = [],
    normals: number[] = [],
    index: number[] = []
  const sides = 5
  function wire(r: number, path: Point[], loop = false) {
    const start = xyz.length / 3
    const p = path.map((q) => new Vector3(...q))
    const across = new Vector3()
    for (let i = 0; i < p.length; i++) {
      const next = loop ? (i + 1) % p.length : Math.min(i + 1, p.length - 1)
      const prev = loop ? (i + p.length - 1) % p.length : Math.max(i - 1, 0)
      const forward = p[next].clone().sub(p[i]).normalize()
      const incoming = p[i].clone().sub(p[prev]).normalize()
      const t = forward.add(incoming).normalize()
      if (loop) across.set(0, 1, 0)
      else if (i === 0) across.set(Math.abs(t.x) < 0.8 ? 1 : 0, Math.abs(t.x) < 0.8 ? 0 : 1, 0)
      across.addScaledVector(t, -t.dot(across)).normalize()
      const side = t.clone().cross(across)
      for (let k = 0; k < sides; k++) {
        const a = (k * 2 * Math.PI) / sides
        const n = across.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a))
        normals.push(n.x, n.y, n.z)
        xyz.push(p[i].x + r * n.x, p[i].y + r * n.y, p[i].z + r * n.z)
        if (i === 0 && !loop) continue
        const j = start + ((i + p.length - 1) % p.length) * sides,
          u = j + k,
          v = j + ((k + 1) % sides)
        const b = start + i * sides
        index.push(u, v, b + k, v, b + ((k + 1) % sides), b + k)
      }
    }
    if (loop) return
    const last = start + (p.length - 1) * sides
    for (let k = 1; k < sides - 1; k++)
      index.push(start, start + k + 1, start + k, last, last + k, last + k + 1)
  }
  function mirror(r: number, points: Point[]) {
    wire(r, [
      ...points,
      ...points
        .slice(0, -1)
        .reverse()
        .map(([x, y, z]): Point => [-x, y, z]),
    ])
  }
  mirror(0.006, [
    [0.144, 0.432, -0.132],
    [0.177, 0.447, -0.151],
    [0.193, 0.483, -0.174],
    [0.221, 0.606, -0.205],
    [0.239, 0.704, -0.238],
    [0.246, 0.758, -0.25],
    [0.245, 0.784, -0.255],
    [0.24, 0.806, -0.26],
    [0.228, 0.823, -0.268],
    [0.209, 0.837, -0.278],
    [0.185, 0.848, -0.289],
    [0.146, 0.858, -0.302],
    [0.102, 0.865, -0.311],
    [0.052, 0.869, -0.318],
    [0, 0.87, -0.32],
  ])
  mirror(0.0046, [
    [0.244, 0.786, -0.255],
    [0.202, 0.794, -0.276],
    [0.146, 0.803, -0.295],
    [0.075, 0.811, -0.306],
    [0, 0.813, -0.311],
  ])
  for (const s of [-1, 1]) {
    // Return each arm into the rolled edge of the seat.
    wire(0.0056, [
      [s * 0.222, 0.61, -0.206],
      [s * 0.242, 0.613, -0.167],
      [s * 0.25, 0.611, -0.098],
      [s * 0.249, 0.599, 0.003],
      [s * 0.244, 0.585, 0.062],
      [s * 0.24, 0.579, 0.081],
      [s * 0.236, 0.568, 0.098],
      [s * 0.231, 0.554, 0.112],
      [s * 0.226, 0.534, 0.122],
      [s * 0.22, 0.509, 0.125],
      [s * 0.21, 0.483, 0.122],
      [s * 0.198, 0.461, 0.113],
      [s * 0.18, 0.442, 0.106],
      [s * 0.167, 0.432, 0.105],
    ])
  }
  // Each upright splits into a visible Y at the rim.
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) * Math.PI) / 2,
      c = Math.cos(a),
      s = Math.sin(a)
    const at = (y: number, w: number, h: number): Point => [w * c - h * s, y, w * s + h * c]
    wire(0.0067, [at(0, 0.235, 0), at(0.028, 0.235, 0), at(0.208, 0.21, 0), at(0.352, 0.19, 0)])
    for (const k of [-1, 1])
      wire(0.0054, [
        at(0.346, 0.191, 0),
        at(0.382, 0.188, k * 0.007),
        at(0.406, 0.183, k * 0.024),
        at(0.422, 0.176, k * 0.06),
        at(0.431, 0.183, k * 0.077),
      ])
  }
  // The seat rim is a closed loop. Keep a common section at the join.
  wire(
    0.0085,
    Array.from({ length: 32 }, (_, k) => {
      const a = (k * Math.PI) / 16
      return [0.199 * Math.sin(a), 0.432, 0.199 * Math.cos(a)]
    }),
    true,
  )
  const geometry = new BufferGeometry()
  geometry.name = 'Pomone · wire frame'
  geometry.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setIndex(index)
  return geometry
}

// A slight dish is estimated. Neither plate resolves detail on the seat.
function seat() {
  const xyz = [0, 0.432, 0, 0, 0.429, 0],
    index: number[] = []
  for (let j = 0; j < 32; j++) {
    const a = (j * Math.PI) / 16,
      c = Math.cos(a),
      s = Math.sin(a)
    for (const [r, y] of [
      [0.111, 0.433],
      [0.162, 0.436],
      [0.187, 0.44],
      [0.198, 0.439],
      [0.198, 0.433],
      [0.114, 0.43],
    ])
      xyz.push(r * s, y, r * c)
    const i = 2 + j * 6,
      k = 2 + ((j + 1) % 32) * 6
    index.push(0, i, k, 1, k + 5, i + 5)
    for (let p = 0; p < 5; p++) index.push(i + p, i + p + 1, k + p, k + p, i + p + 1, k + p + 1)
  }
  const pan = new BufferGeometry()
  pan.setAttribute('position', new Float32BufferAttribute(xyz, 3))
  pan.setIndex(index)
  pan.computeVertexNormals()
  pan.name = 'Pomone · round seat'
  return pan
}

export function wireChairs() {
  for (const [x, z, a] of wireSeats)
    group(x, 0, z, a, () => {
      const dark = 0x595852
      relief('pomone-wire', frame, 0, 0, 0, 1, 1, 1, dark)
      relief('pomone-seat', seat, 0, 0, 0, 1, 1, 1, 0xdad4c2)
    })
}
