import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { beam, both, box, drum, group, relief } from './kit'

// Primavera, Patout plate 48 plan 7. Dimensions in metres, +z faces
// the steps. The two closest octagon corners are controls on A47102S.
const ivory = 0xe7e1d3,
  stone = 0xbdb3a2,
  sill = 0x918679,
  bronze = 0x725e43,
  light = 0xf7f1d9,
  dark = 0x38352d,
  leaf = 0x4b592b
const tau = 2 * Math.PI,
  bays = 40,
  slope = 6.18 / 6.6
const radiusAt = (t: number) => 10 - 6.6 * t
const heightAt = (t: number) => 4.55 + 6.18 * t

// Low, convex glass bosses. A single indexed batch carries the whole
// staggered field. Analytic rim normals keep highlights round at distance.
function glass() {
  const xyz: number[] = [],
    normal: number[] = [],
    indices: number[] = []
  for (let j = 0; j < 18; j++) {
    const t = (j + 0.5) / 18,
      r = radiusAt(t)
    const count = Math.max(1, Math.round(((r * tau) / bays - 0.1) / 0.422 + (j % 2 ? -0.24 : 0.24)))
    for (let k = 0; k < count * bays; k++) {
      const a = ((k + 0.5) * tau) / (count * bays),
        s = Math.sin(a),
        c = Math.cos(a)
      const center = new T.Vector3(s * r, heightAt(t), c * r)
      const tangent = new T.Vector3(c, 0, -s)
      const up = new T.Vector3(-s, slope, -c).normalize()
      const n = new T.Vector3().crossVectors(tangent, up)
      const base = xyz.length / 3,
        sides = 5
      xyz.push(...center.clone().addScaledVector(n, 0.059).toArray())
      normal.push(...n.toArray())
      const size = Math.min(0.165, (((r * tau) / bays - 0.085) / count) * 0.42)
      for (let i = 0; i < sides; i++) {
        const b = (tau * i) / sides + j * 2.4
        const radial = tangent.clone().multiplyScalar(Math.cos(b)).addScaledVector(up, Math.sin(b))
        xyz.push(...center.clone().addScaledVector(radial, size).addScaledVector(n, -0.017).toArray())
        normal.push(...n.clone().addScaledVector(radial, 0.92).normalize().toArray())
        indices.push(base, base + 1 + i, base + 1 + ((i + 1) % sides))
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setIndex(indices)
  return g
}
function roof() {
  relief(
    'primavera-roof',
    () =>
      new T.LatheGeometry(
        [
          new T.Vector2(0, 4.36),
          new T.Vector2(10, 4.36),
          new T.Vector2(10, 4.55),
          new T.Vector2(3.4, 10.73),
          new T.Vector2(2.35, 11.83),
        ],
        48,
      ),
    0,
    0,
    0,
    1,
    1,
    1,
    ivory,
  )
  relief('primavera-glass', glass, 0, 0, 0, 1, 1, 1, 0xc6c6b8)
  for (let i = 0; i < bays; i++)
    group(0, 0, 0, (i * 360) / bays, () => {
      beam(0, 4.56, 10, 0, 10.76, 3.4, 0.069, 0.065, light)
    })

  for (let j = 0; j < 16; j++)
    group(0, 0, 0, j * 22.5, () => {
      box(0, 10.7, 3.3, 0.45, 0.73, 0.09, dark, 0, -0.16)
      for (const s of both) {
        beam(s * 0.32, 10.62, 3.46, s * 0.22, 11.31, 3.34, 0.16, 0.27, light)
        beam(s * 0.22, 11.31, 3.34, 0, 11.41, 3.32, 0.15, 0.26, light)
      }
    })
  relief(
    'primavera-crown',
    () => new T.SphereGeometry(1, 20, 4, 0, tau, 0, Math.PI / 2),
    0,
    11.83,
    0,
    2.38,
    1.02,
    2.38,
    0x878b83,
  )
}

// Raised block capitals. Outlines run on a unit grid, with counters
// following the first contour. The smaller lines share these forms.
const letters: Record<string, string[]> = {
  A: ['00 39 69 90 70 63 33 20', '35 48 55'],
  D: ['00 09 59 88 96 93 81 60', '22 27 57 76 73 52'],
  E: ['00 09 89 87 27 26 76 74 24 22 82 80'],
  G: ['98 77 67 37 26 23 32 72 74 54 56 96 91 70 20 01 08 29 79'],
  I: ['00 09 29 20'],
  L: ['09 29 22 82 80 00'],
  M: ['00 09 29 45 79 99 90 70 75 43 25 20'],
  N: ['00 09 29 73 79 99 90 70 26 20'],
  P: ['00 09 69 88 96 84 63 23 20', '25 27 67 76 65'],
  R: ['00 09 69 88 96 84 63 90 60 43 23 20', '25 27 67 76 65'],
  S: ['98 87 37 26 74 92 80 10 01 12 62 23 05 06 18 39 79'],
  T: ['09 89 87 57 50 30 37 07'],
  U: ['09 29 23 32 62 73 79 99 92 70 20 02'],
  V: ['09 29 43 79 99 60 30'],
  "'": ['09 29 26 05'],
}
function title(text: string) {
  const shapes: T.Shape[] = []
  let cursor = 0
  for (const char of text) {
    if (char === ' ') {
      cursor += 5
      continue
    }
    const [outer, ...holes] = letters[char].map((path) =>
      path.split(' ').map((p) => new T.Vector2(cursor + Number(p[0]), Number(p[1]))),
    )
    const glyph = new T.Shape(outer)
    for (const hole of holes) glyph.holes.push(new T.Path(hole))
    shapes.push(glyph)
    cursor += char === 'I' || char === "'" ? 4 : 10
  }
  const g = new T.ExtrudeGeometry(shapes, { bevelEnabled: false, depth: 1 })
  return g.center().scale(1 / (cursor - 1), 1 / 9, 1)
}
function plaque() {
  return mergeGeometries([
    title('PRIMAVERA').scale(3.4, 0.405, 1).translate(0, 0.44, 0),
    title("ATELIER D'ART").scale(1.98, 0.19, 1),
    title('DES GRANDS MAGASINS DU PRINTEMPS').scale(4.93, 0.188, 1).translate(0, -0.34, 0),
  ])
}
function foliage(x: number, y: number, z: number, w: number, h: number, d: number, t: number) {
  relief(
    'primavera-leaf',
    () => new T.IcosahedronGeometry(0.5),
    x,
    y,
    z,
    w,
    h,
    d,
    Math.sin(t) > 0 ? leaf : 0x73763e,
    11 * Math.sin(t),
  )
}
function planting(y: number, z: number, width: number, n: number) {
  box(0, y - 0.03, z, width, 0.22, 0.46, leaf)
  for (let i = 0; i < n; i++) {
    const t = i * 2.4 + y
    foliage(
      ((i + 0.5) / n - 0.5) * width,
      y + 0.19,
      z + 0.044 * Math.sin(t),
      (width / n) * 1.56,
      0.57 + 0.11 * Math.cos(t),
      0.72,
      t,
    )
  }
}
function facade() {
  drum(0, 0, -0.55, 10, 4.35, ivory, 8)
  drum(0, 4.32, -0.55, 10.12, 0.23, sill, 8)
  for (let i = 0; i < 8; i++)
    group(0, 0, -0.55, 45 * i, () => {
      if (i !== 0) {
        box(0, 0.04, 9.66, 7.74, 0.45, 0.98, stone)
        planting(0.48, 9.72, 7.51, i <= 2 ? 7 : 5)
        box(0, 4.31, 9.62, 8.31, 0.24, 1.04, sill)
        planting(4.52, 9.88, 7.5, i <= 2 ? 7 : 5)
      }
      if (i === 1) {
        box(0.32, 2.56, 9.26, 8.16, 1.74, 0.075, stone)
        relief('primavera-plaque', plaque, 0.91, 3.37, 9.327, 1, 1, 0.064, light)
        for (const x of both)
          for (const y of [3.3, 3.44]) box(0.91 + x * 1.38, y, 9.329, 0.64, 0.045, 0.066, light)
      }
      if (i === 6 || i === 2) {
        box(0, 1.9, 9.246, 1.98, 1.95, 0.068, dark)
        for (let j = -1; j <= 1; j++) box(0.49 * j, 1.9, 9.285, 0.039, 1.95, 0.045, sill)
        box(0, 2.75, 9.285, 1.94, 0.03, 0.055, sill)
        box(0, 3.35, 9.83, 2.08, 0.063, 1.5, ivory, 0, 0.78)
        for (const s of both) beam(s, 2.83, 9.24, s, 2.83, 10.35, 0.028, 0.028, bronze)
      }
      if (i !== 0 && i !== 7) {
        drum(-3.83, 0, 9.24, 0.71, 4.4, leaf, 8)
        drum(-3.83, 0, 9.24, 1.08, 0.68, stone, 8)
        drum(-3.83, 4.4, 9.24, 0.99, 0.22, sill, 8)
        foliage(-3.83, 4.96, 9.24, 2.14, 1.34, 2.14, i)
        group(-3.83, 0, 9.24, 0, () => planting(4.62, 0.47, 1.41, 3))
      }
    })
}
function entrance() {
  for (let i = 0; i < 6; i++) {
    relief(
      'primavera-stair',
      () => new T.CylinderGeometry(1, 1, 1, 12),
      0,
      ((i + 0.5) * 0.94) / 6,
      10.22,
      5.02 - 0.28 * i,
      0.94 / 6,
      3.1 - 0.28 * i,
      ivory,
    )
  }
  box(0, 0.94, 9.12, 6, 6.31, 1.49, dark)
  box(0, 0.94, 8.3, 7.3, 7.3, 2.84, stone)
  box(0, 7.25, 9.75, 7, 0.94, 2.27, stone)
  box(0, 8.19, 9.75, 7.4, 0.14, 2.38, light)
  relief('primavera-entry', () => title('PRIMAVERA'), 0, 7.72, 10.91, 4.91, 0.53, 0.064, light)
  for (const s of both)
    group(s * 3.5, 0, 10.45, 0, () => {
      drum(0, 0, 0, 0.97, 7.53, stone, 16)
      drum(0, 7.53, 0, 1.09, 0.52, ivory, 16)
      drum(0, 8.35, 0, 1.13, 0.1, light, 16)
      foliage(0, 8.77, 0, 2.34, 1.53, 2.34, 1)
      for (let k = 0; k < 8; k++)
        group(0, 0, 0, 45 * k, () => {
          foliage(0, 8.76, 0.83, 1, 0.91 + 0.21 * Math.cos(k * 2.4), 0.91, k * 2.4)
          if (k % 2) {
            beam(0, 8.72, 1.026, 0.071 * Math.cos(k), 7.47, 1.02, 0.127, 0.071, leaf)
            foliage(0.043, 7.55, 1.032, 0.21, 0.91, 0.174, k)
          }
          box(0, 0.94, 0.965, 0.23, 6.59, 0.07, ivory)
          box(0, 8.04, 0.94, 0.2, 0.32, 0.22, ivory)
        })
      beam(-s * 0.8, 1.79, 0.88, -s * 0.28, 0.83, 2.26, 0.044, 0.044, sill)
      box(-s * 0.28, 0.05, 2.26, 0.041, 0.8, 0.041, sill)
    })
}
export function primavera() {
  group(0, 0, 0, -135, () => {
    facade()
    roof()
    entrance()
  })
}
