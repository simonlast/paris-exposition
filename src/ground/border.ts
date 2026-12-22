import * as T from 'three'
import kerbs from './kerbs.json' with { type: 'json' }
import concorde from './concordeKerbs.json' with { type: 'json' }
import streets from './streetKerbs.json' with { type: 'json' }
import { albertKerbs } from '../albert/kerbs.ts'
import { kerbWidth, roadway, verge, vergeHeight } from './layout.ts'
import { leaveOutSlivers, settle } from '../renderer/settle.ts'

// Kerb and verge in one section, metres out from the road edge. The road runs
// up to the stone, as in A46138S, A47096S and A47967S.
// The stone is square, its edge rubbed to about a centimetre (A45551). A pair of points at a hard edge splits its normal.
const section: [out: number, y: number, tilt: number][] = [
  [0.004, 0.005, -1.4],
  [0.008, 0.1, -1.4],
  [0.013, 0.11, -0.8],
  [0.024, 0.115, -0.1],
  [kerbWidth, 0.116, 0],
  ...[0.31, 0.6, 0.9, 1.25, verge].map((d): [number, number, number] => {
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

// On the house side the footway lies level with the kerb and runs in under the
// fronts. Ten metres on `out` tell the material that these are slabs.
const paved: [out: number, y: number, tilt: number, mark?: number][] = [
  ...section.slice(0, 5),
  [kerbWidth, 0.116, 0, 10],
  [3, 0.117, 0, 10],
  [6.6, 0.119, 0, 10],
]

// A long straight kerb seen edge-on is thinner than a pixel, and a card then
// gives it the depth of its near end: a white hairline at eye level across the
// walls in front. Short pieces cannot come forward that far.
const longest = 6
function inPieces(line: number[]) {
  const out = line.slice(0, 3)
  for (let i = 3; i < line.length; i += 3) {
    const a = line.slice(i - 3, i),
      n = Math.ceil(Math.hypot(line[i] - a[0], line[i + 1] - a[1]) / longest)
    for (let k = 1; k < n; k++) out.push(...a.map((from, j) => from + ((line[i + j] - from) * k) / n))
    out.push(...line.slice(i, i + 3))
  }
  return out
}

// Sweep the section along every kerb. It rests on the level bank, which
// keeps the walking surface and the archive cameras where they were.
// The kerbs of the Place de la Concorde come from tools/parisCity.py, drawn
// with the road on the right.
export function borderGeometry() {
  return sweepKerbs([
    ...kerbs.map((k) => ({ ...k, line: beforeFabert(k.line), side: 0 })),
    ...streets.map((k) => ({ ...k, side: 1, paved: !k.line.some((x, i) => i % 3 === 0 && Math.abs(x) < 128) })),
    ...concorde.map((k) => ({ ...k, side: 1 })),
    ...albertKerbs().map((k) => ({ ...k, side: 1 })),
  ].map((k) => ({ ...k, line: inPieces(k.line) })))
}

// A straight kerb of a hundred metres would be one sliver from the visitor's feet
// to the horizon, whose far end came through trunks and walls as white dashes.
// In short runs `leaveOutSlivers` can leave out what is too thin to see.
const longest = 12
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

function sweepKerbs(whole: { closed: boolean; line: number[]; side: number; paved?: boolean }[]) {
  const kerbs = whole.map((k) => ({ ...k, line: inShortRuns(k.line) }))
  const count = kerbs.reduce((n, k) => n + (k.line.length / 3) * (k.paved ? paved : section).length, 0)
  const position = new Float32Array(count * 3)
  // Stones along in 16ths, millimetres out and the direction of the run.
  const strip = new Int16Array(count * 4)
  const normal = new Int8Array(count * 4)
  const index: number[] = []
  let v = 0
  for (const { line, closed, side: known, paved: slabs } of kerbs) {
    const across: typeof paved = slabs ? paved : section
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
