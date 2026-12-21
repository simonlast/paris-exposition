import { Shape, Path, ExtrudeGeometry, BufferGeometry, Float32BufferAttribute } from 'three'
import { box, backedPane, both, beam, drum, group, relief } from './kit.ts'

const wall = 0xede7d9,
  chalk = 0xf7efe0,
  shade = 0xcdc0aa,
  wood = 0x8e7659,
  iron = 0x564e42

// A73765X. Four shallow points, with the impost about 0.62 m below the crown.
// Back each reveal with a pane, leaving actual depth to the opening.
function arcade() {
  const p = new Shape()
  p.moveTo(-1.52, 0)
  p.lineTo(-1.52, 4.59)
  p.lineTo(1.52, 4.59)
  p.lineTo(1.52, 0)
  p.closePath()
  const h = new Path()
  h.moveTo(-1.135, 0.045)
  h.lineTo(1.135, 0.045)
  h.lineTo(1.135, 3.14)
  h.quadraticCurveTo(1.025, 3.45, 0, 3.83)
  h.quadraticCurveTo(-1.025, 3.45, -1.135, 3.14)
  h.closePath()
  p.holes.push(h)
  return new ExtrudeGeometry(p, { depth: 0.255, bevelEnabled: false, curveSegments: 4 })
}
function pointed(x: number, shut: boolean) {
  relief('corne-arch', arcade, x, 0, -0.255, 1, 1, 1, wall)
  backedPane(x, 0.026, -0.268, 2.36, 3.91, 0.071, shut ? 0x484344 : 0x3c3430)
  box(x, 2.56, -0.181, 2.31, 0.085, 0.12, shade)
  for (let j = -1; j <= 1; j++) {
    const y = shut ? 0.036 : 2.64
    box(x + j * 0.56, y, -0.19, 0.062, 3.85 - Math.abs(j) * 0.24 - y, 0.111, shade)
  }
  if (shut) for (const y of [0.91, 1.81]) box(x, y, -0.202, 2.3, 0.043, 0.074, wood)
}

function minaret(x: number) {
  // The two uprights remain visibly open above the small, dark lower lights.
  group(x, 0, 13.18, 0, () => {
    box(0, 4.55, 0, 1.99, 2.2, 2.08, wall)
    box(0, 6.67, 0, 2.24, 0.206, 2.25, chalk)
    box(0, 6.87, 0, 1.74, 0.327, 1.74, shade)
    box(0, 7.19, 0, 1.59, 2.24, 1.59, wall)
    for (const sign of both) {
      box(0, 7.36, 0.791 * sign, 0.394, 1.28, 0.04, iron)
      box(0.791 * sign, 7.36, 0, 0.04, 1.28, 0.394, iron)
      for (const side of both) box(sign * 0.493, 9.4, side * 0.493, 0.425, 6.66, 0.425, wall)
    }
    box(0, 15.95, 0, 1.54, 0.18, 1.54, chalk)
    box(0, 16.11, 0, 1.9, 0.137, 1.9, shade)
    box(0, 16.24, 0, 1.42, 0.209, 1.42, wall)
    for (const sign of both)
      for (const side of both) box(0.385 * sign, 16.44, 0.385 * side, 0.241, 0.64, 0.241, chalk)
    box(0, 17.05, 0, 1.38, 0.16, 1.38, wall)
    box(0, 17.2, 0, 1.62, 0.112, 1.62, shade)
    drum(0, 17.3, 0, 0.65, 1.61, 0xe1d4b5, 8, 0)
    drum(0, 18.58, 0, 0.055, 1.21, iron, 8)
    drum(0, 19.1, 0, 0.124, 0.118, wood, 8)
  })
}

// The lower quay already extends below the overhang. Sit both ranks
// on that slab, keeping the gaps open to the retaining wall behind.
function trestle() {
  const posts = [-9.45, -7.9, -4.88, -1.98, 1.2, 4.18, 5.64]
  for (const z of [12.02, 15.55]) {
    for (const y of [-3.02, -0.52]) box(-1.91, y, z, 15.48, 0.196, 0.198, wood)
    for (let i = 0; i < posts.length; i++) {
      const x = posts[i]
      box(x, -5.89, z, 0.174, 5.59, 0.174, wood)
      for (const s of both) beam(x, -1.46, z, x + s * 1.18, -0.369, z, 0.167, 0.172, wood)
      if (i > 1 && i < posts.length - 1)
        for (const s of both) {
          const a = posts[i - 1]
          beam(
            a,
            s > 0 ? -5.82 : -2.92,
            z + 0.118 * s,
            x,
            s > 0 ? -2.92 : -5.82,
            z + 0.118 * s,
            0.142,
            0.125,
            wood,
          )
        }
    }
  }
  for (const x of posts) {
    box(x, -0.49, 12.76, 0.21, 0.212, 6.49, wood)
    for (const s of both) beam(x, -5.81, 13.78 + s * 1.77, x, -2.92, 13.78 - s * 1.77, 0.153, 0.15, wood)
  }
}

export function corne() {
  trestle()
  box(-1.22, -0.321, 11.25, 19.1, 0.321, 9.38, shade)
  box(-1.22, -0.094, 15.87, 19.23, 0.092, 0.22, chalk)
  // In May only the east run is clearly complete.
  box(4.04, 0.022, 15.77, 8.35, 0.108, 0.164, wall)
  box(4.04, 0.733, 15.77, 8.36, 0.127, 0.174, chalk)
  for (const x of [-0.08, 2.672, 5.424, 8.176]) box(x, 0, 15.77, 0.173, 0.932, 0.19, wall)
  box(8.16, 0.73, 12.83, 0.184, 0.138, 5.83, chalk)
  for (let i = 1; i < 17; i++) box(8.16, 0, 15.77 - i * 0.342, 0.128, 0.76, 0.103, wall)
  for (let i = 0; i <= 24; i++) box(-0.08 + i * 0.344, 0, 15.77, 0.111, 0.764, 0.121, chalk)
  box(-1.07, 0, -2.49, 16.1, 4.65, 17.5, wall)
  box(-1.07, 0, 9.685, 15.52, 4.61, 6.88, wall)
  box(-1.07, 4.37, 1.16, 16.28, 0.207, 24.72, shade)
  box(-1.07, 4.55, 1.17, 16.62, 0.121, 25.07, wall)
  box(-1.07, 4.664, 1.13, 16.83, 0.16, 25.34, chalk)
  box(-1.07, 5.22, 1.17, 16.23, 0.122, 24.51, chalk)
  box(-1.07, 4.78, 1.11, 16.05, 0.7, 24.31, wall)
  // Back of upper setback and the small, square openings in its river face.
  box(-1.07, 5.43, 0.41, 15.86, 1.94, 21.37, wall)
  box(-1.07, 7.055, 0.45, 16.09, 0.2, 21.74, shade)
  box(-1.07, 7.25, 0.43, 16.31, 0.197, 22.04, chalk)
  for (let i = -1; i <= 1; i++) backedPane(-1.07 + i * 2.99, 5.77, 11.093, 0.74, 0.774, 0.041, 0x453e39)
  group(-1.07, 0, 13.4, 0, () => {
    for (let j = 0; j < 4; j++) pointed((j - 1.5) * 3.04, j > 1)
    for (const sign of both) {
      box(sign * 7.069, 0, -0.196, 1.978, 4.58, 0.411, wall)
      backedPane(sign * 6.77, 1.01, 0.012, 0.572, 1.84, 0.045, 0x493e39)
    }
  })
  for (const sign of both) {
    minaret(-1.07 + 6.77 * sign)
    group(-1.07 + sign * 8.05, 0, 9.78, -90 * sign, () => {
      for (const offset of both) pointed(offset * 1.52, true)
      for (const t of both) box(t * 3.29, 0, -0.152, 0.5, 4.58, 0.302, wall)
    })
  }
}

// La Tamise, A73765X, A45418 and A45687. The stair is in front
// of the terrace and separate from the floating dance hall.
const pitch = 0.2875,
  rise = 0.175,
  flight = 17
const crest = 1.34,
  landing = crest + pitch * flight,
  start = landing + 1.54,
  foot = start + pitch * flight
function archStair() {
  const p = new Shape()
  p.moveTo(-foot, -5.95)
  p.lineTo(-start, -2.975)
  p.lineTo(-landing, -2.975)
  p.lineTo(-crest, 0)
  p.lineTo(crest, 0)
  p.lineTo(landing, -2.975)
  p.lineTo(start, -2.975)
  p.lineTo(foot, -5.95)
  p.lineTo(5.29, -5.95)
  p.quadraticCurveTo(4.18, -2.19, 0, -0.915)
  p.quadraticCurveTo(-4.18, -2.19, -5.29, -5.95)
  p.closePath()
  return new ExtrudeGeometry(p, { depth: 1.61, bevelEnabled: false, curveSegments: 11 })
}

const railing = 0x734733
function stair() {
  // The rear rail clears the upper quay by 0.09 m. Carry the
  // narrow landing back to the edge of the glazed room.
  box(0, -0.414, 8.395, 2 * crest, 0.447, 1.568, wall)
  // The May photograph shows a central mullion and a dark space
  // behind it. The depth of the passage is unknown.
  backedPane(0, -5.946, 7.612, 8.89, 5.197, 0.115, 0x473f37)
  box(0, -5.985, 8.36, 1.07, 5.588, 1.559, shade)
  for (const sign of both) {
    box(sign * 1.345, -0.075, 8.388, 0.103, 1.03, 0.105, railing)
    box(sign * crest, 0.856, 8.41, 0.115, 0.116, 1.668, railing)
  }
  relief('tamise-stair', archStair, 0, 0, 9.17, 1, 1, 1, wall)
  for (const sign of both) {
    for (const [x, y] of [
      [crest, 0],
      [start, -flight * rise],
    ]) {
      for (let i = 0; i < flight; i++) {
        const X = sign * (x + pitch * (i + 0.5))
        box(X, y - rise * (i + 1.12), 9.98, pitch, rise * 1.12, 1.592, shade)
        if (i % 2 === 0) box(X, y - rise * i - 0.04, 10.76, 0.066, 0.91, 0.071, railing)
      }
      for (const v of [9.22, 10.78]) {
        for (const off of [0.08, 0.917])
          beam(
            sign * x,
            y + off,
            v,
            sign * (x + flight * pitch),
            y + off - flight * rise,
            v,
            0.108,
            0.106,
            railing,
          )
        for (const i of [0, flight])
          box(sign * (x + i * pitch), y - i * rise - 0.14, v, 0.125, 1.2, 0.125, railing)
        if (v < 10)
          for (let i = 1; i < flight; i += 2)
            box(sign * (x + pitch * i), y - rise * i - 0.078, v, 0.06, 0.99, 0.06, railing)
      }
      beam(
        sign * x,
        y - 0.183,
        10.79,
        sign * (x + flight * pitch),
        y - 0.183 - flight * rise,
        10.79,
        0.123,
        0.032,
        shade,
      )
    }
    for (const v of [9.22, 10.78]) {
      for (const off of [0.08, 0.917])
        box(sign * (landing + 0.77), -2.975 + off - 0.054, v, 1.54, 0.108, 0.106, railing)
      for (let j = 1; j < 5; j++)
        box(sign * (landing + j * 0.308), -2.985, v, 0.072, 0.94, 0.075, railing)
    }
    box(sign * (landing + 0.77), -5.956, 10.796, 1.62, 2.964, 0.084, shade)
    box(sign * (landing + 0.77), -5.712, 10.844, 1.24, 2.32, 0.042, 0xe1bd77)
    for (let i = 0; i < 12; i++) {
      const pt = (j: number) => {
        const t = j / 12
        return [sign * (8.36 * t - 3.07 * t * t), -0.84 - 2.55 * t - 2.5 * t * t]
      }
      const [x, y] = pt(i),
        [X, Y] = pt(i + 1)
      beam(x, y, 10.796, X, Y, 10.796, 0.136, 0.046, shade)
    }
  }
  for (const off of [0.08, 0.917]) box(0, off - 0.054, 10.78, 2 * crest, 0.108, 0.106, railing)
  for (let j = -3; j <= 3; j++) box(j * 0.335, -0.01, 10.78, 0.064, 0.912, 0.067, railing)
}

// In May the roof has a shallow upper table, a steeper striped
// skirt and light triangular returns at each corner.
const eave = 2.94
function hip() {
  const points: number[] = []
  const layers = [
    [11.77, 10.56, 0],
    [8.89, 7.68, 2.36],
    [8.17, 6.96, 2.85],
  ]
  const ring = layers.map(([w, d, y]) => [
    [-w, y, d],
    [w, y, d],
    [w, y, -d],
    [-w, y, -d],
  ])
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      const a = ring[i],
        b = ring[i + 1]
      points.push(...a[j], ...a[k], ...b[k], ...b[k], ...b[j], ...a[j])
    }
  for (const [i, next] of [
    [0, 3],
    [2, 1],
  ]) {
    const r = ring[i]
    points.push(...r[0], ...r[next], ...r[2], ...r[2], ...r[4 - next], ...r[0])
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(points, 3))
  g.computeVertexNormals()
  return g
}
export function tamise() {
  group(-0.52, 0, 0, 0, () => {
    box(0, -6.013, 0, 20.91, 6.036, 16.77, wall)
    box(0, -0.38, 0.02, 21.32, 0.437, 17.02, shade)
    box(0, 0.035, 0.015, 20.43, 2.96, 16.32, iron)
    box(0, 2.85, 0, 21.53, 0.18, 17.97, wall)
    // Four jointed sides. The May and June photographs identify
    // a glazed frontage and its west return. The rear is provisional.
    for (const a of [0, 90, 180, 270]) {
      const w = a % 180 ? 8.4 : 10.44,
        n = a % 180 ? 10 : 12
      const d = a % 180 ? 10.42 : 8.35
      group(0, 0, 0, a, () => {
        backedPane(0, 0.072, d - 0.129, 2 * w, 2.81, 0.139, 0x635953)
        for (let j = -n; j <= n; j++) {
          const x = (w * j) / n
          box(x, 0.053, d - 0.037, j % 3 ? 0.051 : 0.107, 2.867, 0.13, wood)
        }
        for (const y of [0.43, 1.11, 1.8, 2.41]) box(0, y, d - 0.04, 2 * w, 0.052, 0.13, shade)
        box(0, 2.53, d - 0.03, 2 * w, 0.341, 0.195, iron)
        const line = a % 180 ? 11.77 : 10.56,
          run = a % 180 ? 7.4 : 8.6
        const count = a % 180 ? 16 : 19
        for (let i = -count; i <= count; i++) {
          const x = (i * run) / count
          beam(x, eave, line, x, eave + 2.36, line - 2.88, 0.2, 0.028, 0xa28460)
          box(x, eave - 0.17, line - 0.038, 0.217, 0.196, 0.095, 0x907458)
        }
        box(0, eave - 0.18, line - 0.043, 2 * (a % 180 ? 10.56 : 11.77), 0.18, 0.075, 0xebdbb2)
      })
    }
    // The balcony boxes and their rails flank the head of the stairs.
    for (const sign of both) {
      for (let i = 0; i < 3; i++) {
        const x = sign * (5.06 + 1.88 * i)
        box(x, -0.387, 8.78, 1.88, 0.89, 1.02, wall)
        box(x, -0.29, 9.263, 1.88, 0.229, 0.151, 0xd4b675)
        box(x, 0.5, 8.75, 1.88, 0.078, 1.13, shade)
        if (i !== 1) {
          box(x, 0.573, 8.93, 1.58, 0.235, 0.58, 0x736c4b)
          box(x, 0.8, 8.93, 1.69, 0.057, 0.645, iron)
        }
      }
    }
    relief('tamise-hip', hip, 0, eave, 0, 1, 1, 1, 0xe7d8b9)
    group(-1.47, 0, 0.8, 0, stair)
  })
}
