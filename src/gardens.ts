import * as T from 'three'
import { beam, box, closeCity, group, oval, placement, reflectedCity, relief } from './kit.ts'
import { lampShadow } from './bridgeLights.ts'
import { atlasUV, type PlantTextures, type Sprig } from './plantAtlas.ts'
import { leafMaterial } from './treeMaterial.ts'

// Beds, hedges, climbers and lawns. Constructors call these while they lay out
// a garden, then plantGardens draws everything. World metres. Inside group()
// they follow the group, like the parts in kit.ts.
//
// Nothing here is neat. The plates show plants a summer past their planting:
//   A47096S  pelargoniums domed as high as their tubs and spilling to the turf
//   A45549S  shaggy box edging, mixed bedding, a tall uneven hedge behind
//   A45587S  roof borders breaking over the cornice, ragged on the sky
//   A45514, A47055S, A47102S  creeper on pillars, thin above and thick below
// Species follow the photographs where they can be read. Positions of single
// plants are invented.
type Sprout = {
  x: number
  y: number
  z: number
  w: number
  h: number
  turn: number
  tilt?: T.Vector3
  colour?: number
}
type Kind = 'geranium' | 'leafy' | 'daisy' | 'box' | 'yew' | 'shrub' | 'ivy' | 'grass'
const beds: { kind: Kind; sprouts: Sprout[] }[] = []

export const planted = (): readonly { kind: Kind; sprouts: readonly Sprout[] }[] => beds

function plant(kind: Kind, sprouts: Sprout[]) {
  if (!sprouts.length) return
  const place = placement(),
    e = place.elements
  const bearing = Math.atan2(e[8], e[10])
  const p = new T.Vector3()
  for (const s of sprouts) {
    p.set(s.x, s.y, s.z).applyMatrix4(place)
    s.x = p.x
    s.y = p.y
    s.z = p.z
    s.turn += bearing
    s.tilt?.transformDirection(place)
  }
  beds.push({ kind, sprouts })
}

// Local seeds leave the shared layout sequence in kit.ts untouched.
function dice(x: number, z: number) {
  const p = new T.Vector3(x, 0, z).applyMatrix4(placement())
  let a =
    Math.imul(Math.round(p.x * 100) ^ 0x5bd1e995, 0x9e3779b1) ^
    Math.imul(Math.round(p.z * 100), 0x85ebca6b)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
// Slow swells from -1 to 1. Growth is uneven by the yard, not by the leaf.
const swell = (x: number, y: number, z: number) =>
  0.5 * Math.sin(2.3 * x + 1.1 * z + 0.7 * y) +
  0.3 * Math.sin(3.7 * z - 2.9 * x + 4.1 * y) +
  0.2 * Math.sin(7.3 * x + 6.1 * z + 5.3 * y)

// Turf cut into tiles, so that blades are drawn only around the visitor.
const turfs: T.Matrix4[] = []
export function lawn(x: number, z: number, w: number, d: number, y = 0.06) {
  // Mown short, the sward itself is in the ground. Mowers miss the edges,
  // where longer grass leans over the curb.
  turfs.push(placement().multiply(new T.Matrix4().makeScale(w, 1, d).setPosition(x, y, z)))
  for (const [nx, nz] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const length = nx ? d : w,
      bays = Math.max(1, Math.round(length / 4))
    for (let i = 0; i < bays; i++) {
      const r = dice(x + nx * w + i, z + nz * d)
      const sprouts: Sprout[] = []
      const n = Math.round((length / bays) * 17)
      for (let k = 0; k < n; k++) {
        const along = ((i + (k + r()) / n) / bays - 0.5) * (length - 0.06)
        const inset = 0.01 + 0.11 * r() * r()
        const rank = 0.5 + 0.5 * swell(1.7 * (x + along), y, 1.7 * (z + along))
        sprouts.push({
          x: x + (nx ? nx * (w / 2 - inset) : along),
          y: y - 0.004,
          z: z + (nz ? nz * (d / 2 - inset) : along),
          w: 1.1 + 0.55 * r(),
          h: 0.3 + 0.3 * r() + 0.28 * rank,
          turn: r() * 6.3,
          tilt: new T.Vector3(
            nx * r() * 1.1 + 0.4 * (r() - 0.5),
            1,
            nz * r() * 1.1 + 0.4 * (r() - 0.5),
          ).normalize(),
        })
      }
      plant('grass', sprouts)
    }
  }
}

// A lawn that follows its own ground. The shape is in the coordinates of the
// surrounding group(), and gardens that name the same key share it.
const swards = new Map<string, { shape: T.BufferGeometry; at: T.Matrix4[] }>()
export function sward(key: string, make: () => T.BufferGeometry) {
  let lot = swards.get(key)
  if (!lot) swards.set(key, (lot = { shape: make(), at: [] }))
  lot.at.push(placement())
}
// Longer grass that the mower leaves along a kerb, leaning over it to the
// left of the run from a to b.
export function fringe(
  a: [number, number],
  b: [number, number],
  height: (x: number, z: number) => number,
) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]),
    ux = (b[0] - a[0]) / length,
    uz = (b[1] - a[1]) / length
  const bays = Math.max(1, Math.round(length / 4))
  for (let i = 0; i < bays; i++) {
    const r = dice(a[0] + ux * i * 4, a[1] + uz * i * 4)
    const n = Math.round((length / bays) * 17)
    plant(
      'grass',
      Array.from({ length: n }, (_, k) => {
        const t = ((i + (k + r()) / n) / bays) * length,
          inset = 0.01 + 0.11 * r() * r()
        const x = a[0] + ux * t - uz * inset,
          z = a[1] + uz * t + ux * inset
        const over = 1.1 * r()
        return {
          x,
          y: height(x, z) - 0.004,
          z,
          w: 1.1 + 0.55 * r(),
          h: 0.45 + 0.3 * r() + 0.14 * swell(1.7 * x, 0, 1.7 * z),
          turn: r() * 6.3,
          tilt: new T.Vector3(
            uz * over + 0.4 * (r() - 0.5),
            1,
            -ux * over + 0.4 * (r() - 0.5),
          ).normalize(),
        }
      }),
    )
  }
}

// A dark woody core under a skin of small shoots. Clipped in spring and
// grown out since, so faces swell and the top breaks up.
export function hedge(x: number, z: number, w: number, d: number, h: number, y = 0, high = false) {
  // Roof hedges are only seen from below. Fewer, larger shoots cover them.
  const density = high ? 62 : 98,
    scale = high ? 1.35 : 1.12
  const r = dice(x, z)
  const inset = 0.07
  box(x, y, z, w - 2 * inset, h - 0.1, d - 2 * inset, 0x141a0c)
  const sprouts: Sprout[] = []
  const play = Math.min(0.1, 0.16 * h)
  const face = (
    area: number,
    place: (u: number, v: number) => [number, number, number],
    normal: T.Vector3,
  ) => {
    for (let i = 0; i < area * density; i++) {
      const [px, py, pz] = place(r() - 0.5, r())
      const stray = r() < 0.09
      const tilt = normal
        .clone()
        .multiplyScalar(0.55 + 0.5 * r())
        .add(new T.Vector3(r() - 0.5, (stray ? 0.9 : 0.35) + 0.5 * r(), r() - 0.5))
        .normalize()
      const s = scale * (0.72 + 0.45 * r()) * (stray ? 1.4 : 1)
      const out = play * swell(px, py, pz)
      // Seat the shoot so that its tips reach the clipped plane.
      sprouts.push({
        x: px + normal.x * out,
        y: py + normal.y * out,
        z: pz + normal.z * out,
        w: s,
        h: s,
        turn: r() * 6.3,
        tilt,
      })
    }
  }
  const cut = 0.12
  for (const s of [-1, 1]) {
    face(
      d * h,
      (u, v) => [x + s * (w / 2 - cut), y + v * (h - 0.06), z + u * (d - 0.1)],
      new T.Vector3(s, 0, 0),
    )
    face(
      w * h,
      (u, v) => [x + u * (w - 0.1), y + v * (h - 0.06), z + s * (d / 2 - cut)],
      new T.Vector3(0, 0, s),
    )
  }
  face(
    w * d,
    (u, v) => [x + u * (w - 0.1), y + h - cut, z + (v - 0.5) * (d - 0.1)],
    new T.Vector3(0, 1, 0),
  )
  plant('box', sprouts)
}

// Clipped cones of yew beside the doors and along the avenue.
export function cone(x: number, z: number, radius: number, h: number, y = 0) {
  const r = dice(x, z)
  const sprouts: Sprout[] = []
  const n = Math.round(radius * h * 260)
  for (let i = 0; i < n; i++) {
    const t = 1 - Math.sqrt(1 - (i + 0.5) / n)
    const a = i * 2.39996
    const lump = 1 + 0.16 * swell(x + 2 * Math.cos(a), 3 * t, z + 2 * Math.sin(a))
    const reach = radius * Math.pow(1 - t, 0.86) * (0.6 + 0.16 * r()) * lump
    const s = (0.42 + 0.3 * r()) * (1 - 0.25 * t)
    sprouts.push({
      x: x + Math.cos(a) * reach,
      y: y + t * (h - 0.16) + 0.02,
      z: z + Math.sin(a) * reach,
      w: s,
      h: s * 1.1,
      turn: r() * 6.3,
      tilt: new T.Vector3(
        Math.cos(a) * (0.8 - 0.4 * t),
        0.7 + t,
        Math.sin(a) * (0.8 - 0.4 * t),
      ).normalize(),
    })
  }
  plant('yew', sprouts)
}

// A young spruce or thuja left to grow: open whorls of unequal reach, some
// bare gaps and a thin leader. A47095 shows five beside La Maîtrise.
export function conifer(x: number, z: number, radius: number, h: number, y = 0) {
  const r = dice(x, z)
  const sprouts: Sprout[] = []
  box(x, y, z, 0.07, h * 0.8, 0.07, 0x4a3b2b)
  const whorls = Math.round(h * 5.5)
  for (let k = 0; k < whorls; k++) {
    const t = (k + 0.4 * r()) / whorls
    const reach = radius * Math.pow(1 - t, 0.72) * (0.55 + 0.6 * r())
    const n = Math.max(3, Math.round(5 + 9 * reach))
    const from = 6.3 * r()
    for (let i = 0; i < n; i++) {
      const a = from + (i * 2 * Math.PI) / n + 0.5 * (r() - 0.5)
      const out = reach * (0.75 + 0.4 * r())
      for (let j = out > 0.3 ? 0 : 1; j < 2; j++) {
        const q = j ? Math.max(0, out - 0.26) : 0.3 * out
        const s = (0.7 + 0.35 * r()) * (1 - 0.35 * t)
        sprouts.push({
          x: x + Math.cos(a) * q,
          y: y + 0.08 + t * (h - 0.5) + 0.12 * q,
          z: z + Math.sin(a) * q,
          w: s * 0.9,
          h: s,
          turn: r() * 6.3,
          tilt: new T.Vector3(Math.cos(a), 0.35 + 1.1 * t + 0.3 * (r() - 0.5), Math.sin(a)).normalize(),
        })
      }
    }
  }
  sprouts.push({ x, y: y + h - 0.42, z, w: 0.7, h: 0.95, turn: 0 })
  plant('yew', sprouts)
}

// A young cedar in postcard 696. Level tiers of foliage around one trunk,
// wider than the tree is high, with daylight between them.
export function cedar(x: number, z: number, radius: number, h: number) {
  const r = dice(x, z)
  const bark = 0x4a4034
  const sprouts: Sprout[] = []
  beam(x, 0, z, x + 0.12, h * 0.96, z - 0.08, 0.3, 0.3, bark)
  const tiers = 7
  for (let k = 0; k < tiers; k++) {
    const t = k / (tiers - 1)
    const y = h * (0.2 + 0.77 * t)
    const reach = radius * Math.pow(1 - 0.9 * t, 0.85)
    const limbs = Math.max(3, Math.round(7 - 3 * t))
    for (let i = 0; i < limbs; i++) {
      const a = i * (6.283 / limbs) + k * 2.4 + 0.7 * r()
      const long = reach * (0.5 + 0.62 * r())
      const level = y + 0.75 * (r() - 0.5)
      const c = Math.cos(a),
        s = Math.sin(a)
      // Limbs rise from the trunk and level out at their tips.
      const height = (u: number) => level - 0.05 * long + 0.1 * long * Math.sin(1.9 * u)
      beam(
        x,
        height(0) - 0.16,
        z,
        x + c * long * 0.8,
        height(0.8) - 0.05,
        z + s * long * 0.8,
        0.075,
        0.075,
        bark,
      )
      const n = Math.round(23 * long + 6)
      for (let j = 0; j < n; j++) {
        const u = 0.16 + 0.84 * Math.sqrt((j + r()) / n)
        const half = long * 0.3 * Math.sin(Math.PI * Math.min(0.97, 0.16 + 0.75 * u))
        const v = half * (2 * r() - 1)
        const size = 0.95 + 0.6 * r()
        sprouts.push({
          x: x + c * long * u - s * v,
          y: height(u) + 0.16 * (r() - 0.5) - 0.12 * Math.abs(v),
          z: z + s * long * u + c * v,
          w: size,
          h: size * 0.9,
          turn: r() * 6.3,
          // Sprays lie nearly flat and point outwards.
          tilt: new T.Vector3(c * 1.5 - s * v, 0.35 + 0.7 * r(), s * 1.5 + c * v).normalize(),
        })
      }
    }
  }
  plant('yew', sprouts)
}

// Clipped box around the rim of a terrace, `t` wide, breaking over the edge.
export function parapet(x: number, y: number, z: number, w: number, d: number, h: number, t = 0.42) {
  for (const s of [-1, 1]) {
    hedge(x, z + s * (d / 2 - t / 2), w, t, h, y, true)
    hedge(x + s * (w / 2 - t / 2), z, t, d - 2 * t, h, y, true)
  }
}

// The clipped head of a standard bay: a short upright skirt below a dome.
// Coordinates follow the envelope measured for Britain and Pomone.
export function globe(x: number, z: number, w: number, h: number, y: number) {
  const r = dice(x, z)
  const skirt = 0.365
  oval(x, y + h * 0.1, z, w * 0.76, h * 0.76, w * 0.76, 0x10150a)
  const sprouts: Sprout[] = []
  const n = Math.round(w * h * 440)
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const a = i * 2.39996
    const level = 0.045 + 0.955 * t
    const dome = Math.max(0, (level - skirt) / (1 - skirt))
    const round = Math.sqrt(Math.max(0, 1 - dome * dome))
    const lump = 1 + 0.055 * swell(x + 3 * Math.cos(a) * round, 4 * level, z + 3 * Math.sin(a) * round)
    const reach = 0.5 * w * round * lump * (level < 0.12 ? 0.55 + 0.45 * r() : 1)
    const stray = r() < 0.07
    const s = (0.48 + 0.3 * r()) * Math.min(1.25, 0.55 + 0.4 * w) * (stray ? 1.3 : 1)
    const out = new T.Vector3(Math.cos(a) * round, dome, Math.sin(a) * round)
    // Shoots at the hem hang.
    const lift = level < 0.14 ? -0.5 : 0.25
    const tilt = out
      .clone()
      .add(new T.Vector3(r() - 0.5, lift + 0.5 * r(), r() - 0.5).multiplyScalar(0.9))
      .normalize()
    const depth = 0.17 * s
    sprouts.push({
      x: x + Math.cos(a) * reach - tilt.x * depth,
      y: y + level * h * (1 + 0.5 * (lump - 1)) - tilt.y * depth,
      z: z + Math.sin(a) * reach - tilt.z * depth,
      w: s,
      h: s,
      turn: r() * 6.3,
      tilt,
    })
  }
  plant('box', sprouts)
}

// A loose shrub of several leaders, no two the same height. A47096S.
export function bush(x: number, z: number, radius: number, h: number, y = 0) {
  const r = dice(x, z)
  const sprouts: Sprout[] = []
  const leaders = Math.max(2, Math.round(2 + radius * 4))
  for (let k = 0; k < leaders; k++) {
    const b = k * 2.39996 + r()
    const away = radius * 0.62 * Math.sqrt(k / leaders)
    const tall = h * (k ? 0.55 + 0.42 * r() : 1)
    const cx = x + Math.cos(b) * away,
      cz = z + Math.sin(b) * away
    const n = Math.round(5 + radius * tall * 15)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.4) / n
      const a = i * 2.39996 + 2 * r()
      const reach = radius * 0.6 * Math.sin(Math.PI * Math.min(1, 0.22 + 0.72 * t)) * (0.45 + 0.6 * r())
      const s = 0.7 + 0.5 * r()
      // Lower branches arch outwards and touch the ground.
      const spread = 1.05 - 0.8 * t
      sprouts.push({
        x: cx + Math.cos(a) * reach,
        y: y + Math.max(0, t * tall - 0.42) * (0.85 + 0.2 * r()),
        z: cz + Math.sin(a) * reach,
        w: s,
        h: s,
        turn: r() * 6.3,
        tilt: new T.Vector3(Math.cos(a) * spread, 0.9, Math.sin(a) * spread).normalize(),
      })
    }
  }
  plant('shrub', sprouts)
}

// Single plants placed by a garden's own survey.
export function sow(
  kind: 'geranium' | 'daisy',
  at: [x: number, y: number, z: number, size: number, colour?: number][],
) {
  plant(
    kind,
    at.map(([x, y, z, s, colour], i) => ({ x, y, z, w: s, h: s, turn: i * 2.4 + x, colour })),
  )
}

export const petals = {
  scarlet: [0xb32a20, 0xa01f1c, 0xc23a28, 0x981a1e],
  mixed: [0xb8372a, 0xe9e2da, 0xc0564a, 0x4c55a0, 0xe0d6d2, 0xa82c2a],
  salmon: [0xd07a58, 0xb9523c, 0xe0a080],
  pale: [0xe9cfe0, 0xf1e6ee, 0xdcb6d0, 0xf4eef0],
}
type Flowers = keyof typeof petals
const pick = (r: () => number, flowers: Flowers) =>
  petals[flowers][Math.floor(r() * petals[flowers].length)]

// Pelargoniums heaped in a tub or an urn. `y` is the soil and `rim` the
// height of the lip they spill over. They hang lowest where they grew best.
export function mound(
  x: number,
  z: number,
  radius: number,
  {
    y,
    rim = y,
    rise = 0.45 * radius,
    drop = 0.3,
    flowers = 'pale',
  }: { y: number; rim?: number; rise?: number; drop?: number; flowers?: Flowers },
) {
  const r = dice(x, z)
  const sprouts: Sprout[] = []
  const n = Math.max(5, Math.round(radius * radius * 48))
  const size = Math.min(1, 0.45 + radius)
  // The soil heaps up beneath, where dark gaps show between the stems.
  const heap = (t: number) => Math.max(y, rim - 0.28 + rise * (1 - 0.8 * t * t))
  relief(
    ['heap', radius, y, rim, rise].map((v) => (typeof v === 'number' ? v.toFixed(3) : v)).join('-'),
    () =>
      new T.LatheGeometry(
        [1, 0.8, 0.6, 0.4, 0.2, 0].map((t) => new T.Vector2(0.93 * radius * t, heap(t) - 0.004)),
        14,
      ),
    x,
    0,
    z,
    1,
    1,
    1,
    0x3a2f20,
  )
  for (let i = 0; i < n; i++) {
    const t = Math.sqrt((i + 0.5) / n),
      a = i * 2.39996 + 0.5 * r()
    const lump = swell(x + 3 * t * Math.cos(a), 0, z + 3 * t * Math.sin(a))
    const lean = 0.85 * t * t
    const s = size * (0.9 + 0.3 * r())
    sprouts.push({
      x: x + Math.cos(a) * radius * 0.93 * t,
      y: heap(t) + 0.035 + 0.035 * lump,
      z: z + Math.sin(a) * radius * 0.93 * t,
      w: s,
      h: s,
      turn: r() * 6.3,
      tilt: new T.Vector3(
        Math.cos(a) * lean + 0.25 * (r() - 0.5),
        1,
        Math.sin(a) * lean + 0.25 * (r() - 0.5),
      ).normalize(),
      colour: pick(r, flowers),
    })
  }
  const skirt = Math.round(2 * Math.PI * radius * 8)
  for (let i = 0; i < skirt; i++) {
    const a = ((i + r()) / skirt) * 2 * Math.PI
    const hang = T.MathUtils.clamp(
      0.22 + 0.8 * swell(x + 1.4 * Math.cos(a), 1, z + 1.4 * Math.sin(a)),
      0,
      1,
    )
    const fall = hang * r()
    const s = size * (0.72 + 0.32 * r())
    const out = radius * (0.93 + 0.1 * r())
    sprouts.push({
      x: x + Math.cos(a) * out,
      y: rim + 0.05 - drop * fall,
      z: z + Math.sin(a) * out,
      w: s,
      h: s,
      turn: r() * 6.3,
      tilt: new T.Vector3(Math.cos(a), 0.55 - 1.25 * fall, Math.sin(a)).normalize(),
      colour: pick(r, flowers),
    })
  }
  scatter(sprouts, r, 0.6)
}
// Some plants are always between flushes of flower.
function scatter(sprouts: Sprout[], r: () => number, share: number) {
  const open: Sprout[] = [],
    rest: Sprout[] = []
  for (const s of sprouts) (r() < share ? open : rest).push(s)
  plant('geranium', open)
  plant('leafy', rest)
}

// A planted ledge along x, centred on x and z, breaking over the edge at
// +z. `y` is the top of the ledge. Turn it with group().
export function ledge(
  x: number,
  y: number,
  z: number,
  length: number,
  {
    depth = 0.35,
    rise = 0.5,
    drop = 0.25,
    flowers = 'scarlet' as Flowers | undefined,
    bloom = 0.5,
    both = false,
  } = {},
) {
  const r = dice(x + y, z)
  const leaves: Sprout[] = [],
    blooms: Sprout[] = [],
    creeper: Sprout[] = []
  const vigour = (px: number) => 0.5 + 0.5 * swell(px * 0.8 + x, y, z)
  const n = Math.ceil(length * 7)
  for (let i = 0; i < n; i++) {
    const px = x + ((i + r()) / n - 0.5) * length
    const pz = z + (r() - 0.5) * depth
    const s = (rise / 0.62) * (0.8 + 0.5 * vigour(px) + 0.3 * r())
    leaves.push({
      x: px,
      y: y - 0.05,
      z: pz,
      w: 0.6 + 0.6 * s,
      h: s,
      turn: r() * 6.3,
      tilt: new T.Vector3(
        0.7 * (r() - 0.5),
        1,
        0.5 * ((pz - z) / depth) + 0.4 * (r() - 0.5),
      ).normalize(),
    })
  }
  for (const side of both ? [1, -1] : [1]) {
    const m = Math.ceil(length * 4.5)
    for (let i = 0; i < m; i++) {
      const px = x + ((i + r()) / m - 0.5) * length
      const strong = vigour(px + 3 * side)
      const fall = strong * r()
      const s = 0.72 + 0.4 * r()
      const sprout = {
        x: px,
        y: y + 0.04 - 0.5 * drop * fall,
        z: z + side * (depth / 2 + 0.05 * r()),
        w: s,
        h: s,
        turn: r() * 6.3,
        tilt: new T.Vector3(0.6 * (r() - 0.5), 0.75 - 1.1 * fall, side * 0.85).normalize(),
      }
      if (flowers && r() < bloom) blooms.push({ ...sprout, colour: pick(r, flowers) })
      else leaves.push({ ...sprout, w: 0.6 * s, h: 0.55 * s })
      if (strong > 0.62 && r() < 0.7) {
        const l = Math.min(1.1, (drop / 0.6) * (0.7 + 0.9 * strong * r()))
        creeper.push({
          x: px,
          y: y + 0.08 - 0.6 * l,
          z: z + side * (depth / 2 + 0.07),
          w: 0.5 + 0.3 * r(),
          h: l,
          turn: side > 0 ? 0 : Math.PI,
        })
      }
    }
  }
  plant('shrub', leaves)
  plant('geranium', blooms)
  plant('ivy', creeper)
}

// Creeper on a wall or a pillar that faces +z at the given place, `w` wide
// and up to `h` high. Turn it with group(). Thick at the foot, then a few
// leaders find their own way.
export function climber(x: number, y: number, z: number, w: number, h: number, cover = 0.7) {
  const r = dice(x + y, z + w)
  const sprouts: Sprout[] = []
  const n = Math.ceil(w * h * 11) + 2
  for (let i = 0; i < n * 2; i++) {
    const u = r() - 0.5,
      v = Math.pow(r(), 1.25)
    const strand = 0.5 + 0.5 * swell(2.2 * u * w + x, 0.35 * v * h, z)
    if (strand < v * (1.15 - 0.6 * cover) + 0.25 * (r() - 0.5)) continue
    const s = 0.6 + 0.5 * r()
    sprouts.push({
      x: x + u * Math.max(0.05, w - 0.25),
      y: y + v * Math.max(0.1, h - 0.5),
      z: z + 0.015 + 0.06 * r(),
      w: s,
      h: s,
      turn: 0.5 * (r() - 0.5),
      tilt: new T.Vector3(0.9 * (r() - 0.5), 1, 0.12 * r()).normalize(),
    })
  }
  plant('ivy', sprouts)
}

// Creeper round a square pier of side `w`, as in A45514 and A47055S.
export function pier(x: number, y: number, z: number, w: number, h: number, cover = 0.85) {
  for (const turn of [0, 90, 180, 270])
    group(x, 0, z, turn, () =>
      climber(0, y, w / 2, w, h * (0.85 + 0.15 * Math.sin(x + z + turn)), cover),
    )
}

// Turf margin, clipped edging, then bedding plants in loose drifts.
export function flowerBed(
  x: number,
  z: number,
  w: number,
  d: number,
  { flowers = 'scarlet' }: { flowers?: 'scarlet' | 'mixed' | 'daisies' } = {},
) {
  const r = dice(x, z)
  const verge = Math.min(0.55, w * 0.16)
  // A dressed stone curb keeps the soil off the gravel.
  for (const s of [-1, 1]) {
    box(x + s * (w / 2 - 0.05), -0.05, z, 0.1, 0.13, d, 0xb9ad98)
    box(x, -0.05, z + s * (d / 2 - 0.05), w - 0.2, 0.13, 0.1, 0xb9ad98)
  }
  box(x, -0.05, z, w - 0.2, 0.11, d - 0.2, 0x453a26)
  const iw = w - 2 * verge,
    id = d - 2 * verge
  for (const s of [-1, 1]) {
    lawn(x + s * (w / 2 - 0.1 - (verge - 0.1) / 2), z, verge - 0.1, d - 0.2, 0.075)
    lawn(x, z + s * (d / 2 - 0.1 - (verge - 0.1) / 2), iw, verge - 0.1, 0.075)
    hedge(x + s * (iw / 2 - 0.13), z, 0.26, id, 0.27, 0.05)
    hedge(x, z + s * (id / 2 - 0.13), iw - 0.52, 0.26, 0.27, 0.05)
  }
  const W = iw - 0.5,
    D = id - 0.5
  box(x, 0, z, W + 0.1, 0.1, D + 0.1, 0x33291c)
  const sprouts: Sprout[] = [],
    white: Sprout[] = []
  const pitch = 0.29
  const nx = Math.ceil(W / pitch),
    nz = Math.ceil(D / pitch)
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const px = x - W / 2 + ((i + 0.5 + 0.9 * (r() - 0.5)) * W) / nx,
        pz = z - D / 2 + ((j + 0.5 + 0.9 * (r() - 0.5)) * D) / nz
      // Fill the outer rows with marguerites in places. Drifts, not stripes.
      const drift = Math.sin(px * 1.7 + x) + Math.sin(pz * 1.1 + z) + (r() - 0.5)
      const daisy = flowers === 'daisies' || (flowers === 'mixed' && drift > 0.95)
      const ex = (px - x) / (W / 2),
        ez = (pz - z) / (D / 2)
      // Mounded towards the middle. The outer plants flop on the edging.
      const rise = 1 - Math.pow(Math.min(1, Math.abs(ex)), 3)
      const s = (0.86 + 0.42 * r()) * (1 + 0.14 * swell(px, 0, pz))
      const flop = (e: number, size: number) =>
        0.8 * Math.sign(e) * Math.max(0, 1 - ((1 - Math.abs(e)) * size) / 0.35)
      const sprout = {
        x: px,
        y: 0.085,
        z: pz,
        w: s * 1.12,
        h: s * (0.86 + 0.36 * rise),
        turn: r() * 6.3,
        tilt: new T.Vector3(
          flop(ex, W / 2) + 0.35 * (r() - 0.5),
          1,
          flop(ez, D / 2) + 0.35 * (r() - 0.5),
        ).normalize(),
        colour: pick(r, flowers === 'scarlet' ? 'scarlet' : 'mixed'),
      }
      ;(daisy ? white : sprouts).push(sprout)
    }
  scatter(sprouts, r, flowers === 'scarlet' ? 0.75 : 0.5)
  plant('daisy', white)
}

type Spray = {
  sprig: Sprig
  size: number
  turn: number
  lean: number
  out: number
  swing: number
  droop?: number
  seat?: [number, number, number]
  quarter?: number
}
const plants: Record<Kind, { sprays: Spray[]; light: number; far: number; shade: boolean }> = {
  geranium: {
    sprays: [
      ...[0, 1, 2, 3].map((i): Spray => ({
        sprig: 'geranium',
        size: 0.42,
        turn: 1.6 * i,
        lean: 0.35 + 0.35 * (i % 2),
        out: 0.02,
        swing: 0.2,
      })),
      // Each head is a small dome of florets.
      ...[0, 1, 2, 3].flatMap((i): Spray[] => {
        const a = i * 2.4 + 0.5,
          r = 0.05 + 0.042 * i
        const seat: [number, number, number] = [
          Math.cos(a) * r,
          0.31 + 0.055 * Math.sin(i * 4.1),
          Math.sin(a) * r,
        ]
        return [
          {
            sprig: 'umbels',
            size: 0.15 + 0.03 * Math.sin(i * 7),
            out: 0,
            swing: 0.35,
            seat,
            quarter: i,
            turn: a,
            lean: 0.35,
          },
        ]
      }),
    ],
    light: 0.6,
    far: 190,
    shade: true,
  },
  // Pelargoniums out of flower.
  leafy: {
    sprays: [0, 1, 2, 3, 4].map((i) => ({
      sprig: 'geranium',
      size: 0.42,
      turn: 1.3 * i,
      lean: 0.25 + 0.4 * (i % 2),
      out: 0.02,
      swing: 0.2,
    })),
    light: 0.62,
    far: 190,
    shade: true,
  },
  daisy: {
    sprays: [0, 1, 2, 3].map((i) => ({
      sprig: 'daisies',
      size: 0.5,
      turn: 1.57 * i,
      lean: i % 2 ? 0.5 : 0.2,
      out: 0.02,
      swing: 0.5,
    })),
    light: 0.6,
    far: 190,
    shade: true,
  },
  box: {
    sprays: [{ sprig: 'box', size: 0.27, turn: 0, lean: 0.1, out: 0, swing: 0, droop: 0.35 }],
    light: 0.72,
    far: 170,
    shade: true,
  },
  yew: {
    sprays: [
      { sprig: 'yew', size: 0.5, turn: 0, lean: 0, out: 0, swing: 0.05, droop: 0.3 },
      { sprig: 'yew', size: 0.46, turn: 1.5, lean: 0.1, out: 0, swing: 0.05, droop: 0.3 },
    ],
    light: 0.66,
    far: 260,
    shade: true,
  },
  shrub: {
    sprays: [0, 1, 2, 3].map((i) => ({
      sprig: 'shrub',
      size: 0.66,
      turn: 1.57 * i,
      lean: 0.2 + 0.2 * (i % 2),
      out: 0.03,
      swing: 0.4,
    })),
    light: 0.6,
    far: 220,
    shade: true,
  },
  ivy: {
    sprays: [{ sprig: 'ivy', size: 0.62, turn: 0, lean: 0.05, out: 0, swing: 0.05, droop: 0.1 }],
    light: 0.8,
    far: 200,
    shade: true,
  },
  grass: {
    sprays: [
      { sprig: 'grass', size: 0.165, turn: 0, lean: 0.25, out: 0, swing: 0.12, droop: 0.4 },
      { sprig: 'grass', size: 0.165, turn: 2.2, lean: 0.35, out: 0, swing: 0.12, droop: 0.5 },
    ],
    light: 1.5,
    far: 24,
    shade: false,
  },
}

// From across a lawn a geranium is a few leaves under spots of colour.
const distant = plants.geranium.sprays.filter((s, i) => i > 3 || i % 2)
const swap = 20

function plantGeometry(kind: Kind, sprays = plants[kind].sprays) {
  const { light } = plants[kind]
  const thin = sprays === distant
  const position: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    pivot: number[] = [],
    leaf: number[] = [],
    index: number[] = []
  const up = new T.Vector3(0, 1, 0)
  for (const [
    k,
    { sprig, size, turn, lean, out, swing, droop = 0.25, seat, quarter },
  ] of sprays.entries()) {
    const facing = new T.Vector3(Math.sin(turn), 0, Math.cos(turn))
    const side = new T.Vector3(facing.z, 0, -facing.x)
    const axis = up.clone().multiplyScalar(Math.cos(lean)).addScaledVector(facing, Math.sin(lean))
    const rows = kind === 'grass' || kind === 'box' || thin ? 1 : 2
    const start = position.length / 3
    if (seat) {
      const sides = thin ? 4 : 7
      const p = new T.Vector3()
      for (let j = 0; j <= sides; j++) {
        const a = (j * 2 * Math.PI) / sides
        const [u, v] = j ? [Math.cos(a), Math.sin(a)] : [0, 0]
        p.copy(side).multiplyScalar(u).addScaledVector(facing, v)
        const n = p
          .clone()
          .addScaledVector(up, j ? 0.25 : 1)
          .addScaledVector(facing, lean)
          .normalize()
        p.multiplyScalar(size / 2).add(new T.Vector3(...seat))
        if (!j) p.addScaledVector(up, 0.42 * size).addScaledVector(facing, 0.15 * size)
        position.push(p.x, p.y, p.z)
        normal.push(n.x, n.y, n.z)
        uv.push(
          ...atlasUV(
            sprig,
            (quarter! % 2 ? 0.5 : -0.5) + 0.47 * u,
            (quarter! > 1 ? 0.75 : 0.25) + 0.235 * v,
          ),
        )
        pivot.push(0, 0, 0)
        leaf.push(j ? 135 : 225, 40 + 30 * k, 255 * swing, 128)
        if (j) index.push(start, start + 1 + (j % sides), start + j)
      }
      continue
    }
    for (let j = 0; j <= rows; j++)
      for (const u of [-1, 1]) {
        const v = j / rows
        const p = facing.clone().multiplyScalar(out + 0.5 * droop * size * v * v)
        p.addScaledVector(axis, size * v).addScaledVector(side, (u * size) / 2)
        position.push(p.x, p.y, p.z)
        const n = facing
          .clone()
          .multiplyScalar(-1)
          .addScaledVector(up, 0.4 + droop * v + lean)
          .normalize()
        normal.push(-n.x, n.y, -n.z)
        uv.push(...atlasUV(sprig, u, v))
        pivot.push(0, 0, 0)
        // Little sky reaches the stems.
        const open =
          kind === 'box' || kind === 'yew' || kind === 'ivy' ? 0.35 + 0.65 * v : 0.12 + 0.88 * v
        leaf.push(
          255 * light * (0.45 + 0.85 * open) > 255 ? 255 : 255 * light * (0.45 + 0.85 * open),
          40 + 30 * k,
          255 * swing * v,
          128,
        )
      }
    for (let j = 0; j < rows; j++) {
      const a = start + 2 * j
      index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('pivot', new T.Float32BufferAttribute(pivot, 3))
  g.setAttribute('leaf', new T.BufferAttribute(Uint8Array.from(leaf), 4, true))
  g.setIndex(index)
  g.name = 'Garden · ' + kind
  return g
}

export function plantGardens(scene: T.Scene, textures: PlantTextures, clock: { value: number }) {
  const look = { clock, round: 0.35, extinction: 0.4, crown: new T.Vector4(0.14, 0.34, 0.34, 0) }
  const garden = leafMaterial({
    ...look,
    map: textures.garden,
    slope: textures.gardenSlopes,
    bloom: true,
  })
  const clipped = leafMaterial({
    ...look,
    map: textures.trees,
    slope: textures.treeSlopes,
    extinction: 0,
    round: 0.55,
  })
  const blades = leafMaterial({
    ...look,
    map: textures.garden,
    slope: textures.gardenSlopes,
    extinction: 0,
    round: 0.85,
    near: 15,
  })
  const shapes = new Map<Kind, T.BufferGeometry>()
  const far: { mesh: T.InstancedMesh; reach: number; light?: T.InstancedMesh }[] = []
  const spots = plantGeometry('geranium', distant)
  const matrix = new T.Matrix4(),
    turn = new T.Quaternion(),
    lean = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0),
    at = new T.Vector3(),
    size = new T.Vector3(),
    colour = new T.Color()
  // Neighbours of one kind share a draw. Flowers stay in smaller plots, so
  // that only those underfoot use the full model.
  const plots = new Map<string, { kind: Kind; sprouts: Sprout[] }>()
  for (const { kind, sprouts } of beds)
    for (const s of sprouts) {
      const cell = kind === 'geranium' || kind === 'grass' ? 14 : 30
      const key = kind + Math.floor(s.x / cell) + ',' + Math.floor(s.z / cell)
      const plot = plots.get(key)
      if (plot) plot.sprouts.push(s)
      else plots.set(key, { kind, sprouts: [s] })
    }
  for (const { kind, sprouts } of plots.values()) {
    if (!shapes.has(kind)) shapes.set(kind, plantGeometry(kind))
    const { far: limit, shade } = plants[kind]
    const material = kind === 'grass' ? blades : kind === 'box' || kind === 'shrub' ? clipped : garden
    const mesh = new T.InstancedMesh(shapes.get(kind)!, material, sprouts.length)
    sprouts.forEach((s, i) => {
      turn.setFromAxisAngle(up, s.turn)
      if (s.tilt) turn.premultiply(lean.setFromUnitVectors(up, s.tilt))
      mesh.setMatrixAt(i, matrix.compose(at.set(s.x, s.y, s.z), turn, size.set(s.w, s.h, s.w)))
      if (material === garden) mesh.setColorAt(i, colour.setHex(s.colour ?? 0xffffff))
    })
    mesh.computeBoundingSphere()
    mesh.boundingSphere!.radius += 0.05
    mesh.name = 'Garden · ' + kind
    mesh.layers.set(closeCity)
    if (kind === 'yew' || kind === 'geranium') mesh.layers.enable(reflectedCity)
    if (shade) mesh.layers.enable(lampShadow)
    mesh.castShadow = shade
    mesh.receiveShadow = true
    mesh.renderOrder = kind === 'grass' ? 2 : 1
    mesh.userData.customFinish = true
    scene.add(mesh)
    let light: T.InstancedMesh | undefined
    if (kind === 'geranium') {
      // The sun and the mirrors only ever need the light version.
      light = new T.InstancedMesh(spots, material, sprouts.length)
      light.instanceMatrix = mesh.instanceMatrix
      light.instanceColor = mesh.instanceColor
      light.boundingSphere = mesh.boundingSphere
      light.name = mesh.name + ' · distant'
      light.layers.mask = mesh.layers.mask
      light.castShadow = light.receiveShadow = light.userData.customFinish = true
      light.renderOrder = 1
      mesh.layers.set(closeCity)
      mesh.castShadow = false
      scene.add(light)
    }
    far.push({ mesh, light, reach: limit + mesh.boundingSphere!.radius })
  }
  const flat = { shape: new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), at: turfs }
  const material = turfMaterial(textures.turf)
  for (const { shape, at } of [flat, ...swards.values()]) {
    if (!at.length) continue
    const mesh = new T.InstancedMesh(shape, material, at.length)
    at.forEach((m, i) => mesh.setMatrixAt(i, m))
    mesh.receiveShadow = true
    mesh.userData.customFinish = true
    mesh.name = 'Garden · turf'
    mesh.computeBoundingSphere()
    scene.add(mesh)
  }
  beds.length = turfs.length = 0
  swards.clear()
  return (eye: T.Vector3) => {
    for (const { mesh, reach, light } of far) {
      const { center, radius } = mesh.boundingSphere!
      const distance = eye.distanceTo(center)
      mesh.visible = distance < (light ? swap + radius : reach)
      if (!light) continue
      light.visible = distance < reach
      if (mesh.visible) light.layers.disable(closeCity)
      else light.layers.enable(closeCity)
    }
  }
}

function turfMaterial(map: T.Texture) {
  const material = new T.MeshStandardMaterial({ map, roughness: 0.95 })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 vTurf;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vTurf=(instanceMatrix*vec4(position,1.)).xz;',
      )
    shader.fragmentShader =
      'varying vec2 vTurf;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        // Rotate and blend two scales of the scan, then add broad wear.
        vec2 a=vTurf/.62, b=mat2(.8,.6,-.6,.8)*vTurf/1.07;
        float blend=smoothstep(.3,.7,.5+.5*sin(vTurf.x*1.3+sin(vTurf.y*.9)*1.7));
        vec3 sod=mix(texture2D(map,a).rgb,texture2D(map,b).rgb,blend);
        // Mown short: fine blades under clumps, clover and wear.
        vec3 mean=textureLod(map,b,9.).rgb;
        vec3 clump=texture2D(map,b*.31,1.).rgb/mean, patchy=texture2D(map,a*.043,2.).rgb/mean;
        sod*=mix(vec3(1.),clump,.75)*mix(vec3(1.),patchy,.8);
        float worn=.5+.5*sin(vTurf.x*.47+2.*sin(vTurf.y*.31))*sin(vTurf.y*.53);
        diffuseColor.rgb=sod*mix(vec3(1.2,1.26,.98),vec3(1.62,1.52,1.12),worn);`,
      )
  }
  return material
}
