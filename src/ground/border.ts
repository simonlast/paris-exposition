import * as T from 'three'
import kerbs from './kerbs.json' with { type: 'json' }
import concorde from './concordeKerbs.json' with { type: 'json' }
import streets from './streetKerbs.json' with { type: 'json' }
import { tramTrack } from '../places/city/concordePlan.ts'
import { albertKerbs } from '../places/albert/kerbs.ts'
import { kerbWidth, refuges, roadway, verge, vergeHeight } from './layout.ts'
import { leaveOutSlivers, settle } from '../renderer/settle.ts'

// Kerb and verge in one section, metres out from the road edge. The road runs
// up to the stone, as in A46138S, A47096S and A47967S.
// The stone is square, its edge rubbed to about a centimetre (A45551). A pair of points at a hard edge splits its normal.
type Section = [out: number, y: number, tilt: number, mark?: number][]
const section: Section = [
  [0.004, 0.005, -1.4],
  [0.008, 0.1, -1.4],
  [0.013, 0.11, -0.8],
  [0.024, 0.115, -0.1],
  [kerbWidth, 0.116, 0],
  ...[0.31, 0.6, 0.9, 1.25, verge].map((d): Section[number] => {
    const rise = (vergeHeight(d + 0.01) - vergeHeight(d - 0.01)) / 0.02
    return [d, vergeHeight(d) + (d < verge ? 0.002 : 0), Math.atan(-rise)]
  }),
]

// The house side of the rue Fabert turns into its side streets, which the chart
// of the fair knows nothing about. streetKerbs.json has it, with the rue de
// Constantine, traced by tools/parisCity.py from the photograph from the air.
function beforeFabert(line: number[]) {
  const kept: number[] = []
  for (let i = 0; i < line.length; i += 3)
    if (line[i] > -130 || line[i + 1] < 158.9) kept.push(...line.slice(i, i + 3))
  return kept
}

// The runs of a kerb that are left without the stones at which `shut` holds.
type Kerb = { closed: boolean; line: number[] }
function parted<K extends Kerb>(kerb: K, shut: (x: number, z: number) => boolean): K[] {
  const { line } = kerb
  const runs: number[][] = [[]]
  for (let i = 0; i < line.length; i += 3)
    if (!shut(line[i], line[i + 1])) runs.at(-1)!.push(...line.slice(i, i + 3))
    else if (runs.at(-1)!.length) runs.push([])
  return runs.filter((run) => run.length > 3).map((run) => ({ ...kerb, line: run }))
}
// The chart shuts the street north of the Petit Palais at its edge. The road goes
// on there, and streetKerbs.json has its kerbs.
const openStreet = <K extends Kerb>(kerb: K) => parted(kerb, (x, z) => x > 47.45 && z < -330)
// Today's survey has a footway where the tram came up its ramp before the Porte de la
// Concorde. The kerb ends at the wall above the ramp, and opens for the rails (D-117_0002).
const openRamp = <K extends Kerb>(kerb: K) =>
  parted(kerb, (x, z) => {
    if (x > 345 && x < 375.5 && z > -81.3 - 0.1 * x) return true
    return tramTrack.slice(1, 4).some(([u, v], i) => {
      const [a, b] = tramTrack[i]
      const along = Math.max(
        0,
        Math.min(1, ((x - a) * (u - a) + (z - b) * (v - b)) / ((u - a) ** 2 + (v - b) ** 2)),
      )
      return Math.hypot(x - a - along * (u - a), z - b - along * (v - b)) < 3.2
    })
  })

// On the house side the footway lies level with the kerb and runs in under the
// fronts. Ten metres on `out` tell the material that these are slabs.
const paved: Section = [
  ...section.slice(0, 5),
  [kerbWidth, 0.116, 0, 10],
  [3, 0.117, 0, 10],
  [6.6, 0.119, 0, 10],
]

// The refuges are paved level with their kerb from side to side, pale like the
// footway beside them (A-144_0024).
function refuge([x0, z0, x1, z1, r]: (typeof refuges)[number]) {
  const long = Math.hypot(x1 - x0, z1 - z0),
    turn = Math.atan2(z1 - z0, x1 - x0),
    half = Math.PI * r,
    steps = Math.ceil(half / 0.2)
  const line: number[] = []
  for (const end of [0, 1])
    for (let i = long ? 0 : end; i <= steps; i++) {
      const a = turn + Math.PI * (i / steps - 0.5 + end)
      line.push(
        (end ? x0 : x1) + r * Math.cos(a),
        (end ? z0 : z1) + r * Math.sin(a),
        end * (half + long) + (half * i) / steps,
      )
    }
  line.push(line[0], line[1], 2 * (half + long))
  const top: Section = [...section.slice(0, 5), [kerbWidth, 0.116, 0, 10], [r - 0.005, 0.119, 0, 10]]
  return { closed: true, line, side: 1, across: top }
}

const aroundRefuge = ({ closed, line }: (typeof kerbs)[number]) =>
  closed &&
  refuges.some(
    ([x, z, x1, z1, r]) =>
      Math.min(Math.hypot(line[0] - x, line[1] - z), Math.hypot(line[0] - x1, line[1] - z1)) < r + 0.5,
  )

// Both kerbs of the Quai d'Orsay on the town side end with the chart. They run on beside the
// setts (`quaySetts` in layout.ts) to the Pont de la Concorde. Metres from the middle of the road.
const townQuay = [
  { side: -1, from: [120.6, -8.69], edge: -7.09 },
  { side: 1, from: [127.5, 6.19], edge: 7.09 },
].map(({ side, from: [start, offset], edge }) => {
  const line: number[] = []
  for (const x of [start, 132, 136, 140, 345]) {
    const t = Math.min(1, (x - start) / (140 - start)),
      eased = t * t * (3 - 2 * t)
    line.push(x, 90.75 - 0.1 * x + offset + (edge - offset) * eased, x - start)
  }
  return { closed: false, line, side }
})

// Sweep the section along every kerb. It rests on the level bank, which
// keeps the walking surface and the archive cameras where they were.
// The kerbs of the Place de la Concorde come from tools/parisCity.py, drawn
// with the road on the right.
export function borderGeometry() {
  return sweepKerbs([
    ...kerbs
      .filter((k) => !aroundRefuge(k))
      .flatMap(openStreet)
      .map((k) => ({ ...k, line: beforeFabert(k.line), side: 0 })),
    ...refuges.map(refuge),
    ...streets.map((k) => ({
      ...k,
      side: 1,
      across: k.line.some((x, i) => i % 3 === 0 && Math.abs(x) < 128) ? section : paved,
    })),
    ...townQuay,
    ...concorde.flatMap(openRamp).map((k) => ({ ...k, side: 1 })),
    ...albertKerbs().map((k) => ({ ...k, side: 1 })),
  ])
}

// A straight kerb of a hundred metres would be one sliver from the visitor's feet
// to the horizon, whose far end came through trunks and walls as white dashes.
// In short runs `leaveOutSlivers` can leave out what is too thin to see.
const longest = 6
function inShortRuns(line: number[]) {
  const runs = line.slice(0, 3)
  for (let i = 3; i < line.length; i += 3) {
    const from = line.slice(i - 3, i),
      to = line.slice(i, i + 3)
    const n = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / longest))
    for (let k = 1; k < n; k++) runs.push(...from.map((a, j) => a + ((to[j] - a) * k) / n))
    runs.push(...to)
  }
  return runs
}

function sweepKerbs(whole: { closed: boolean; line: number[]; side: number; across?: Section }[]) {
  const kerbs = whole.map((k) => ({ ...k, line: inShortRuns(k.line) }))
  const count = kerbs.reduce((n, k) => n + (k.line.length / 3) * (k.across ?? section).length, 0)
  const position = new Float32Array(count * 3)
  // Stones along in 16ths, millimetres out and the direction of the run.
  const strip = new Int16Array(count * 4)
  const normal = new Int8Array(count * 4)
  const index: number[] = []
  let v = 0
  for (const { line, closed, side: known, across = section } of kerbs) {
    const n = line.length / 3
    const at = (i: number) => {
      const k = closed ? (i + n - 1) % (n - 1) : Math.max(0, Math.min(n - 1, i))
      return [line[3 * k], line[3 * k + 1]]
    }
    // The road lies on one side of the whole run.
    const [ax, az] = at(1),
      [bx, bz] = at(2)
    const step = 0.4 / Math.hypot(bx - ax, bz - az)
    const side =
      known || (roadway((ax + bx) / 2 - (bz - az) * step, (az + bz) / 2 + (bx - ax) * step) > 0 ? 1 : -1)
    for (let i = 0; i < n; i++) {
      const [x, z] = at(i),
        [px, pz] = at(i - 1),
        [qx, qz] = at(i + 1)
      // Average the two directions, whatever their lengths.
      const before = Math.hypot(x - px, z - pz) || 1,
        after = Math.hypot(qx - x, qz - z) || 1
      const sx = (x - px) / before + (qx - x) / after,
        sz = (z - pz) / before + (qz - z) / after
      const length = Math.hypot(sx, sz)
      const tx = sx / length,
        tz = sz / length
      const ox = -tz * side,
        oz = tx * side
      for (const [k, [out, y, tilt, mark = 0]] of across.entries()) {
        position.set([x + ox * out, y, z + oz * out], v * 3)
        strip.set([line[3 * i + 2] * 16, Math.round((out + mark) * 1000), tx * 16384, tz * 16384], v * 4)
        const lean = Math.sin(tilt) * 127
        normal.set([ox * lean, Math.cos(tilt) * 127, oz * lean, 0], v * 4)
        if (i > 0 && k > 0) {
          const a = v - across.length - 1,
            b = v - across.length,
            c = v - 1
          if (side > 0) index.push(a, b, c, b, v, c)
          else index.push(a, c, b, b, c, v)
        }
        v++
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('strip', new T.BufferAttribute(strip, 4))
  g.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
  g.setIndex(index)
  return g
}

export function border(scene: T.Scene, material: T.MeshStandardMaterial) {
  // The feather edges lie almost on the bank. Settle them in depth.
  settle(material, 0.001)
  leaveOutSlivers(material, 300, 60)
  const mesh = new T.Mesh(borderGeometry(), material)
  mesh.name = 'Road borders'
  mesh.receiveShadow = true
  scene.add(mesh)
}
