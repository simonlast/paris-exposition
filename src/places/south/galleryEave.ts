// The eave shared by the foreign gallery, the tower entrances and the curved walks
// of the last court. The French gallery has its own in eastEave.ts. One bay of
// 6.36 m: a pierced beam, an orange soffit, a dark trough with small lamps, a
// terracotta fascia and a steep lip of white barrel tiles. The post line is
// z = 0. The section is where the lines of A45489 (west) cross those of A45595S
// (east): the eave reaches 1 m beyond the posts and hangs 5 m above the ground.
import * as T from 'three'
import { both } from '../../kit/kit.ts'
import { fuse, painted, sheet, slab, type V3 } from '../../kit/southKit.ts'
import { cloud, mix, shade } from './plumet.ts'

// Height of the ceiling behind the beam, and of the roof where roses hang.
export const ceiling = 5.21
export const roofAt = (z: number) => 5.75 - 0.22 * z

// The pierced beam over the posts.
function beam(part: number, twice = false) {
  const parts: T.BufferGeometry[] = [],
    n = Math.max(1, Math.round(14 * part)),
    L = 6.36 * part
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  // The web between the chords: tall ovals, with curved triangles above and
  // below each joint, so that only thin bars are left.
  add(slab(0, 4.86, 0, L, 0.06, 0.34, 0x4b4742), slab(0, 5.24, 0.09, L, 0.04, 0.17, 0x46423d))
  const iron = 0x77716a
  const web = new T.Shape(),
    w = (L - 0.36 * Math.min(1, part * 2)) / n,
    h = 0.33,
    q = h / 0.49
  web.moveTo(-L / 2, 0)
  web.lineTo(L / 2, 0)
  web.lineTo(L / 2, h)
  web.lineTo(-L / 2, h)
  web.closePath()
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w,
      y = h / 2
    const oval = new T.Path()
    oval.moveTo(x - 0.06, y - 0.205 * q)
    oval.lineTo(x + 0.06, y - 0.205 * q)
    oval.quadraticCurveTo(x + 0.145, y - 0.11 * q, x + 0.15, y)
    oval.quadraticCurveTo(x + 0.145, y + 0.11 * q, x + 0.06, y + 0.205 * q)
    oval.lineTo(x - 0.06, y + 0.205 * q)
    oval.quadraticCurveTo(x - 0.145, y + 0.11 * q, x - 0.15, y)
    oval.quadraticCurveTo(x - 0.145, y - 0.11 * q, x - 0.06, y - 0.205 * q)
    web.holes.push(oval)
    if (!i) continue
    for (const j of both) {
      const tip = new T.Path(),
        c = x - w / 2
      tip.moveTo(c - 0.105, y + j * 0.21 * q)
      tip.lineTo(c + 0.105, y + j * 0.21 * q)
      tip.quadraticCurveTo(c + 0.035, y + j * 0.15 * q, c, y + j * 0.065 * q)
      tip.quadraticCurveTo(c - 0.035, y + j * 0.15 * q, c - 0.105, y + j * 0.21 * q)
      web.holes.push(tip)
    }
  }
  const cut = () =>
    painted(new T.ExtrudeGeometry(web, { depth: 0.05, curveSegments: 4, bevelEnabled: false }), iron)
  add(cut().translate(0, 4.915, 0.115))
  if (twice) {
    // The same web on the inner face, seen from under the porch (A46160).
    add(cut().translate(0, 4.915, -0.165), slab(0, 4.91, -0.05, L, 0.34, 0.02, 0x2a2623))
    add(slab(0, 5.24, -0.09, L, 0.04, 0.17, 0x46423d), slab(0, 5.2, -0.06, L, 0.14, 0.2, 0x3a3631))
    for (const i of both) add(slab(i * (L / 2 - 0.09), 4.91, -0.09, 0.18, 0.34, 0.17, 0x6b655e))
  }
  // Dark boards close the beam behind the web.
  add(slab(0, 4.91, 0.05, L, 0.34, 0.02, 0x2a2623))
  // The head of the beam meets the ceiling, so that no light comes between.
  add(slab(0, 5.2, 0.06, L, 0.14, 0.2, 0x3a3631))
  // A plain block over each post.
  for (const i of both) add(slab(i * (L / 2 - 0.09), 4.91, 0.09, 0.18, 0.34, 0.17, 0x6b655e))
  return parts
}

// The eave toward the sculpture court: the same pierced beam under a plain brown
// board, a flat roof, and a planted trough on short feet with two rods below it.
export function courtEave() {
  const L = 6.36
  const wood = (x: number, y: number, z: number) =>
    mix(0x6f4f35, 0x8a6544, cloud(x * 1.4 + z * 3, y * 9))
  const parts = [...beam(1), slab(0, 4.93, 0.985, L, 0.27, 0.035, wood)]
  const slope = (o: number, y: number, O: number, Y: number, paint: Parameters<typeof sheet>[3]) =>
    parts.push(sheet(24, 1, (u, v): V3 => [(u - 0.5) * L, y + (Y - y) * v, o + (O - o) * v], paint))
  slope(0.165, 5.28, 0.6, 5.02, wood)
  slope(0.6, 5.02, 0.97, 4.95, (x, y, z) => shade(wood(x, y, z), 0.86))
  slope(1.0, 5.2, 0.9, 5.225, 0x4a3a30)
  slope(0.9, 5.225, -0.2, 5.42, (x, _y, z) => mix(0xb5aa98, 0x8f8575, cloud(x * 2, z * 4)))
  slope(-0.2, 5.42, -0.21, 5.95, 0xe6ddcd)
  const cast = (x: number, y: number, z: number) =>
    mix(0xd6ccbb, 0xf1eadc, cloud(x * 2.2 + z, y * 3) * 0.7 + 0.3 * cloud(x * 11, y * 9))
  // Trough walls and the earth between them.
  for (const z of [0.29, 0.76]) parts.push(slab(0, 5.5, z, L, 0.42, 0.05, cast))
  parts.push(slab(0, 5.5, 0.525, L, 0.05, 0.42, cast), slab(0, 5.8, 0.525, L, 0.03, 0.42, 0x5c4c37))
  for (const x of [-2.4, 0, 2.4]) parts.push(slab(x, 5.24, 0.52, 0.1, 0.26, 0.36, 0xb9ae9c))
  for (const y of [5.3, 5.42]) parts.push(slab(0, y, 0.8, L, 0.022, 0.022, 0x4a443d))
  return fuse(...parts)
}

// The eave toward the court of the dancers: the pierced beam shows on both faces,
// a dull brown soffit slopes out from it, and round tiles end in a scalloped
// edge (A46160).
export function dancersEave() {
  const L = 6.36,
    parts = beam(1, true)
  const wood = (x: number, y: number, z: number) =>
    mix(0x5f5145, 0x786757, cloud(x * 1.4 + z * 3, y * 9))
  const slope = (o: number, y: number, O: number, Y: number, paint: Parameters<typeof sheet>[3]) =>
    parts.push(sheet(24, 1, (u, v): V3 => [(u - 0.5) * L, y + (Y - y) * v, o + (O - o) * v], paint))
  slope(0.165, 5.2, 0.9, 5.03, wood)
  slope(0.9, 5.03, 0.92, 5.075, (x, y, z) => shade(wood(x, y, z), 0.7))
  const n = 40,
    pitch = L / n
  for (let k = 0; k < n; k++)
    for (let r = 0; r < 3; r++) {
      const x = (k - (n - 1) / 2) * pitch + 0.01 * (cloud(k * 3.1, r) - 0.5),
        tone = mix(
          mix(0xa8765a, 0xd0a587, cloud(k * 7.3, r * 5 + 1)),
          0x8c7665,
          0.4 * cloud(k * 2.9, r + 9),
        ),
        z1 = 0.99 - r * 0.4 + 0.025 * cloud(k * 5.7, r * 3),
        fall = (z: number) => 5.085 + (0.99 - z) * 0.24 + (2 - r) * 0.003
      parts.push(
        sheet(
          7,
          2,
          (u, v): V3 => {
            const a = Math.PI * (1 - u),
              z = z1 - 0.5 * v,
              q = 0.066 - 0.012 * v
            return [x + q * Math.cos(a), fall(z) + q * Math.sin(a), z]
          },
          (X, _y, Z) => shade(tone, 0.86 + 0.24 * cloud(X * 30, Z * 12)),
        ),
        // The hollow tile between two round ones hangs a little below them.
        sheet(
          4,
          1,
          (u, v): V3 => {
            const z = z1 - 0.03 - 0.5 * v
            return [x + pitch / 2 + (u - 0.5) * 0.12, fall(z) - 0.045 * Math.sin(Math.PI * u) + 0.012, z]
          },
          shade(tone, 0.8),
        ),
        sheet(
          4,
          1,
          (u, v): V3 => {
            const z = z1 - 0.03 - 0.5 * v
            return [x + pitch / 2 + (u - 0.5) * 0.12, fall(z) - 0.045 * Math.sin(Math.PI * u) + 0.006, z]
          },
          shade(tone, 0.55),
          true,
        ),
      )
    }
  slope(0.2, 5.27, -0.2, 5.42, (x, _y, z) => mix(0xb5aa98, 0x8f8575, cloud(x * 2, z * 4)))
  slope(-0.2, 5.42, -0.21, 5.95, 0xe6ddcd)
  return fuse(...parts)
}

// A part bay keeps the same openings and tiles, only fewer of them.
// The western fascia is pale and jointed (A45488, A45489). The eastern one is
// brown and runs on without joints to the eye (A45594S, A45595S).
export function awning(part = 1, brown = false) {
  const parts: T.BufferGeometry[] = [],
    n = Math.max(1, Math.round(14 * part)),
    L = 6.36 * part
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  add(...beam(part))
  const slope = (
    o: number,
    y: number,
    O: number,
    Y: number,
    paint: number | ((x: number, y: number, z: number) => number),
    n = 1,
  ) => add(sheet(n, 1, (u, v): V3 => [(u - 0.5) * L, y + (Y - y) * v, o + (O - o) * v], paint))
  // Soffit in burnt orange, then a straight fillet and the trough behind it.
  // On the west it is a broad red-brown roll, twice as wide to the eye, and the
  // whole edge above it is slighter and sits higher (A45488, A45489).
  const up = brown ? 0 : 0.19
  if (brown) slope(0.165, 5.28, 0.7, 4.98, (x, y) => mix(0x9c6428, 0x7c4a1c, cloud(x * 1.3, y * 4)), 24)
  else {
    const roll: [number, number][] = [
      [0.165, 5.25],
      [0.2, 5.19],
      [0.28, 5.135],
      [0.4, 5.1],
      [0.53, 5.095],
      [0.64, 5.115],
      [0.71, 5.15],
      [0.735, 5.2],
    ]
    const m = roll.length - 1
    add(
      sheet(
        24,
        3 * m,
        (u, v): V3 => {
          const t = v * m,
            i = Math.min(m - 1, Math.floor(t)),
            f = t - i
          return [
            (u - 0.5) * L,
            roll[i][1] + (roll[i + 1][1] - roll[i][1]) * f,
            roll[i][0] + (roll[i + 1][0] - roll[i][0]) * f,
          ]
        },
        (x, y, z) => mix(0x8a6038, 0x6a4626, 0.75 * cloud(x * 1.1, z * 5) + 0.25 * cloud(x * 6, y * 9)),
      ),
    )
  }
  if (brown) add(slab(0, 4.965, 0.72, L, 0.035, 0.05, 0x7d6b58))
  add(slab(0, 4.99 + up, 0.735, L, 0.1, 0.02, 0x2b2420))
  slope(0.74, 5.08 + up, 0.985, 5.045 + up, 0x2b2420)
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (L / n)
    const q = new T.Shape()
    q.moveTo(0.745, 5.06)
    q.lineTo(0.745, 4.99)
    q.quadraticCurveTo(0.85, 4.985, 0.89, 4.95)
    q.lineTo(0.955, 4.94)
    q.lineTo(0.955, 5.04)
    q.closePath()
    const b = new T.ExtrudeGeometry(q, { depth: 0.16, curveSegments: 5, bevelEnabled: false })
    add(
      painted(
        b
          .translate(0, 0, -0.08)
          .rotateY(-Math.PI / 2)
          .translate(x, up, 0),
        0x4b4038,
      ),
    )
    // Small frosted lamp in a dark cup under the bracket's nose.
    add(
      painted(new T.CylinderGeometry(0.03, 0.03, 0.02, 8).translate(x, 4.94 + up, 0.915), 0x2d2723),
      painted(
        new T.CylinderGeometry(0.024, 0.02, 0.045, 8).translate(x, 4.912 + up, 0.915),
        brown ? 0x857a6b : 0xa79b87,
      ),
    )
  }
  // Fascia of terracotta slabs, their joints left open.
  const board = brown ? 0.135 : 0.088,
    sill = 5.035 + up - board
  add(slab(0, sill, 0.955, L, board, 0.02, 0x3a2219))
  for (let i = 0; i < 2 * n; i++) {
    const t = cloud(i * 3.1, 2)
    add(
      slab(
        (i - n + 0.5) * (L / 2 / n),
        sill,
        0.972,
        L / 2 / n - (brown ? 0.004 : 0.016),
        board,
        0.028,
        brown ? mix(0x80664f, 0x927761, t) : mix(0xad9a8c, 0xcbb9aa, t),
      ),
    )
  }
  // Brown cornice in three fillets.
  slope(0.985, 5.035 + up, 1.0, 5.055 + up, 0x4a3a30)
  slope(1.0, 5.055 + up, 1.0, 5.085 + up, 0x745c4c)
  slope(1.0, 5.085 + up, 1.02, 5.1 + up, 0x40322a)
  slope(1.02, 5.1 + up, 1.03, 5.145 + up, 0x6c5342)
  slope(1.03, 5.145 + up, 0.98, 5.155 + up, 0x3f2822)
  // Four shallow courses of small separate tiles stand steeply over the
  // cornice. In A45489 and A45594S they are broken and uneven, each a pale
  // block with a dark gap, and the edge against the sky is ragged.
  // The western ones are smaller and more broken still.
  const m = brown ? 2 * n : 3 * n,
    pitch = L / m,
    size = brown ? 1 : 0.74
  for (let k = 0; k < (brown ? 4 : 3); k++)
    for (let i = 0; i < m; i++) {
      const t = cloud(i * 2.7 + 9 * k, k * 3.3 + 1),
        s = cloud(i * 5.1 + k, 7 + k),
        // Alternate courses break joint.
        x = (i - (m - 1) / 2) * pitch + (k % 2 ? 0.25 : -0.25) * pitch + 0.03 * (t - 0.5)
      const o = 1.03 - 0.06 * k + 0.03 * (s - 0.5),
        y = 5.15 + up + 0.092 * (brown ? 1 : 1.12) * k + 0.03 * (t - 0.5),
        r = (0.082 + 0.016 * s) * size,
        lean = (brown ? 0.12 : 0.3) * (s - 0.5)
      add(
        sheet(
          6,
          3,
          (u, v): V3 => {
            const a = (u - 0.5) * Math.PI,
              e = v < 0.3 ? 0.8 + 0.2 * Math.sin((v / 0.3) * (Math.PI / 2)) : 1 - 0.1 * v,
              rise = v * 0.135
            return [
              x + Math.sin(a) * r * e + lean * rise,
              y + rise + Math.cos(a) * 0.022 * e,
              o - rise * 0.6 + Math.cos(a) * 0.034 * e,
            ]
          },
          (_x, Y) =>
            mix(
              mix(0xf6efe3, brown ? 0xb9ad9b : 0x9d917f, t * t),
              0x6f6456,
              Math.max(0, 0.6 - (Y - y) * 11),
            ),
        ),
      )
    }
  slope(1.0, 5.15 + up, 0.8, 5.52 + up / 4, 0x5f564a)
  // White balls stand along the eastern edge against the sky (A45557S). In the
  // west (A45489) the foot of each tile ends in a small shaded stud instead.
  for (let i = 0; i < m; i++)
    add(
      painted(
        new T.IcosahedronGeometry(brown ? 0.031 : 0.015, 1).translate(
          (i - (m - 1) / 2) * pitch,
          5.165 + up + 0.012 * (cloud(i * 3.7, 5) - 0.5),
          1.05,
        ),
        brown ? 0xf4eee2 : 0x9a8c7a,
      ),
    )
  // Flat tiles run back from the lip under the roses.
  slope(0.86, 5.5 + up / 5, 0.72, roofAt(0.72), 0xd5cbbb)
  slope(
    0.72,
    roofAt(0.72),
    -0.9,
    roofAt(-0.9),
    (x, _y, z) => mix(0xd9cfbf, 0xa79d8c, cloud(x * 3, z * 5)),
    40,
  )
  return fuse(...parts)
}
