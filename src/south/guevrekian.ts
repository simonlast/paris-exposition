// The garden of water and light by Gabriel Guévrékian, in the triangle between the curved walk
// and the road to the western gate. Four three-cornered pools step down round a ball of
// leaded glass by Barillet, beds fold like paper round them, and a wall of small triangles
// fades from white to red behind. Places and heights are in guevrekianPlan.ts.
import * as T from 'three'
import { grow, type Seedling, type Species } from '../bedding.ts'
import { grassGround, looseHedge, sheet as ground, turfed } from '../gardens.ts'
import { finish, group, groundForm, relief } from '../kit.ts'
import { dice, fuse, painted, slab, sown } from '../southKit.ts'
import {
  ball, bare, beds, block, corner, fence, half, lamp, leg, levels, openings, plane, stand, wall, well, type Bed, type UV,
} from './guevrekianPlan.ts'
import { mix, noise } from './plumet.ts'

const white = 0xf0ece2
const cement = 0xdad5c9
const red = 0xb56a4e
const blue = 0x6484c2
const pink = 0xc98370
const lead = 0x34343a
const whole = (key: string, make: () => T.BufferGeometry) =>
  relief('guevrekian-' + key, make, 0, 0, 0, 1, 1, 1, 0xffffff)
// The kit throws mud on the foot of every wall in the street, which would lie as a band
// across walls that go down into the water. A name that begins 'indoors' keeps its paint.
const weatherless = (key: string, make: () => T.BufferGeometry) =>
  whole(key, () => {
    const g = make()
    g.name = 'indoors ' + key
    return g
  })
const turned = (line: UV[]): UV[] => line.map(([u, v]): UV => [v, u]).reverse()

// Upright walls on an outline, with a top. `tones` gives a color for the side after each corner.
function prism(line: UV[], low: number, high: number, top: number, tones: number | number[]) {
  const parts: T.BufferGeometry[] = [flat(line, high, top)]
  // Sides face outwards when the outline runs clockwise seen from above, x east and z south.
  const way = Math.sign(line.reduce((s, [u, v], i) => {
    const [a, b] = line[(i + 1) % line.length]
    return s + u * b - a * v
  }, 0))
  line.forEach(([u, v], i) => {
    const [a, b] = line[(i + 1) % line.length]
    const n = Math.max(1, Math.round(Math.hypot(a - u, b - v) / 0.12)),
      rows = Math.max(1, Math.round((high - low) / 0.12))
    const tone = typeof tones === 'number' ? tones : tones[i]
    const xyz: number[] = [],
      index: number[] = []
    for (let k = 0; k <= n; k++)
      for (let q = 0; q <= rows; q++) {
        xyz.push(u + ((a - u) * k) / n, low + ((high - low) * q) / rows, v + ((b - v) * k) / n)
        if (k === n || q === rows) continue
        const j = k * (rows + 1) + q,
          o = j + rows + 1
        index.push(...(way > 0 ? [j, j + 1, o, j + 1, o + 1, o] : [j, o, j + 1, j + 1, o, o + 1]))
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    g.setIndex(index)
    g.computeVertexNormals()
    // The trowel left the cement cloudy, and the summer washed the paint a little.
    parts.push(
      painted(g, (x, y, z) =>
        mix(mix(tone, 0x8f877a, 0.2 * noise(x * 5.3 + 2, y * 9 + z * 5.3)), 0xf2ecdf, 0.14 * noise(x * 1.3, y * 3 + z * 1.3)),
      ),
    )
  })
  return fuse(...parts)
}
function flat(line: UV[], y: number, tone: number) {
  const g = new T.ShapeGeometry(new T.Shape(line.map(([u, v]) => new T.Vector2(u, -v)))).rotateX(-Math.PI / 2).translate(0, y, 0)
  g.deleteAttribute('uv')
  return painted(g, (x, _y, z) => mix(tone, 0x9b9484, 0.22 * noise(x * 4.3, z * 4.3)))
}

const inner = leg - wall * Math.SQRT2
// What the lower basin on the east has. The one on the south mirrors it.
const lower = {
  wall: [[half, wall], [half + wall, wall], [half + wall, inner - half - wall], [half, inner - half]] as UV[],
  water: [[half + wall, wall], [inner - wall, wall], [half + wall, inner - half - wall]] as UV[],
  foot: [[half + wall, wall], [inner - wall, wall], [inner - wall - 0.24, wall + 0.1], [half + wall + 0.1, wall + 0.1]] as UV[],
  side: [[half + wall, wall], [half + wall + 0.1, wall + 0.1], [half + wall + 0.1, inner - half - wall - 0.24], [half + wall, inner - half - wall]] as UV[],
}
const front = half + wall * 1.35
const middle: UV[] = [[front - wall, wall], [half, wall], [half, inner - half], [inner - half, half], [wall, half], [wall, front - wall]]
function pools() {
  const { rim, low, ledge, foot, floor } = levels
  const north: UV[] = [[0, 0], [leg, 0], [inner - wall, wall], [wall, wall]]
  finish('coat', () => {
    weatherless('rims', () => {
      const parts = [
        // The long sides, pale round the upper pool and red above the lower ones.
        prism([[0, 0], [half, 0], [half, wall], [wall, wall]], floor, rim, white, cement),
        prism([[half, 0], [leg, 0], [inner - wall, wall], [half, wall]], floor, rim, white, [cement, cement, red, red]),
        prism([[leg, 0], [0, leg], [wall, inner - wall], [inner - wall, wall]], floor, rim, white, cement),
      ]
      for (const g of parts.slice(0, 2)) parts.push(mirrored(g))
      return fuse(...parts)
    })
    weatherless('steps', () => {
      const upper: UV[] = [[front - wall, wall], [front, wall], [wall, front], [wall, front - wall]]
      const parts = [
        prism(upper, floor, rim, white, cement),
        // The ledge before it, pink like the inside of the middle pool.
        prism([[half, front + wall - half], [half, front + wall + 0.14 - half], [front + wall + 0.14 - half, half], [front + wall - half, half]], floor, ledge, pink, pink),
      ]
      const pair = [
        prism(lower.wall, floor, low, white, [cement, blue, cement, pink]),
        prism(lower.foot, floor, foot, white, cement),
        prism(lower.side, floor, foot, white, cement),
      ]
      return fuse(...parts, ...pair, ...pair.map(mirrored))
    })
    weatherless('stand', plinth)
    for (const mirror of [false, true]) weatherless('block' + (mirror ? '-south' : ''), () => (mirror ? mirrored(end()) : end()))
  })
  whole('water', () => {
    const at = (line: UV[], y: number) => {
      const g = flat(line, y, 0x131b1b)
      return painted(g, 0x131b1b)
    }
    const side = at(lower.water, levels.side)
    const g = fuse(
      at([[wall, wall], [front - wall, wall], [wall, front - wall]], levels.back),
      at(middle, levels.middle),
      side,
      mirrored(side),
    )
    g.name = 'glazed-water guevrekian'
    return g
  })
  whole('pipes', () => {
    const parts: T.BufferGeometry[] = []
    const pipe = (x: number, y: number, z: number, a: number) =>
      parts.push(painted(new T.CylinderGeometry(0.014, 0.014, 0.42, 8).rotateZ(Math.PI / 2).translate(0.17, 0, 0).rotateY(-a).translate(x, y, z), 0x6e3a2c))
    for (const s of [-1, 1])
      for (const k of [-1, 0, 1]) {
        const t = (front + wall) / 2 + s * (1.5 + 0.1 * k)
        pipe(t, 0.02, front + wall - t, Math.PI / 4)
        const w = 2.95 + 0.1 * k
        if (s > 0) pipe(half + wall, low - 0.09, w, 0)
        else pipe(w, low - 0.09, half + wall, Math.PI / 2)
      }
    const g = fuse(...parts)
    g.name = 'cast pipes'
    return g
  })
}
// The same part across the line u = v.
function mirrored(g: T.BufferGeometry) {
  const m = g.clone()
  const { position: p, normal: n } = m.attributes
  for (const a of [p, n])
    for (let i = 0; i < a.count; i++) {
      const [x, z] = [a.getX(i), a.getZ(i)]
      a.setX(i, z)
      a.setZ(i, x)
    }
  const index = m.index!
  for (let i = 0; i < index.count; i += 3) {
    const b = index.getX(i + 1)
    index.setX(i + 1, index.getX(i + 2))
    index.setX(i + 2, b)
  }
  return m
}
// The red block under the ball, set in the upper wall, with its painted words. Six pairs of
// lines can be counted, but no letter of them can be read, so they are short strokes.
function plinth() {
  const { wide, from, to, top } = stand
  const parts = [
    slab(0, levels.floor, (from + to) / 2, wide, top - 0.03 - levels.floor, to - from, (x, y, z) => mix(red, 0x8c4838, 0.5 * noise(x * 4, y * 4 + z))),
    slab(0, top - 0.03, (from + to) / 2, wide + 0.02, 0.03, to - from + 0.02, 0xa9a698),
  ]
  const rows = [
    [[-0.05, 0.24]], [[-0.24, -0.15], [-0.11, 0.13], [0.17, 0.28]], [[-0.25, -0.12], [-0.08, 0.1]], [[-0.24, -0.1], [-0.06, 0.1], [0.14, 0.27]],
    [[-0.2, -0.05], [0.13, 0.27]], [[-0.2, -0.05], [0, 0.24]], [[-0.18, -0.02], [0.02, 0.2]], [[-0.18, -0.02], [0.05, 0.19]], [[-0.25, -0.13], [0, 0.26]], [[-0.13, -0.06], [0, 0.18]],
  ]
  const roll = dice(73)
  rows.forEach((row, i) => {
    for (const [a, b] of row)
      for (let x = a; x < b - 0.008; x += 0.017) {
        const h = 0.018 + 0.006 * roll()
        parts.push(slab(x + 0.006, 0.03 - 0.032 * i, to + 0.0015, 0.005 + 0.007 * roll(), h, 0.001, 0xe3cdb6))
      }
  })
  return fuse(...parts).rotateY(Math.PI / 4)
}
// A block of red cement ends the pool at the road. Its top is a lamp's pale lid.
function end() {
  const { u, v, wide, deep, h } = block
  const g = fuse(
    slab(wide / 2, 0, -deep / 2, wide, h - 0.02, deep, (x, y, z) => mix(0x8a4433, 0x5e3328, 0.6 * noise(x * 3, y * 3 + z * 2))),
    slab(wide / 2, h - 0.02, -deep / 2, wide + 0.01, 0.02, deep + 0.01, (x, _y, z) => mix(0xcfc8b8, 0x9d9585, 0.4 * noise(x * 6, z * 6))),
  )
  return g.rotateY(Math.PI / 4).translate(u, 0, v)
}

// Barillet's ball: a cube blown round, four panes to a side of each face, all flat and held in
// lead. Violet, clear and grey glass, some with a dark round, some cut across. The kinds of
// pane are those of the two photographs. Which stands where on the far side is inferred.
const glasses = [0x8f8294, 0x74627a, 0xcfcfc6, 0xa9a9a4, 0xe4e1d6, 0x6d8480, 0x9c93a3]
function sphere() {
  const roll = dice(1925)
  const n = 4
  const panes: T.BufferGeometry[] = [],
    leads: T.BufferGeometry[] = []
  const known = new Set<string>()
  const lay = new T.Matrix4().makeRotationFromEuler(new T.Euler(0.5, 0.35, 0.72))
  const node = (face: number, i: number, j: number) => {
    const [a, b] = [Math.tan(((i / n) * 2 - 1) * (Math.PI / 4)), Math.tan(((j / n) * 2 - 1) * (Math.PI / 4))]
    const s = face % 2 ? -1 : 1
    const p = [[s, a, b * s], [b * s, s, a], [a, b * s, s]][face >> 1]
    return new T.Vector3(...p).normalize().multiplyScalar(ball.r).applyMatrix4(lay)
  }
  const strip = (a: T.Vector3, b: T.Vector3) => {
    const key = [a, b].map((p) => p.toArray().map((x) => Math.round(x * 500)).join()).sort().join(' ')
    if (known.has(key)) return
    known.add(key)
    const mid = a.clone().add(b).multiplyScalar(0.5)
    const out = mid.clone().normalize(),
      along = b.clone().sub(a),
      length = along.length()
    along.normalize()
    leads.push(
      painted(
        new T.BoxGeometry(length + 0.008, 0.016, 0.014).applyMatrix4(new T.Matrix4().makeBasis(along, out, along.clone().cross(out)).setPosition(mid)),
        lead,
      ),
    )
  }
  for (let face = 0; face < 6; face++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const q = [node(face, i, j), node(face, i + 1, j), node(face, i + 1, j + 1), node(face, i, j + 1)]
        for (let k = 0; k < 4; k++) strip(q[k], q[(k + 1) % 4])
        const mid = q.reduce((s, p) => s.add(p), new T.Vector3()).multiplyScalar(0.25)
        const at = (s: number, t: number) =>
          q[0].clone().multiplyScalar((1 - s) * (1 - t)).addScaledVector(q[1], s * (1 - t)).addScaledVector(q[2], s * t).addScaledVector(q[3], (1 - s) * t)
        const face3 = (points: T.Vector3[], tone: number, lift = 0) => {
          const o = mid.clone().normalize()
          const xyz: number[] = [],
            index: number[] = []
          for (const p of points) xyz.push(...p.clone().addScaledVector(o, lift).toArray())
          const c = points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0])).dot(o) > 0
          for (let k = 1; k < points.length - 1; k++) index.push(0, ...(c ? [k, k + 1] : [k + 1, k]))
          const g = new T.BufferGeometry()
          g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
          g.setIndex(index)
          g.computeVertexNormals()
          panes.push(painted(g, tone))
        }
        const pick = () => glasses[Math.floor(roll() * glasses.length)]
        const kind = roll()
        // Green glass near the foot.
        const base = mid.y < -0.45 && roll() < 0.6 ? 0x5f8278 : pick()
        if (kind < 0.36) face3(q, kind < 0.2 ? 0x75647b : base)
        else if (kind < 0.62) {
          const k = Math.floor(roll() * 2)
          face3([q[k], q[k + 1], q[k + 2]], base)
          face3([q[k + 2], q[(k + 3) % 4], q[k]], pick())
        } else {
          face3(q, kind < 0.8 ? 0xd8d6cc : base)
          const round = (r: number) => Array.from({ length: 18 }, (_, k) => at(0.5 + r * Math.cos((k * Math.PI) / 9), 0.5 + r * Math.sin((k * Math.PI) / 9)))
          face3(round(0.33), 0x5d6264, 0.0015)
          if (kind > 0.86) {
            face3(round(0.22), 0xcdcbc0, 0.003)
            face3(round(0.11), 0x6f7674, 0.0045)
          }
        }
      }
  return { panes, leads }
}
function glassBall() {
  const at = (g: T.BufferGeometry) => g.translate(ball.at, ball.y, ball.at)
  let made: ReturnType<typeof sphere>
  const once = () => (made ??= sphere())
  whole('ball', () => {
    const g = at(fuse(...once().panes))
    g.name = 'glazed ball'
    return g
  })
  whole('leads', () => {
    const { top } = stand
    const foot = painted(new T.CylinderGeometry(0.05, 0.09, ball.y - ball.r - top + 0.04, 16).translate(0, (top - ball.y - ball.r + 0.04) / 2, 0), lead)
    const g = at(fuse(...once().leads, foot))
    g.name = 'cast leads'
    return g
  })
}

// The lamp among the flowers that lit the ball: a slim folded shaft of violet and white
// glass with its small light on top.
function beacon() {
  const y = lamp.y
  group(lamp.at, y, lamp.at, 0, () => {
    whole('lamp', () => {
      const steps: [y: number, r: number][] = [[0, 0.135], [0.3, 0.125], [0.56, 0.145], [0.76, 0.095], [0.94, 0.08]]
      const tones = [0x6b6177, 0x7a7089, 0xe6e2da, 0x5b566c]
      const parts: T.BufferGeometry[] = []
      const n = 6
      const at = ([h, r]: [number, number], k: number, odd: boolean) => {
        const a = ((k + (odd ? 0.5 : 0)) / n) * 2 * Math.PI
        return [r * Math.cos(a), h, r * Math.sin(a)]
      }
      steps.slice(1).forEach((b, i) => {
        const a = steps[i]
        for (let k = 0; k < n; k++) {
          const odd = i % 2 === 1
          const [p, q, r, s] = [at(a, k, odd), at(a, k + 1, odd), at(b, odd ? k + 1 : k, !odd), at(b, odd ? k + 2 : k + 1, !odd)]
          for (const [t, tone] of [[[p, r, q], tones[(k + i) % 4]], [[q, r, s], tones[(k * 2 + i + 1) % 4 === 2 && k % 3 ? 1 : (k * 2 + i + 1) % 4]]] as const) {
            const g = new T.BufferGeometry()
            g.setAttribute('position', new T.Float32BufferAttribute(t.flat(), 3))
            g.setIndex([0, 1, 2])
            g.computeVertexNormals()
            parts.push(painted(g, tone))
          }
        }
      })
      const g = fuse(...parts)
      g.name = 'glazed lamp'
      return g
    })
    whole('light', () => {
      const g = fuse(
        painted(new T.CylinderGeometry(0.065, 0.05, 0.17, 14).rotateX(Math.PI / 2 - 0.12).rotateY(Math.PI / 4).translate(0.02, 0.985, 0.02), 0x3b3d3f),
        // Dark hoops hold the glass.
        ...[[0.94, 0.085], [0.6, 0.142], [0.3, 0.13]].map(([y, r]) => painted(new T.CylinderGeometry(r, r, 0.012, 6).translate(0, y, 0), lead)),
      )
      g.name = 'cast light'
      return g
    })
  })
}

// Ten rows of small wooden triangles, each row on its own lath, from white above to red below.
const fade = [0xf1eadb, 0xefe6d6, 0xebe0cf, 0xe5d6c3, 0xddc6b4, 0xb98873, 0xa2634f, 0x934f3d, 0x884737, 0x7e4032]
function teeth(side: 'north' | 'west') {
  const { rows, top, pitch, tooth, u: start, end } = fence
  const roll = dice(side === 'north' ? 31 : 47)
  const long = end - start
  const n = Math.floor(long / tooth)
  const clear = (s: number, y: number) => [...openings[side], ...(side === 'north' ? [bare] : [])].every((o) => s < o.from || s > o.to || y > o.high - 0.03 || y < o.low - 0.1)
  // Seen along the wall each tooth has a broad top: it is a wedge, 7 cm deep.
  const shape = new T.Shape([new T.Vector2(-0.092, 0), new T.Vector2(0.092, 0), new T.Vector2(0, 0.172)])
  const one = new T.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false }).translate(0, 0, -0.035)
  one.deleteAttribute('uv')
  const frames: T.Matrix4[] = [],
    tones: number[] = []
  const laths: T.BufferGeometry[] = []
  for (let r = 0; r < rows; r++) {
    const y = top - r * pitch
    let from: number | undefined
    for (let i = 0; i <= n; i++) {
      const s = start + (i + 0.5) * tooth
      const on = i < n && clear(s, y)
      if (on) {
        from ??= s - tooth / 2
        // Here and there one has slipped.
        const slack = roll() < 0.04 ? 0.25 : 0.03
        frames.push(new T.Matrix4().makeRotationZ(slack * (roll() - 0.5)).setPosition(s, y + 0.016, 0.03))
        tones.push(mix(fade[r], fade[Math.min(rows - 1, Math.max(0, r + (roll() < 0.5 ? -1 : 1)))], 0.55 * roll()))
      } else if (from !== undefined) {
        const to = s - tooth / 2
        laths.push(slab((from + to) / 2, y - 0.012, 0.015, to - from, 0.028, 0.05, mix(fade[r], 0xb7aa99, 0.25)))
        from = undefined
      }
    }
  }
  // Under the opening on the north two rows were gone in both photographs, and pale
  // upright slats showed.
  if (side === 'north')
    for (let s = bare.from + tooth / 2; s < bare.to; s += tooth)
      laths.push(slab(s, 0.2, 0.02, 0.13, bare.high - 0.2, 0.025, mix(0xd6cfc4, 0x8d857a, 0.5 * roll())))
  for (let s = start; s < end; s += 2) laths.push(slab(s + 0.05, 0, -0.045, 0.07, top + 0.04, 0.07, 0xcabfb1))
  return fuse(sown(one, frames, (_x, _y, _z, i) => tones[i]), ...laths)
}
function wallOfTeeth() {
  finish('paint', () => {
    group(0, 0, fence.v, 0, () => whole('teeth-north', () => teeth('north')))
    // Seen from the garden its length runs the other way.
    group(fence.u, 0, 0, 0, () =>
      whole('teeth-west', () => mirrored(teeth('west'))),
    )
  })
  // The hedge behind, which plan II draws. It fills the openings.
  const { u, v, end } = fence
  looseHedge(u - 1.05, v - 1.45, end, 0.75, 1.75)
  group(0, 0, v - 1.05, 90, () => looseHedge(0, -end, 1.3 - u, 0.75, 1.75))
  for (const { from, to, high } of openings.west) looseHedge(u - 0.5, from + 0.05, to - 0.05, 0.3, high)
  group(0, 0, v - 0.5, 90, () => {
    for (const { from, to, high } of openings.north) looseHedge(0, 0.05 - to, -0.05 - from, 0.3, high)
  })
}

const soil = 0x4d4031
const flowers: Record<Exclude<Bed, 'grass'>, { species: Species; step: number; size: number; tones: number[] }> = {
  yellow: { species: 'ageratum', step: 0.12, size: 1, tones: [0xf6ecb8, 0xf0e4a6, 0xf8f0cc] },
  blue: { species: 'ageratum', step: 0.125, size: 1.1, tones: [0xb0b5d8, 0xbabfdd, 0xa4aad0] },
  white: { species: 'aster', step: 0.17, size: 0.5, tones: [0xfaf5e6, 0xf6f0da, 0xfcfaf1] },
  red: { species: 'begonia', step: 0.22, size: 0.9, tones: [0xc89a5e, 0xc07a48, 0xb8ad68, 0xaeae68] },
}
function planted() {
  const lots = new Map<Species, Seedling[]>()
  for (const mirror of [false, true])
    beds.forEach(({ kind, line }, i) => {
      const y = plane(line)
      const own: UV[] = mirror ? turned(line.map(([u, v]): UV => [u, v])) : line.map(([u, v]): UV => [u, v])
      const height = mirror ? (u: number, v: number) => y(v, u) : y
      const key = `guevrekian-bed-${i}${mirror ? '-south' : ''}`
      if (kind === 'grass') {
        // Whole blades only: none hang through the walls of the pools.
        grassGround(key, own, height)
        turfed(own, height, { tile: 0.36, trim: true })
        return
      }
      whole(key, () => painted(ground(own, (u, v) => height(u, v) - 0.015, 0.4), soil))
      const { species, step, size, tones } = flowers[kind]
      const roll = dice(100 * i + (mirror ? 7 : 3))
      const [us, vs] = [own.map((p) => p[0]), own.map((p) => p[1])]
      const inside = (u: number, v: number) => {
        const s = own.map(([a, b], k) => {
          const [c, d] = own[(k + 1) % 3]
          return ((c - a) * (v - b) - (d - b) * (u - a)) / Math.hypot(c - a, d - b)
        })
        return Math.min(...s.map(Math.abs)) > 0.05 && (s.every((x) => x > 0) || s.every((x) => x < 0))
      }
      const lot = lots.get(species) ?? []
      lots.set(species, lot)
      for (let u = Math.min(...us); u < Math.max(...us); u += step)
        for (let v = Math.min(...vs); v < Math.max(...vs); v += step) {
          const [a, b] = [u + (roll() - 0.2) * step, v + (roll() - 0.2) * step]
          if (!inside(a, b)) continue
          const s = size * (0.82 + 0.36 * roll())
          lot.push({
            x: a,
            y: height(a, b) - 0.02,
            z: b,
            size: s,
            height: s * (kind === 'white' ? 0.62 : 0.85) * (1 + 0.35 * roll()),
            turn: 6.3 * roll(),
            tilt: new T.Vector3(0.3 * (roll() - 0.5), 1, 0.3 * (roll() - 0.5)).normalize(),
            colour: tones[Math.floor(tones.length * roll())],
          })
        }
    })
  for (const [species, lot] of lots) grow(species, lot)
}

// The slab of the street leaves a square open. This closes it again outside the pool.
function street() {
  const a = 2 * well.half
  groundForm('guevrekian', () => {
    const g = prism([[a + 0.12, leg - a - 0.12], [a + 0.12, a + 0.12], [leg - a - 0.12, a + 0.12]], levels.floor, 0, 0xffffff, 0xffffff)
    g.deleteAttribute('color')
    return g
  }, 0xcdc8c1)
}

export function guevrekian() {
  group(corner.x, 0, corner.z, 0, () => {
    street()
    pools()
    glassBall()
    beacon()
    wallOfTeeth()
    planted()
  })
}
