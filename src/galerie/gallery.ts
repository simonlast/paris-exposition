import * as T from 'three'
import { box, flagstone, group, relief } from '../kit.ts'
import { dice, fuse, painted, sheet, slab, type V3 } from '../southKit.ts'
import { spot } from './atlas.ts'
import { Carver, chestRing, chest, drawn, niche, panel, raised, spray, type P } from './carving.ts'
import { field } from './scrolls.ts'
import { floorAt, galerie, walk } from './layout.ts'
import { cases, fronts, panes } from './shops.ts'

// Local axes: u south, y up from the floor, d out from the face of the piers.
const { bays, pitch, first, x: face, wall, half, ceiling, lip, top, back, end } = galerie
const lacquer = 0x27292f,
  red = 0x74402c,
  aisle = face - wall,
  heel = galerie.heel - face
export type Chart = { map: T.Texture; relief: T.Texture }

const glazed = (g: T.BufferGeometry) => {
  g.name = 'glazed lacquer'
  return g
}
// The south half of a pier in plan, front to back: a flat face, a step, then a
// shaft that rolls round to the flank. Read from the two nearest in A47099.
function outline(inset = 0): [number, number][] {
  const o: [number, number][] = [
    [0.5, 0],
    [0.5, -0.045],
  ]
  // Slight reeds down the shaft break the reflections into streaks. A47099.
  for (let i = 1; i <= 24; i++) {
    const a = (i * Math.PI) / 48,
      reed = inset - 0.0055 * (1 - Math.abs(Math.cos(a * 7))) * Math.sin(2 * a) ** 0.5
    o.push([0.5 + (half - 0.5 + reed) * Math.sin(a), -0.345 + (0.3 + reed) * Math.cos(a)])
  }
  return o
}
const flutes = [4.44, 4.16, 3.89, 3.61, 3.33]
function pier() {
  const parts: T.BufferGeometry[] = []
  const flat = (a: V3, b: V3, c: V3, d: V3, color = lacquer) =>
    parts.push(
      sheet(1, 1, (u, v) => [0, 1, 2].map((k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v) as V3, color),
    )
  const levels = [-0.85, 0.12, 1.2, niche.high, ceiling]
  for (const s of [-1, 1])
    for (const f of [1, -1]) {
      // f = -1 repeats the front toward the shops.
      const at = (u: number, y: number, d: number): V3 => [s * u, y, f > 0 ? d : -heel - d]
      const turned = s * f < 0
      const run = outline()
      const strip = (o: [number, number][], from: number, to: number, color: number, smooth = true) => {
        parts.push(
          sheet(
            o.length - 1,
            1,
            (u, v) => {
              const [a, d] = o[Math.round(u * (o.length - 1))]
              return at(a, from + (to - from) * v, d)
            },
            color,
            turned,
          ),
        )
        void smooth
      }
      const q = (a: V3, b: V3, c: V3, d: V3) => (turned ? flat(b, a, d, c) : flat(a, b, c, d))
      for (let j = 1; j < levels.length; j++) {
        const lo = levels[j - 1],
          hi = levels[j]
        strip([run[0], run[1]], lo, hi, lacquer)
        strip(run.slice(1), lo, hi, lacquer)
        // The niche leaves only a narrow face either side.
        const inner = lo >= 1.2 && hi <= niche.high ? niche.half : 0
        q(at(inner, lo, 0), at(0.5, lo, 0), at(0.5, hi, 0), at(inner, hi, 0))
        if (f > 0) q(at(half, lo, -0.345), at(half, lo, 0.345 - heel), at(half, hi, 0.345 - heel), at(half, hi, -0.345))
      }
      const h = -niche.depth
      q(at(0, 1.2, h), at(niche.half, 1.2, h), at(niche.half, niche.high, h), at(0, niche.high, h))
      q(at(niche.half, 1.2, h), at(niche.half, 1.2, 0), at(niche.half, niche.high, 0), at(niche.half, niche.high, h))
      q(at(0, niche.high, h), at(niche.half, niche.high, h), at(niche.half, niche.high, 0), at(0, niche.high, 0))
      q(at(0, 1.2, 0), at(niche.half, 1.2, 0), at(niche.half, 1.2, h), at(0, 1.2, h))
      // Five red courses, cut round the shaft and a little way along its side.
      for (const y of flutes) {
        const o = outline(0.006).slice(1)
        o[0] = [0.5, -0.039]
        if (f > 0) o.push([half + 0.006, -0.4])
        else o.splice(-3)
        strip(o, y - 0.013, y + 0.013, red)
        for (const e of [-0.013, 0.013])
          parts.push(
            sheet(
              o.length - 1,
              1,
              (u, v) => {
                const [a, d] = o[Math.round(u * (o.length - 1))]
                const k = v * 0.014
                return at(a - k * (a - 0.5 > 0.2 ? 1 : 0.3), y + e, d - k)
              },
              0x6b2415,
              e > 0 ? turned : !turned,
            ),
          )
      }
    }
  // Square head that carries the front, and the sill under each niche.
  parts.push(slab(0, ceiling, -heel / 2 - 0.0, 2 * half, field.low + 0.02 - ceiling, heel, lacquer))
  parts.push(slab(0, 1.16, -0.03, 2 * niche.half + 0.03, 0.12, 0.17, lacquer))
  parts.push(slab(0, 1.16, -heel + 0.03, 2 * niche.half + 0.03, 0.12, 0.17, lacquer))
  // Half-octagonal chest under the spray, on both faces.
  for (const f of [1, -1]) {
    const lower = chestRing(chest.low),
      upper = chestRing(chest.high)
    const out = ([u, d]: number[], y: number): V3 => [u, y, f > 0 ? d : -heel - d * 0.6]
    for (let i = 1; i < 6; i++) {
      const a = out(lower[i - 1], chest.low),
        b = out(lower[i], chest.low),
        c = out(upper[i], chest.high),
        d = out(upper[i - 1], chest.high)
      if (f > 0) flat(a, b, c, d)
      else flat(b, a, d, c)
    }
    for (const [r, y, up] of [[lower, chest.low, 0], [upper, chest.high, 1]] as const) {
      const p = r.map((v) => out(v, y))
      for (const [a, b, c, d] of [[0, 1, 4, 5], [1, 2, 3, 4]]) {
        if ((up === 1) === f > 0) flat(p[a], p[b], p[c], p[d])
        else flat(p[b], p[a], p[d], p[c])
      }
    }
  }
  return glazed(fuse(...parts))
}
// Section over an opening, from the lip under the fascia, along the ceiling, to
// the quarter round over the shop fronts.
function profile(): [d: number, y: number][] {
  const p: [number, number][] = [
    [0, field.low + 0.01],
    [0, lip],
  ]
  const r = lip - ceiling
  for (let i = 1; i <= 7; i++) {
    const a = (i * Math.PI) / 14
    p.push([-r * (1 - Math.cos(a)), lip - r * Math.sin(a)])
  }
  const R = 0.52
  p.push([aisle + R, ceiling])
  for (let i = 1; i <= 7; i++) {
    const a = (i * Math.PI) / 14
    p.push([aisle + R * (1 - Math.sin(a)), ceiling - R * (1 - Math.cos(a))])
  }
  return p
}
function soffit() {
  const line = profile()
  const run = (from: number, to: number, l: [number, number][], color: number, lift = 0) =>
    sheet(
      l.length - 1,
      1,
      (a, b) => {
        const i = Math.round(a * (l.length - 1)),
          [d, y] = l[i]
        const [e, f] = l[Math.min(l.length - 1, i + 1)],
          [g, h] = l[Math.max(0, i - 1)]
        const n = Math.hypot(e - g, f - h) || 1
        // Raised ribs stand off along the normal, toward the visitor below.
        return [from + (to - from) * b, y + (lift * (e - g)) / n, d - (lift * (f - h)) / n] as V3
      },
      color,
    )
  const parts = [run(half, pitch - half, line, lacquer)]
  // Behind the piers the ceiling runs on unbroken.
  const rear = line.filter(([d]) => d <= -heel)
  rear.unshift([-heel, ceiling])
  parts.push(run(0, half, rear, lacquer), run(pitch - half, pitch, rear, lacquer))
  // Thirteen red lines to an opening, 31.8 cm apart.
  const ribs = line.slice(1)
  for (let i = 0; i < 13; i++) {
    const u = pitch / 2 + (i - 6) * 0.318
    parts.push(run(u - 0.013, u + 0.013, ribs, 0x86402b, 0.007))
  }
  for (const u of [0.25, 0.56]) for (const s of [0, 1]) parts.push(run((s ? pitch - u : u) - 0.012, (s ? pitch - u : u) + 0.012, rear, 0x7c3a28, 0.006))
  return glazed(fuse(...parts))
}
// Rounded dark coping, along any straight stretch one metre long.
function coping() {
  const c: [number, number][] = [[0.0, 6.9], [0.035, 6.93], [0.07, 6.99], [0.08, 7.06], [0.065, 7.13], [0.02, 7.18], [-0.35, 7.19]]
  return glazed(
    fuse(
      sheet(c.length - 1, 1, (a, b) => {
        const [d, y] = c[Math.round(a * (c.length - 1))]
        return [1 - b, y, d]
      }, 0x2a262a),
    ),
  )
}
// Ochre canvas on a roller behind the lintel, with a hem and a slack belly.
function blind() {
  return fuse(
    sheet(
      14,
      10,
      (u, v) => [
        u - 0.5,
        v - 1,
        0.02 * Math.sin(Math.PI * v) * Math.sin(Math.PI * u) + 0.006 * Math.sin(u * 40 + 3 * v) * (1 - v),
      ],
      (_, y) => (y < -0.965 ? 0xa8895a : 0xffffff),
    ),
    sheet(14, 10, (u, v) => [0.5 - u, v - 1, 0.02 * Math.sin(Math.PI * v) * Math.sin(Math.PI * u) - 0.004], 0xd9d2c0),
  )
}
function planter() {
  const { half: w, depth: d, height: h } = galerie.planter
  const ring = (s: number): [number, number][] => [
    [-w * s, 0],
    [-w * s, d * 0.42],
    [-w * 0.45 * s, d * s],
    [w * 0.45 * s, d * s],
    [w * s, d * 0.42],
    [w * s, 0],
  ]
  const cement = 0xdcd7ca
  const parts: T.BufferGeometry[] = []
  const courses: [number, number][] = [[0.985, 0], [1, 0.02], [1, h - 0.012], [0.985, h], [0.88, h], [0.87, h - 0.08]]
  for (let j = 1; j < courses.length; j++) {
    const a = ring(courses[j - 1][0]),
      b = ring(courses[j][0])
    for (let i = 1; i < 6; i++)
      parts.push(
        sheet(1, 1, (u, v) => {
          const r = v ? b : a
          const p = r[u ? i : i - 1]
          return [p[0], courses[j][1] * v + courses[j - 1][1] * (1 - v), p[1]]
        }, cement),
      )
  }
  const soil = ring(0.88)
  const g = new T.ShapeGeometry(new T.Shape(soil.map(([u, z]) => new T.Vector2(u, -z))))
  g.rotateX(-Math.PI / 2)
  g.translate(0, h - 0.07, 0)
  parts.push(painted(g, 0x3c2f22))
  return fuse(...parts)
}
// Oval leaves on thin upright stalks, with a few pale heads, as in the four
// nearest boxes in A47099. The species is not named there.
function leafy(seed: number) {
  const roll = dice(seed),
    parts: T.BufferGeometry[] = []
  const { half: w, depth } = galerie.planter
  const soil = galerie.planter.height - 0.08
  const greens = [0x7d9250, 0x94a865, 0x6b8045, 0xa6b67a]
  for (let i = 0; i < 84; i++) {
    const u = (((i * 0.7549) % 1) - 0.5) * 2 * (w - 0.13),
      // The box narrows toward the front.
      z = 0.08 + (depth - 0.17 - Math.max(0, Math.abs(u) - 0.45 * w) * 0.95) * ((i * 0.5698) % 1)
    const a = Math.atan2(z - depth * 0.4, u) + (roll() - 0.5) * 2.4
    const c = Math.cos(a),
      s = Math.sin(a)
    // Taller toward the middle and the pier, short along the front.
    const rise = (0.2 + 0.3 * roll()) * (1.12 - 0.5 * Math.abs(u)) * (1.1 - 0.35 * (z / depth)),
      lean = 0.03 + 0.1 * roll(),
      long = 0.17 + 0.13 * roll(),
      wide = long * (0.3 + 0.09 * roll()),
      pitchUp = 1.15 - 0.95 * roll(),
      fold = 0.22 + 0.2 * roll()
    const stem = (t: number): V3 => [u + c * lean * t * t, soil + rise * t, z + s * lean * t * t]
    const foot = stem(1)
    parts.push(
      sheet(3, 2, (p, q) => {
        const [x, y, d] = stem(q),
          b = p * 2 * Math.PI
        return [x + 0.0045 * Math.cos(b), y, d - 0.0045 * Math.sin(b)]
      }, 0x7f8a52),
    )
    const at = (t: number, e: number): V3 => {
      // The blade rises from its stalk, then the tip turns over.
      const turn = pitchUp - 1.15 * t,
        r = long * t * Math.cos((pitchUp + turn) / 2),
        y = long * t * Math.sin((pitchUp + turn) / 2)
      const k = Math.sin(Math.PI * Math.min(1, 0.03 + 0.97 * t) ** 0.72) ** 0.8,
        q = e * wide * k * (1 + 0.05 * Math.sin(17 * t + i))
      // Tips bend over the rim but never hang down its face.
      const X = foot[0] + c * r - s * q,
        Z = foot[2] + s * r + c * q,
        over = Math.max(0, Z - depth + 0.06, Math.abs(X) - w + 0.06)
      const Y = foot[1] + y + Math.abs(e) * fold * wide * k
      return [X, over ? Math.max(Y, soil + 0.13 + 0.25 * over) : Y, Z]
    }
    const base = new T.Color(greens[Math.floor(roll() * 4)])
    const rib = base.clone().lerp(new T.Color(0xc9d3a0), 0.45).getHex(),
      flesh = base.getHex(),
      pale = base.clone().lerp(new T.Color(0xb9c49a), 0.4).getHex()
    for (const under of [false, true])
      parts.push(sheet(4, 7, (p, q) => at(q, (p - 0.5) * 2), (x, _y, d) => {
        const off = Math.abs(-(x - foot[0]) * s + (d - foot[2]) * c)
        return under ? pale : off < 0.002 ? rib : flesh
      }, under))
  }
  // Pale heads of small round petals on their own stalks.
  for (let i = 0; i < 7; i++) {
    const u = (((i * 0.618 + 0.2) % 1) - 0.5) * 2 * (w - 0.14),
      z = 0.1 + (depth - 0.2 - Math.max(0, Math.abs(u) - 0.45 * w) * 0.95) * roll(),
      y = soil + 0.26 + 0.22 * roll()
    parts.push(sheet(3, 1, (p, q) => [u + 0.004 * Math.cos(p * 6.283), soil + (y - soil) * q, z - 0.004 * Math.sin(p * 6.283)], 0x7f8a52))
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        r = 0.013 * Math.sqrt(j),
        x = u + r * 1.5 * Math.cos(a),
        d = z + r * 1.5 * Math.sin(a),
        h = y + 0.03 - 0.5 * r
      const size = 0.017 + 0.007 * roll()
      parts.push(
        sheet(5, 2, (p, q) => [x + size * q * Math.cos(-p * 6.283), h + 0.007 * q, d + size * q * Math.sin(-p * 6.283)], (_a, b) => (b < h + 0.002 ? 0xd9c58c : 0xefe6d2)),
      )
    }
  }
  return fuse(...parts)
}

function carved(fine: boolean) {
  const k = new Carver()
  if (fine) raised(k, 0, pitch)
  else drawn(k, 0, pitch)
  return k
}
function crown(fine: boolean) {
  const k = new Carver()
  spray(k, fine)
  panel(k, fine)
  // Trellis between the spray and the fascia.
  k.board([-0.36, 4.12, 0.004], [0.36, 4.12, 0.004], [0.36, 5.1, 0.004], [-0.36, 5.1, 0.004], 'strip')
  // The face toward the shops repeats it in red. "D'un rouge éclatant."
  const from = k.size
  spray(k, false, 0xd9b26a, 0x4a2010)
  panel(k, false, 0xb23a22, 0x3a0d08)
  for (let i = from; i < k.size; i++) {
    k.p[i * 3] *= -1
    k.p[i * 3 + 2] = -heel - k.p[i * 3 + 2]
    k.n[i * 3] *= -1
    k.n[i * 3 + 2] *= -1
  }
  // Two gold squares on the ceiling, between the pier and the shops.
  for (const s of [-1, 1]) {
    const u = s * 0.34,
      d = -1.5,
      r = 0.2,
      y = ceiling - 0.012
    k.board([u - r, y, d - r], [u + r, y, d - r], [u + r, y, d + r], [u - r, y, d + r], 'square')
  }
  return k
}
// Mosaic of the aisle, four square repeats to a bay.
function mosaic() {
  const k = new Carver(),
    n: P = [0, 1, 0],
    s = pitch / 4
  for (let i = 0; i < 4; i++)
    for (let d = 0; d > aisle; d -= s) {
      const e = Math.max(aisle, d - s),
        f = (d - e) / s
      const q = (u: number, z: number, a: number, b: number) => k.vertex([u, 0.004, z], spot('mosaic', a, b), 0xffffff, 1, n)
      k.face(q(i * s, d, 0, 0), q(i * s + s, d, 1, 0), q(i * s + s, e, 1, f), q(i * s, e, 0, f))
    }
  return k.build('gallery mosaic')
}

function finish({ map, relief: slope }: Chart) {
  map.colorSpace = T.SRGBColorSpace
  for (const t of [map, slope]) {
    t.wrapS = T.RepeatWrapping
    t.anisotropy = 8
  }
  const gold = new T.MeshStandardMaterial({ map, normalMap: slope, vertexColors: true, roughness: 0.5 })
  gold.name = 'Galerie des boutiques'
  gold.customProgramCacheKey = () => 'galerie'
  // The chart's colour tells its three substances apart: black lacquer, gilding
  // and matt paint. Gilding is the only one whose blue falls well under its red.
  gold.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        float leafed=smoothstep(.72,.5,diffuseColor.b/max(.02,diffuseColor.r))*smoothstep(.36,.56,diffuseColor.g/max(.02,diffuseColor.r));
        float dark=1.-smoothstep(.045,.09,diffuseColor.r);
        metalnessFactor=.42*leafed*(1.-dark);
        roughnessFactor=mix(mix(.62,.4,leafed),.1,dark);`,
      )
  }
  return gold
}
// Blinds as drawn in the two photographs that show them, metres below the
// ceiling; the rest are inferred. Counted from the north.
const drops: Record<number, number> = { 0: 0.3, 3: 0.35, 5: 0.7, 8: 0.3, 9: 1.1, 11: 0.25, 12: 0.3, 13: 0.4, 14: 1.45, 16: 0.2, 19: 0.3 }

export function boutiques(scene: T.Scene, charts: Chart) {
  const frame = new T.Group()
  frame.name = 'Galerie des boutiques'
  frame.position.set(face, 0, first)
  frame.rotation.y = -Math.PI / 2
  const material = finish(charts)
  const rise = (i: number) => (floorAt(first + (i + 1) * pitch) - floorAt(first + i * pitch)) / pitch
  const levels = [...Array(bays + 1)].map((_, i) => floorAt(first + i * pitch))
  const floor = new T.InstancedMesh(mosaic(), material, bays)
  // Two densities. Near bays carry real relief; the drawing on it is the same.
  const near = carved(true).build('gallery fascia'),
    far = carved(false).build('gallery fascia, drawn'),
    fine = crown(true).build('gallery crown'),
    plain = crown(false).build('gallery crown, plain')
  const add = (a: T.BufferGeometry, b: T.BufferGeometry, m: T.Matrix4, reach: number, cast: boolean) => {
    const lod = new T.LOD()
    m.decompose(lod.position, lod.quaternion, lod.scale)
    for (const [g, d] of [[a, 0], [b, reach]] as const) {
      const mesh = new T.Mesh(g, material)
      mesh.receiveShadow = true
      mesh.castShadow = cast
      // A shear of one in six hundred, too fine for the LOD's own frame.
      mesh.userData.customFinish = true
      lod.addLevel(mesh, d, 0.06)
    }
    frame.add(lod)
  }
  const m = new T.Matrix4()
  for (let i = 0; i < bays; i++) {
    m.makeTranslation(i * pitch, levels[i], 0)
    m.elements[1] = rise(i)
    floor.setMatrixAt(i, m)
    add(near, far, new T.Matrix4().makeTranslation(i * pitch, levels[i], 0), 17, false)
  }
  for (let i = 0; i <= bays; i++) add(fine, plain, new T.Matrix4().makeTranslation(i * pitch, levels[i], 0), 15, true)
  floor.receiveShadow = true
  floor.userData.customFinish = true
  floor.computeBoundingSphere()
  frame.add(floor)
  // The front turns both corners. The north end is seen in A47152S.
  const returned = back - face
  for (const [name, x, turn, level] of [
    ['north', -end, -Math.PI / 2, levels[0]],
    ['south', bays * pitch + end, Math.PI / 2, levels[bays]],
  ] as const) {
    const k = new Carver(),
      flat = new Carver()
    const from = name === 'north' ? 0.9 - returned : -0.9,
      to = name === 'north' ? 0.9 : returned - 0.9
    raised(k, from, to)
    drawn(flat, from, to)
    const at = new T.Matrix4().makeRotationY(turn).setPosition(x, level, name === 'north' ? -0.9 : -0.9)
    add(k.build('gallery end ' + name), flat.build('gallery end, drawn'), at, 17, false)
  }
  // Short stretches over the end piers.
  for (const [from, to, i] of [[-end, 0, 0], [0, end, bays]] as const) {
    const k = new Carver(),
      flat = new Carver()
    raised(k, from, to)
    drawn(flat, from, to)
    add(k.build('gallery corner'), flat.build('gallery corner, drawn'), new T.Matrix4().makeTranslation(i * pitch, levels[i], 0), 17, false)
  }
  scene.add(frame)

  for (let i = 0; i <= bays; i++)
    group(face, levels[i], first + i * pitch, 90, () => {
      relief('galerie-pier', pier, 0, 0, 0, 1, 1, 1, 0xffffff)
      const z = first + i * pitch
      if (z > 128.05) {
        relief('galerie-planter', planter, 0, 0, 0.004, 1, 1, 1, 0xffffff)
        const flip = i % 2 ? -1 : 1
        relief('galerie-leaves-' + (i % 3), () => leafy(47099 + (i % 3)), 0, 0, 0, 1, 1, 1, 0xffffff, flip * 4)
      }
    })
  for (let i = 0; i < bays; i++)
    group(face, levels[i], first + i * pitch, 90, () => {
      relief('galerie-soffit', soffit, 0, 0, 0, 1, 1, 1, 0xffffff, 0, rise(i))
      relief('galerie-coping', coping, 0, 0, 0, pitch, 1, 1, 0xffffff, 0, rise(i))
      const drop = drops[i]
      if (drop) relief('galerie-blind', blind, pitch / 2, ceiling - 0.02, -0.52, pitch - 2 * half - 0.06, drop, 1, 0xcfa865)
    })
  // The mass behind: ends, rear block, roof.
  group(face, levels[0], first, 90, () => {
    const l = bays * pitch + 2 * end,
      mid = (bays * pitch) / 2,
      drop = levels[0]
    // Shops are 3.2 m deep in front of a solid rear range.
    const solid = back - face - 6.45
    box(mid, -drop, -6.45 - solid / 2, l - 0.06, 7.1, solid, 0xd8ccb4)
    box(mid, top - 0.16, -(back - face) / 2 - 0.06, l - 0.02, 0.16, back - face - 0.1, 0x8b877c)
    // Lacquered cheeks close both ends of the shops, 25 cm thick.
    for (const s of [-1, 1]) {
      const u = s < 0 ? -end + 0.13 : bays * pitch + end - 0.13,
        y = s < 0 ? 0 : levels[bays] - drop
      relief('galerie-cheek', () => glazed(fuse(slab(0, -0.85, 0, 0.25, 0.85 + field.low + 0.02, 1, lacquer))), u, y, (aisle - (back - face)) / 2, 1, 1, back - wall, 0xffffff)
      // Head of the passage between the end pier and the cheek.
      relief('galerie-head', () => glazed(fuse(slab(0, ceiling - 0.02, 0, 0.25, field.low + 0.04 - ceiling, 1, lacquer))), u, y, (aisle - heel) / 2, 1, 1, -aisle - heel, 0xffffff)
      relief('galerie-stub', () => glazed(fuse(sheet(1, 1, (a, b) => [a * 0.9, ceiling, -0.7 - (1 - b) * 2.5], lacquer))), s < 0 ? -0.9 : bays * pitch, y, 0, 1, 1, 1, 0xffffff)
      relief('galerie-coping', coping, s < 0 ? -end : bays * pitch, y, 0, end, 1, 1, 0xffffff)
      group(s < 0 ? -end : bays * pitch + end, y, 0, 0, () =>
        group(0, 0, 0, s < 0 ? -90 : 90, () =>
          relief('galerie-coping', coping, s < 0 ? -returned : 0, 0, 0, returned, 1, 1, 0xffffff),
        ),
      )
    }
  })
  cases(levels)
  fronts(levels)
  scene.add(panes(levels))
  promenade()
}
// The same pale concrete as the terrace it runs into, poured in wide bays. The
// plate shows no paving stones, only hairline joints and a long crack.
function promenade() {
  const { west, north, south } = walk,
    roll = dice(5094),
    from = west + 0.36,
    w = (face - from) / 2,
    long = pitch / 2
  for (let z = north; z < south - 0.05; z += long) {
    const b = Math.min(south, z + long),
      c = (z + b) / 2
    for (let r = 0; r < 2; r++)
      flagstone(from + (r + 0.5) * w, floorAt(c) - 0.12, c, w - 0.005, 0.12, b - z - 0.005, [0xf0e8d6, 0xece4d2, 0xf3ebda][Math.floor(roll() * 3)])
  }
  const mid = (north + south) / 2,
    l = south - north
  box((west + face) / 2 + 0.05, 0, mid, face - west - 0.1, floorAt(north) - 0.12, l, 0xb5aa97)
  for (let z = north; z < south - 0.1; z += 1.372) {
    const c = z + 0.686
    flagstone(west + 0.17, 0, c, 0.3, floorAt(c) - 0.09, 1.366, 0xc2b7a3)
    flagstone(west + 0.17, floorAt(c) - 0.09, c, 0.38, 0.095, 1.366, 0xd9cfbc)
  }
}
