import * as T from 'three'
import { grow, type Seedling } from '../../plants/bedding.ts'
import { dress } from '../../plants/canes.ts'
import { random } from '../../plants/weave.ts'
import { alpes, apart, pillarPairs } from './alpesPlan.ts'
import type { Form, XYZ } from './form.ts'

// What climbs and creeps in the ring of the Alpes-Maritimes, from A45538: thin roses that wind up
// the red pillars and stand off them on the side of the light, low reddish plants about their
// feet, ivy on the trunk before the terrace and a creeper that has run down from the oil jar.

const { terrace, ring } = alpes
const rad = Math.PI / 180
const shaft = 0.152
type Cane = { line: XYZ[]; about: readonly [x: number, z: number]; loose: boolean; thick: number }

// Seven canes to a pillar, each to its own height, and shoots that have let go.
const climbing: Cane[] = pillarPairs.slice(0, ring.length).flatMap(([x, z, way], i) =>
  [-1, 1].flatMap((s) => {
    const r = random(4100 + 17 * i + s)
    const [u, v] = [x + s * apart * Math.cos(way * rad), z + s * apart * Math.sin(way * rad)]
    const side = 6.283 * r()
    // Some plants have come far and some have hardly started.
    const strong = 0.9 + 0.25 * r()
    const canes: Cane[] = []
    const n = 7
    for (let k = 0; k < n; k++) {
      const top = Math.min(2.25, [2.05, 1.85, 1.6, 1.4, 1.1, 0.85, 0.7][k] * strong * (0.9 + 0.25 * r()))
      const wind = (r() - 0.45) * 2.2,
        start = side + 0.9 * k + 0.8 * (r() - 0.5),
        sway = 6.3 * r()
      const line = Array.from({ length: 12 }, (_, j): XYZ => {
        const h = j / 11
        const a = start + wind * top * h + 0.22 * Math.sin(sway + 7 * h)
        const off = shaft + 0.012 + 0.02 * r() + 0.07 * (1 - h) ** 4
        return [u + off * Math.cos(a), terrace + top * h, v + off * Math.sin(a)]
      })
      canes.push({ line, about: [u, v], loose: false, thick: 0.0045 })
      // Shoots that lean out and nod.
      for (let q = 0; q < 2; q++) {
        if (r() < 0.35) continue
        const j = 3 + Math.floor(8 * r())
        const [a, b, c] = line[j]
        const out = Math.atan2(c - v, a - u) + 1.4 * (r() - 0.5),
          long = 0.16 + 0.26 * r()
        canes.push({
          line: Array.from({ length: 5 }, (_, m): XYZ => {
            const t = m / 4
            return [
              a + Math.cos(out) * long * t * 0.75,
              b + long * (0.95 * t - 0.75 * t * t),
              c + Math.sin(out) * long * t * 0.75,
            ]
          }),
          about: [u, v],
          loose: true,
          thick: 0.0022,
        })
      }
    }
    return canes
  }),
)
// The creeper that hangs from the western jar, down its eastern side to the paving.
const [jarX, jarZ] = alpes.jars[0]
const falling: XYZ[][] = Array.from({ length: 13 }, (_, i) => {
  const r = random(4500 + i)
  // Seen from the avenue most of it hangs at the right.
  const a = 0.15 + 1.5 * (r() - 0.5) + (i > 9 ? 2.6 * r() + 0.8 : 0)
  const long = i > 9 ? 0.2 + 0.2 * r() : 0.35 + 0.55 * r()
  const n = 8
  return Array.from({ length: n }, (_, k): XYZ => {
    const t = k / (n - 1)
    const y = 0.93 + 0.07 * Math.sin(Math.min(1, 4 * t) * 3.1) - long * t ** 1.3
    const out = 0.13 + 0.24 * Math.sin(Math.min(1, 1.7 * t) * 1.5708) + 0.02 * r()
    const b = a + 0.25 * t * Math.sin(5 * t + i)
    return [jarX + out * Math.cos(b), terrace + y, jarZ + out * Math.sin(b)]
  })
})
export function alpesWood(f: Form) {
  for (const { line, thick } of climbing) {
    f.use('wood', 0x6a573d, f.vary(0.18))
    f.tube(line, (t) => thick * (1 - 0.6 * t), 4)
  }
  for (const line of falling) {
    f.use('wood', 0x6f6a45, f.vary(0.15))
    f.tube(line, (t) => 0.003 * (1 - 0.6 * t), 3)
  }
}

export function alpesClimbers() {
  const r = random(4700)
  const leaves: Seedling[] = [],
    roses: Seedling[] = []
  for (const { line, about, loose } of climbing) {
    dress(leaves, r, line, { round: about, step: loose ? 0.036 : 0.042, size: loose ? 0.95 : 1.12 })
    // A few late roses.
    if (!loose && r() < 0.3) {
      const [x, y, z] = line[5 + Math.floor(5 * r())]
      roses.push({
        x,
        y: y - 0.12,
        z,
        size: 0.36,
        height: 0.4,
        turn: 6.3 * r(),
        tilt: new T.Vector3(x - about[0], 0.25, z - about[1]).normalize(),
        colour: [0xe2b0b6, 0xeac6c4, 0xd89aa4][Math.floor(3 * r())],
      })
    }
  }
  for (const line of falling) dress(leaves, r, line, { round: [jarX, jarZ], step: 0.034, size: 0.95 })
  grow('roseTwig', leaves)
  grow('caneRose', roses)

  // Round the feet of each pair a low, close mound: dark round leaves, and among them small reddish
  // plants no higher than a hand (A45538, A45539).
  const low: Seedling[] = [],
    green: Seedling[] = []
  for (const [x, z, way] of pillarPairs.slice(0, ring.length)) {
    const [c, q] = [Math.cos(way * rad), Math.sin(way * rad)]
    const n = 104 + Math.round(16 * r())
    for (let i = 0; i < n; i++) {
      const a = 6.283 * r(),
        d = Math.sqrt(r())
      const [e, g] = [0.84 * d * Math.cos(a), 0.4 * d * Math.sin(a) * (1 + 0.25 * Math.sin(3 * a + x))]
      const seed: Seedling = {
        x: x + e * c - g * q,
        y: terrace - 0.01,
        z: z + e * q + g * c,
        size: 0.6 + 0.35 * r(),
        height: (0.5 + 0.35 * r()) * (1.1 - 0.4 * d ** 2),
        turn: 6.3 * r(),
        tilt: new T.Vector3(
          0.5 * d * (Math.cos(a) * c - Math.sin(a) * q) + 0.4 * (r() - 0.5),
          1,
          0.5 * d * (Math.cos(a) * q + Math.sin(a) * c) + 0.4 * (r() - 0.5),
        ).normalize(),
        colour: [0x8a5048, 0x7a4640, 0x9c6a5e, 0x6e4038][Math.floor(4 * r())],
      }
      if (r() < 0.55) green.push({ ...seed, size: 0.5 + 0.25 * r(), height: 0.5 + 0.3 * r() })
      else low.push(seed)
    }
  }
  grow('begonia', low)
  grow('ivyGreen', green)

  // Ivy on the trunk: heavy bunches with bark between, thick and standing off below, some single
  // shoots above.
  const [tx, tz] = alpes.trees[1]
  const ivy: Seedling[] = []
  for (let i = 0; i < 330; i++) {
    const h = r() ** 1.25,
      a = 6.283 * r()
    const y = 2.0 * h
    const bunch =
      Math.sin(2 * a + 1.3 * Math.sin(2.2 * y)) +
      0.7 * Math.sin(4.7 * y + a) +
      0.4 * Math.sin(3 * a - 3.4 * y)
    if (bunch < -0.7 + 1.5 * h + 0.5 * (r() - 0.5)) continue
    const off = 0.25 + (0.05 + 0.07 * (1 - h)) * r() * (1 + 0.5 * bunch)
    ivy.push({
      x: tx + off * Math.sin(a),
      y: terrace + y - 0.05,
      z: tz + off * Math.cos(a),
      size: (0.27 + 0.22 * r()) * (1 - 0.3 * h),
      height: (0.24 + 0.24 * r()) * (1 - 0.3 * h),
      turn: a + 1.3 * (r() - 0.5),
      tilt: new T.Vector3(
        0.35 * r() * Math.sin(a) + 0.6 * (r() - 0.5),
        1,
        0.35 * r() * Math.cos(a) + 0.6 * (r() - 0.5),
      ).normalize(),
      shade: 0.25 * r(),
    })
  }
  grow('ivy', ivy)
}
