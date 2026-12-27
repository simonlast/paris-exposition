// The eave of the French gallery, one bay of 6.36 m. Every edge was read in A46158S
// from below and in A45594S along the row, and each pair of lines crosses at one
// height and reach. It is 0.4 m higher than the western eave and of another make: a
// beam pierced right through, a level orange soffit, a row of small blocks, a plain
// pale board under a small cornice, a string of electric lamps, and a white planted trough.
// The post line is z = 0 and the avenue +z.
import * as T from 'three'
import { grow } from '../../plants/bedding.ts'
import { both } from '../../kit/kit.ts'
import { dice, fuse, painted, sheet, slab, type V3 } from '../../kit/southKit.ts'
import { cloud, mix, shade } from './plumet.ts'
import { east, pitch } from './towerSites.ts'

const { beam, soffit, fascia, trough, roof } = east.eave
const iron = 0x57504a

// One pierced web, 14 tall openings to a bay with curved triangles between them.
function web(L: number, n: number) {
  const s = new T.Shape(),
    h = beam.top - beam.foot,
    w = (L - 0.36 * Math.min(1, (2 * L) / pitch)) / n,
    y = h / 2 + 0.012,
    q = (h - 0.09) / 0.41
  s.moveTo(-L / 2, 0)
  s.lineTo(L / 2, 0)
  s.lineTo(L / 2, h)
  s.lineTo(-L / 2, h)
  s.closePath()
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w
    const oval = new T.Path()
    oval.moveTo(x - 0.06, y - 0.205 * q)
    oval.lineTo(x + 0.06, y - 0.205 * q)
    oval.quadraticCurveTo(x + 0.145, y - 0.11 * q, x + 0.15, y)
    oval.quadraticCurveTo(x + 0.145, y + 0.11 * q, x + 0.06, y + 0.205 * q)
    oval.lineTo(x - 0.06, y + 0.205 * q)
    oval.quadraticCurveTo(x - 0.145, y + 0.11 * q, x - 0.15, y)
    oval.quadraticCurveTo(x - 0.145, y - 0.11 * q, x - 0.06, y - 0.205 * q)
    s.holes.push(oval)
    if (!i) continue
    for (const j of both) {
      const tip = new T.Path(),
        c = x - w / 2
      tip.moveTo(c - 0.105, y + j * 0.21 * q)
      tip.lineTo(c + 0.105, y + j * 0.21 * q)
      tip.quadraticCurveTo(c + 0.035, y + j * 0.15 * q, c, y + j * 0.065 * q)
      tip.quadraticCurveTo(c - 0.035, y + j * 0.15 * q, c - 0.105, y + j * 0.21 * q)
      s.holes.push(tip)
    }
  }
  const tone = (x: number, Y: number) => shade(iron, 0.86 + 0.28 * cloud(x * 3, Y * 7))
  return () =>
    painted(new T.ExtrudeGeometry(s, { depth: 0.04, curveSegments: 4, bevelEnabled: false }), tone)
}

export function eastEave(part = 1) {
  const L = pitch * part,
    n = Math.max(1, Math.round(14 * part)),
    parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const { foot, top, half } = beam
  // Two webs on a common sill and head, open between them.
  const cut = web(L, n)
  add(cut().translate(0, foot, half - 0.04), cut().translate(0, foot, -half))
  add(slab(0, foot - 0.002, 0, L, 0.045, 2 * half, shade(iron, 0.92)))
  add(slab(0, top - 0.02, 0, L, 0.05, 2 * half + 0.03, shade(iron, 0.7)))
  for (const i of both)
    add(slab(i * (L / 2 - 0.09), foot, 0, 0.18, top - foot, 2 * half + 0.012, shade(iron, 1.1)))
  const strip = (
    o: number,
    y: number,
    O: number,
    Y: number,
    paint: number | ((x: number, y: number, z: number) => number),
    n = 1,
  ) => add(sheet(n, 1, (u, v): V3 => [(u - 0.5) * L, y + (Y - y) * v, o + (O - o) * v], paint))
  // Orange soffit up to a plain brown board, whose outer edge has a thin pale fillet.
  const { board } = east.eave
  strip(
    half,
    soffit.y + 0.015,
    board,
    soffit.y + 0.03,
    (x, _y, z) => mix(0xab8258, 0x88623d, cloud(x * 1.3, z * 7) * 0.7 + 0.3 * cloud(x * 9, z * 21)),
    30,
  )
  const plank = (x: number, _y: number, z: number) => mix(0x8b7764, 0x705d4c, cloud(x * 1.1, z * 11))
  add(slab(0, soffit.y + 0.002, (board + soffit.out) / 2, L, 0.03, soffit.out - board, plank))
  add(slab(0, soffit.y - 0.004, soffit.out + 0.004, L, 0.012, 0.012, 0xb3a084))
  // The dark hollow behind the edge board, crossed by 15 ribs to a bay. Each has a small
  // foot near the board, and only the foot catches the light: the studs of A45594S.
  strip(soffit.out - 0.01, soffit.y + 0.01, soffit.out - 0.01, soffit.y + 0.1, 0x3a3027)
  strip(soffit.out - 0.01, soffit.y + 0.1, fascia.out - 0.02, soffit.y + 0.1, 0x2f2620)
  const m = Math.max(1, Math.round(15 * part))
  for (let i = 0; i < m; i++) {
    const x = (i - (m - 1) / 2) * (L / m)
    add(
      slab(
        x,
        soffit.y + 0.055,
        (soffit.out + fascia.out) / 2 - 0.013,
        0.085,
        0.05,
        fascia.out - soffit.out - 0.025,
        0x4a3b30,
      ),
    )
    add(slab(x, soffit.y + 0.022, 0.71, 0.085, 0.034, 0.066, 0xcbb497))
  }
  // One plain pale board, a little weathered. Two fillets and a small cornice crown it.
  const wood = (x: number, y: number, z: number) =>
    mix(0xab9580, 0x8f7a66, cloud(x * 0.9 + z, y * 13) * 0.75 + 0.25 * cloud(x * 14, y * 40))
  const brown = (x: number, y: number, z: number) => shade(wood(x, y, z), 0.72)
  const { top: high, out } = fascia
  add(slab(0, fascia.foot, out - 0.015, L, high - fascia.foot, 0.03, wood))
  add(slab(0, high - 0.046, out + 0.004, L, 0.014, 0.012, brown))
  add(slab(0, high - 0.022, out + 0.008, L, 0.022, 0.024, brown))
  // Its face leans back a little. The lamps stand out from it.
  const crown = fascia.crown
  strip(out, high, crown.out, high, brown)
  strip(crown.out, high, crown.out, high + 0.012, brown)
  strip(crown.out, high + 0.012, crown.back, crown.top, (x, y, z) =>
    mix(0xbfb09c, 0xa3937f, cloud(x * 1.7 + z, y * 9)),
  )
  // Over the porch the roof can't be seen in any plate. It is a plain sheet (inferred).
  strip(crown.back, crown.top, trough.out - 0.01, roof - 0.01, 0x7d6e5e)
  // The trough: rendered walls, a moulding below the rim, earth inside.
  const cast = (x: number, y: number, z: number) =>
    mix(
      0xf3f0eb,
      0xd3c9b8,
      0.5 * cloud(x * 1.6 + z, y * 2.5) * cloud(x * 6, y * 0.8) + 0.18 * cloud(x * 21, y * 17),
    )
  const foot2 = trough.foot
  // It rests on three blocks to a bay, and light comes through between them. A47960S.
  const blocks = Math.max(1, Math.round(3 * part))
  for (let i = 0; i < blocks; i++)
    add(
      slab(
        (i / blocks - 0.5) * L + 0.13,
        roof,
        trough.out - trough.deep / 2,
        0.26,
        foot2 - roof,
        trough.deep,
        cast,
      ),
    )
  for (const [z, thick] of [
    [trough.out - 0.03, 0.06],
    [trough.out - trough.deep, 0.06],
  ])
    add(slab(0, foot2, z, L, trough.top - foot2, thick, cast))
  add(slab(0, trough.top - 0.05, trough.out - 0.015, L, 0.05, 0.1, cast))
  add(slab(0, trough.top - 0.15, trough.out + 0.004, L, 0.022, 0.03, cast))
  add(slab(0, foot2, trough.out - trough.deep / 2, L, 0.05, trough.deep, 0xa79c8b))
  add(slab(0, trough.top - 0.07, trough.out - trough.deep / 2, L, 0.02, trough.deep - 0.1, 0x54442f))
  return fuse(...parts)
}

// Thirty frosted electric lamps to a bay, each in a dark socket and pointing at the
// avenue. A46158S shows the necks, and in A45557S the sky shines through the glass.
export function eastLamps(part = 1) {
  const L = pitch * part,
    k = Math.max(1, Math.round(30 * part)),
    { lamp } = east.eave
  const glass = new T.LatheGeometry(
    [
      [0.011, 0],
      [0.013, 0.012],
      [0.021, 0.027],
      [0.027, 0.045],
      [0.0255, 0.061],
      [0.0155, 0.074],
      [0, 0.078],
    ].map(([r, y]) => new T.Vector2(r, y)),
    10,
  ).rotateX(Math.PI / 2)
  const socket = new T.CylinderGeometry(0.013, 0.016, 0.07, 8, 1, true).rotateX(Math.PI / 2)
  const parts = Array.from({ length: k }, (_, i) => {
    // No two hang quite alike.
    const x = ((i + 0.5) / k - 0.5) * L,
      sway = 0.14 * (cloud(i * 3.7, 5) - 0.5),
      dip = 0.18 * (cloud(i * 2.9, 11) - 0.5)
    const place = (g: T.BufferGeometry, z: number) =>
      g.clone().translate(0, 0, z).rotateX(dip).rotateY(sway).translate(x, lamp.y, lamp.foot)
    return [painted(place(socket, 0.025), 0x3d342c), painted(place(glass, 0.056), 0xe9e6dc)]
  })
  const g = fuse(...parts.flat())
  // Smooth glass. A shadow this small would be a single square of the sun's map.
  g.name = 'glazed lamps fine'
  return g
}

// What grew in the trough in A46158S, on 31 August: small sprigs with a few rose, white
// and yellow flowers, a hand or two high, with the sky between them, and short trails
// over the rim here and there. In June (A45557S, A45594S, A45595S) hardly one showed,
// so the thin stretches of the later plate are followed all along.
export function eastPlanting(seed: number, L = pitch) {
  const roll = dice(seed * 97 + 13),
    jog = (k: number) => k * (roll() - 0.5),
    middle = trough.out - trough.deep / 2
  const thick = (x: number) => 0.35 + 0.9 * cloud(seed * 5.1 + x * 0.8, 3.3)
  const row = (
    n: number,
    make: (
      x: number,
      s: number,
    ) => { y: number; z: number; size: number; height: number; lean: number; colour?: number },
  ) =>
    Array.from({ length: Math.max(1, n) }, (_, k) => {
      const x = ((k + 0.5 + jog(0.9)) / n - 0.5) * L
      const { y, z, size, height, lean, colour } = make(x, thick(x))
      return {
        x,
        y,
        z,
        size,
        height,
        turn: 6.3 * roll(),
        tilt: new T.Vector3(jog(0.7), 1, lean + jog(0.4)).normalize(),
        ...(colour === undefined ? {} : { colour }),
      }
    })
  const tones = [0xecc9c4, 0xf0ece7, 0xe0a9a6, 0xf1e6cf, 0xe6d08f]
  const share = L / pitch
  const upright = (tall: number, big: number) => (_x: number, s: number) => {
    const size = big * (0.85 + 0.6 * roll()) * (0.7 + 0.45 * s)
    return {
      y: trough.top - 0.06,
      z: middle + jog(trough.deep - 0.16),
      size,
      height: size * tall * (0.8 + 0.6 * roll()),
      lean: 0.25,
      colour: tones[Math.floor(roll() * tones.length)],
    }
  }
  grow('petunia', row(Math.round(11 * share), upright(1.1, 0.34)))
  grow('phlox', row(Math.round(15 * share), upright(1.3, 0.36)))
  grow(
    'foliage',
    row(Math.round(40 * share), upright(1.15, 0.36)).map(({ colour: _, ...q }) => q),
  )
  const hang = (x: number, s: number) => {
    const size = (0.32 + 0.36 * roll()) * (0.55 + 0.8 * s * cloud(x * 2.3 + seed, 9))
    return { y: trough.top - 0.03, z: trough.out + 0.01, size, height: size * 1.4, lean: 1.5 }
  }
  grow('trailer', row(Math.round(16 * share), hang))
  grow('ivyGeranium', row(Math.round(4 * share), hang))
}
