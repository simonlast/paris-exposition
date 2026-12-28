import * as T from 'three'
import type { Place } from '../../world/model.ts'
import { both, box, finish, group, relief, sized } from '../../kit/kit.ts'
import { dice, ease, fuse, jointed, painted, sheet, slab, turned, vase } from '../../kit/southKit.ts'
import { back, fit, garden, urns } from './sevresSites.ts'
import { sevresFlags, sevresHall, sevresTerrace } from './sevresHalls.ts'
import { mix, noise, streaked, white } from './faience.ts'
import { nympheas } from './nympheas.ts'
import { appliedArts } from './appliedArts.ts'

const tau = Math.PI * 2
// Curling clouds of close concentric ridges, heaped over one another, with a
// swirl at the heart of the larger ones. They cover the whole drum in A45505,
// pressed about 1 cm deep. The order of the clouds is ours, not the potter's.
const heaps = (() => {
  const roll = dice(1925),
    wide = tau * 1.4,
    list: { x: number; y: number; r: number; turn: number; swirl: boolean }[] = []
  for (let row = 0; row < 13; row++)
    for (let i = 0; i < 44; i++) {
      const r = 0.065 + 0.12 * roll() ** 1.4
      list.push({
        x: ((i + (row % 2) / 2 + 0.7 * roll()) / 44) * wide,
        y: 3.5 + row * 0.128 + 0.07 * roll(),
        r,
        turn: tau * roll(),
        swirl: roll() < 0.3,
      })
    }
  // Those drawn last lie on top.
  return list.sort((p, q) => q.y - p.y + 0.9 * (q.r - p.r) + 0.16 * (((p.x * 7) % 1) - ((q.x * 7) % 1)))
})()
const near: (typeof heaps)[] = []
for (const h of heaps)
  for (let k = Math.floor((h.x - 0.2) / 0.2); k <= Math.floor((h.x + 0.2) / 0.2); k++)
    (near[(k + 88) % 44] ??= []).push(h)
function flowers(x: number, y: number) {
  const wide = tau * 1.4,
    q = ((x % wide) + wide) % wide
  const list = near[Math.floor(q / 0.2) % 44] ?? []
  for (let i = list.length - 1; i >= 0; i--) {
    const h = list[i]
    let u = q - h.x
    if (u > wide / 2) u -= wide
    if (u < -wide / 2) u += wide
    const v = y - h.y,
      a = Math.atan2(v, u) - h.turn,
      lobes = 1 + 0.07 * Math.abs(Math.sin(a * 2.5 + h.x * 9)),
      d = Math.hypot(u, v) / (h.r * lobes)
    if (d > 1) continue
    const step = h.swirl && d < 0.45 ? a / tau : 0
    const ridge = 0.5 + 0.5 * Math.cos(tau * ((d * h.r) / 0.036 + step))
    return (0.45 + 0.55 * ridge ** 0.7) * ease(1.0, 0.93, d) + 0.35 * (1 - d)
  }
  return 0
}
// A string of small beads round the middle.
const beads = (r: number, y: number, size: number, n: number) =>
  sheet(
    n * 4,
    4,
    (u, v) => {
      const a = u * tau,
        swell = 0.35 + 0.65 * Math.abs(Math.sin(u * n * Math.PI)),
        t = (v - 0.5) * Math.PI
      const q = r + size * swell * Math.cos(t)
      return [q * Math.sin(a), y + size * swell * Math.sin(t), q * Math.cos(a)]
    },
    white,
  )
// A flat face seen from behind.
function flipped(face: T.BufferGeometry, out: number) {
  const g = face.clone(),
    index = [...g.index!.array].reverse()
  g.setIndex(index)
  const n = g.attributes.normal
  for (let i = 0; i < n.count; i++) n.setZ(i, -1)
  return g.translate(0, 0, -out)
}
// Heights are above the ground beside the plinth. Radii from the silhouettes
// at u2 and u3 in A46334S.
function urn() {
  const parts: T.BufferGeometry[] = []
  const tiles = 18
  const joint = (a: number, n: number) => {
    const t = (a / tau) * n
    return Math.abs(t - Math.round(t)) * (tau / n) * 1.38 < 0.009 ? 0.004 : 0
  }
  const skin = (
    y0: number,
    y1: number,
    rows: number,
    radius: (a: number, y: number) => number,
    tint: (a: number, y: number) => number = () => 0,
    N = 252,
  ) =>
    jointed(
      sheet(
        N,
        rows,
        (u, v) => {
          const a = u * tau,
            y = y0 + (y1 - y0) * v,
            r = radius(a, y)
          return [r * Math.sin(a), y, r * Math.cos(a)]
        },
        (x, y, z) => {
          const a = (Math.atan2(x, z) + tau) % tau
          return mix(white, 0x9c9587, tint(a, y))
        },
      ),
      (_p, i) => [((i % (N + 1)) / N) * tiles, (tau * 1.38) / tiles, 0.5, 9],
    )
  // Foot of three bands, each a net of small studs with a bead above. Studs
  // and flutes are slopes in the shader: as shapes they glittered.
  const net = (r: number, y0: number, y1: number, rows: number) =>
    jointed(
      sheet(96, 1, (u, v) => [r * Math.sin(u * tau), y0 + (y1 - y0) * v, r * Math.cos(u * tau)], white),
      ([, y], i) => [
        ((i % 97) / 96) * 198,
        (tau * r) / 198,
        ((y - y0) / (y1 - y0)) * rows,
        -(y1 - y0) / rows,
      ],
    )
  parts.push(
    net(1.12, 2.13, 2.2, 2),
    net(1.115, 2.235, 2.31, 3),
    net(1.1, 2.35, 2.52, 5),
    // A core behind them, or the sky shows between the bands.
    vase(
      [
        [1.094, 2.12],
        [1.094, 2.53],
      ],
      48,
      0xc2baab,
    ),
    ...[2.215, 2.33].map((y) => beads(1.13, y, 0.014, 180)),
    // It overhangs the block below, so it needs an underside too.
    vase(
      [
        [0.9, 2.12],
        [1.13, 2.12],
        [1.13, 2.13],
        [1.1, 2.13],
      ],
      72,
      white,
    ),
    vase(
      [
        [1.1, 2.51],
        [1.12, 2.52],
        [1.12, 2.535],
        [1.05, 2.54],
      ],
      72,
      white,
    ),
  )
  // Gadrooned bowl. Ridges die into a plain band.
  const bowl = (y: number) =>
    1.06 + 0.35 * Math.sin(Math.min(1, (y - 2.53) / 0.74) * (Math.PI / 2)) ** 0.8
  const flutes = 190
  parts.push(
    jointed(
      sheet(
        144,
        12,
        (u, v) => {
          const a = u * tau,
            y = 2.53 + 0.66 * v ** 1.25,
            r = bowl(y)
          return [r * Math.sin(a), y, r * Math.cos(a)]
        },
        white,
      ),
      (_p, i) => [((i % 145) / 144) * flutes, (tau * 1.3) / flutes, 0.5, -(tau * 1.3) / flutes],
    ),
  )
  parts.push(skin(3.19, 3.48, 2, (a) => 1.405 - joint(a, tiles)))
  // Beaded string course.
  parts.push(
    vase(
      [
        [1.39, 3.475],
        [1.41, 3.482],
        [1.41, 3.488],
        [1.4, 3.49],
        [1.4, 3.52],
        [1.41, 3.522],
        [1.41, 3.528],
        [1.38, 3.535],
      ],
      72,
      white,
    ),
  )
  parts.push(beads(1.412, 3.505, 0.0165, 198))
  // The drum, carved all over.
  parts.push(
    skin(
      3.53,
      5.08,
      130,
      (a, y) =>
        1.372 +
        0.0045 * flowers(a * 1.4, y) * ease(3.53, 3.56, y) * ease(5.08, 5.05, y) -
        joint(a, tiles),
      // Dust lies in the hollows, which is what the plate records.
      (a, y) => 0.16 * (1 - Math.min(1, flowers(a * 1.4, y))),
      756,
    ),
  )
  parts.push(
    vase(
      [
        [1.38, 5.07],
        [1.4, 5.09],
        [1.4, 5.13],
        [1.35, 5.17],
        [1.29, 5.2],
      ],
      72,
      white,
    ),
  )
  parts.push(beads(1.392, 5.112, 0.0165, 198))
  // The crown was measured on the large scans of A45505 (two urns) and A46215S, which
  // agree within 5 cm. A ribbed skirt, over it a domed cap with a ribbed edge and the
  // clouds of the drum above, and a carved post. The post doesn't touch the cap: the
  // fronds hold it, and the sky shows under it in A46215S.
  const ribbed = (r0: number, y0: number, r1: number, y1: number) =>
    sheet(
      168,
      1,
      (u, v) => {
        const a = u * tau,
          r = r0 + (r1 - r0) * v + (Math.round(u * 168) % 2 ? 0.012 : 0)
        return [r * Math.sin(a), y0 + (y1 - y0) * v, r * Math.cos(a)]
      },
      white,
    )
  const clouded = (
    N: number,
    rows: number,
    line: (v: number) => [number, number],
    deep: (v: number) => number,
  ) =>
    sheet(
      N,
      rows,
      (u, v) => {
        const [r, y] = line(v),
          a = u * tau,
          q = r + deep(v) * flowers(a * Math.max(r, 0.2) + 3, 3.5 + (y - 5.4) * 0.9)
        return [q * Math.sin(a), y, q * Math.cos(a)]
      },
      (x, y, z) => {
        const r = Math.max(Math.hypot(x, z), 0.2)
        const cloud = flowers(((Math.atan2(x, z) + tau) % tau) * r + 3, 3.5 + (y - 5.4) * 0.9)
        return mix(white, 0x9c9587, 0.22 * (1 - Math.min(1, cloud)))
      },
    )
  const lip = (r: number, y: number) =>
    turned(
      [
        [r - 0.03, y - 0.045],
        [r + 0.012, y - 0.03],
        [r + 0.012, y],
      ],
      72,
      0xd6d3ce,
    )
  parts.push(
    ribbed(1.31, 5.19, 0.82, 5.45),
    lip(1.31, 5.19),
    ribbed(0.866, 5.46, 0.776, 5.67),
    lip(0.866, 5.46),
    clouded(
      216,
      26,
      (v) => {
        const t = 0.53 + (Math.PI / 2 - 0.53) * v
        return [0.904 * Math.cos(t), 5.3 + 0.73 * Math.sin(t)]
      },
      (v) => 0.004 + 0.006 * (1 - v),
    ),
    clouded(
      96,
      46,
      (v) => {
        // Rounded at both ends.
        const end = Math.min(v, 1 - v) / 0.1
        return [0.205 * Math.sqrt(1 - Math.max(0, 1 - end) ** 2), 6.38 + 0.67 * v]
      },
      (v) => 0.008 * ease(0, 0.1, Math.min(v, 1 - v)),
    ),
  )
  // Falling fronds. Each is a ribbed ribbon folded over a rounded cheek.
  const frond = (
    bearing: number,
    path: [number, number][],
    w: number,
    eye: [number, number, number],
  ) => {
    const shape = new T.Shape(path.map(([r, y]) => new T.Vector2(r, y)))
    // Each cheek is one connected face: the tiers for far away thin out loose triangles.
    const face = new T.ShapeGeometry(shape)
    const cheeks = both.map((e) =>
      painted(e > 0 ? face.clone().translate(0, 0, w * 0.49) : flipped(face, w * 0.49), white),
    )
    const closed = [...path.slice(-4), path[0]]
    const under = sheet(
      2,
      closed.length - 1,
      (u, v) => {
        const [r, y] = closed[Math.round(v * (closed.length - 1))]
        return [r, y, (u - 0.5) * w * 0.98]
      },
      white,
    )
    const lines = path.length - 3
    // Last three points only close the cheek inside the lid.
    const ribs = sheet(
      10,
      lines,
      (u, v) => {
        const i = Math.round(v * lines),
          [r, y] = path[i],
          [ra, ya] = path[Math.max(0, i - 1)],
          [rb, yb] = path[Math.min(lines, i + 1)]
        const l = Math.hypot(rb - ra, yb - ya) || 1,
          lift = Math.round(u * 10) % 2 ? 0.014 : 0.002
        return [r + ((yb - ya) / l) * -lift, y + ((rb - ra) / l) * lift, (u - 0.5) * w]
      },
      (_x, y, z) =>
        mix(white, 0xa39c8e, (Math.round((z / w + 0.5) * 10) % 2 ? 0 : 0.4) + 0.2 * noise(y * 3, w * 9)),
    )
    // A raised button with a second one on it, the eye of the scroll. A45505.
    const [ex, ey, er] = eye
    const button = (r: number, out: number) =>
      both.map((s) =>
        turned(
          [
            [r, 0],
            [r, out * 0.8],
            [r * 0.94, out],
            [0, out],
          ],
          28,
          (_x, y) => mix(white, 0xb1a99a, y < out * 0.3 ? 0.5 : 0),
        )
          .rotateX((s * Math.PI) / 2)
          .translate(ex, ey, s * w * 0.49),
      )
    parts.push(
      fuse(...cheeks, under, ribs, ...button(er * 0.6, 0.022), ...button(er * 0.28, 0.036)).rotateY(
        bearing,
      ),
    )
  }
  // A crook: a round head of radius R about (r, y), then a leg that swings out to its foot.
  const crook = (r: number, y: number, R: number, foot: [number, number]) => {
    const path: [number, number][] = []
    for (let i = 0; i <= 26; i++) {
      const a = Math.PI * (1.45 - (1.42 * i) / 26)
      path.push([r + R * Math.cos(a), y + R * Math.sin(a)])
    }
    const [x0, y0] = path.at(-1)!
    for (let i = 1; i <= 7; i++) {
      const t = i / 7
      path.push([x0 + (foot[0] - x0) * t ** 1.9, y0 + (foot[1] - y0) * t])
    }
    const inner = y - 1.25 * R
    return [
      ...path,
      [foot[0] - 1.1 * R, foot[1]],
      [r + 0.45 * R + 0.35 * (foot[0] - r - R), (inner + foot[1]) / 2],
      [r + 0.35 * R, inner],
    ] as [number, number][]
  }
  // Four great fronds hold the post, each between two lower ones, and at the rim
  // three more stand before each of them, the middle one taller and farther in.
  for (let i = 0; i < 4; i++) {
    const add = (off: number, w: number, r: number, y: number, R: number, foot: [number, number]) =>
      frond((i * tau) / 4 + off, crook(r, y, R, foot), w, [r, y, R])
    add(0, 0.18, 0.48, 6.47, 0.22, [0.88, 5.42])
    add(0, 0.18, 1.05, 5.57, 0.19, [1.32, 5.16])
    for (const e of both) {
      add(e * 0.436, 0.165, 0.42, 6.13, 0.17, [0.76, 5.6])
      add(e * 0.31, 0.15, 1.12, 5.43, 0.14, [1.34, 5.15])
    }
  }
  const whole = fuse(...parts)
  whole.name = 'jointed urn'
  return whole
}
// Local +z faces the avenue.
function plinth(luck: number) {
  const parts: T.BufferGeometry[] = []
  const block = (w: number, d: number, y: number, h: number, seed: number) => {
    for (const [i, a] of [0, 1, 2, 3].entries()) {
      const half = (i % 2 ? d : w) / 2,
        out = (i % 2 ? w : d) / 2
      parts.push(
        jointed(
          sheet(
            72,
            16,
            (u, v) => [(u - 0.5) * 2 * half, y + h * v ** 0.7, out],
            (x, q) => {
              return mix(white, streaked(x + seed + luck + i * 7, y + h - q), 0.85)
            },
          ),
          ([x]) => [x / 0.94 + 0.55 + 0.13 * i, 0.94, 0.5, 9],
        ).rotateY((a * Math.PI) / 2),
      )
    }
    parts.push(slab(0, y + h - 0.02, 0, w, 0.02, d, 0xe1dfd9))
  }
  block(2 * garden.plinth, 2 * garden.foot, 0, 1.68, 3)
  block(2.0, 1.95, 1.68, 0.45, 12)
  const whole = fuse(...parts)
  whole.name = 'jointed plinth ' + luck
  return whole
}

function court() {
  const { pitch, floor } = garden
  const pave = 0xe3e0da
  for (const [i, { x, z, s }] of urns.entries())
    group(x, 0, z, s > 0 ? 0 : 180, () => {
      // The great fronds stand on the diagonals in all three crowns that were measured.
      relief('sevres-urn', urn, 0, 0, 0, 1, 1, 1, 0xffffff, 45)
      // The rain ran down each in its own way: two plinths, each also turned about.
      const luck = (i >> 1) % 2 ? 23 : 0
      relief(`sevres-plinth-${luck}`, () => plinth(luck), 0, 0, 0, 1, 1, 1, 0xffffff, i > 3 ? 180 : 0)
      // Low return beside the outer plinths, cut by the left edge of A46215S.
      if (Math.abs(x) > pitch) {
        const out = Math.sign(x) * s
        box(out * 1.72, 0, -0.35, 1.36, 0.62, 1.2, white)
        box(out * 1.72, 0.62, -0.35, 1.42, 0.05, 1.26, pave)
      }
    })
  // Four risers in every gap, climbing toward the garden.
  for (const s of both)
    for (const i of [-1, 0, 1])
      for (let k = 1; k < 4; k++) {
        const run = 0.38 * k
        box(
          i * pitch,
          0,
          // From under the garden's floor, whose north edge stands 17 cm further in.
          s * (back + run / 2 - 0.1),
          pitch - 2 * garden.plinth,
          floor - 0.13 * k,
          run + 0.2,
          k % 2 ? 0xebe8e3 : pave,
        )
      }
}

export function sevres(p: Place): boolean {
  if (p.ref === '37a') {
    finish('cast', () => sized(fit.scale, court))
    sevresTerrace()
    sevresFlags()
  } else if (p.ref === '37b') sized(fit.scale, nympheas)
  else if (p.ref === '37') sevresHall(p.x > 0 ? 1 : -1)
  else if (p.ref === '18') appliedArts()
  else return false
  return true
}
