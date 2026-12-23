// The eave of the French gallery, one bay of 6.36 m. Every edge was read in A46158S
// from below and in A45594S along the row, and each pair of lines crosses at one
// height and reach. It is 0.4 m higher than the western eave and of another make: a
// beam pierced right through, a level orange soffit, a row of small blocks, a plain
// brown board, white balls at the ends of the tiles, and a white planted trough.
// The post line is z = 0 and the avenue +z.
import * as T from 'three'
import { grow } from '../bedding.ts'
import { both } from '../kit.ts'
import { dice, fuse, painted, sheet, slab, type V3 } from '../southKit.ts'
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
  // Orange soffit, nearly level, with a thin fillet along its outer edge.
  strip(half, soffit.y - 0.015, soffit.out, soffit.y, (x, _y, z) =>
    mix(0xa5682f, 0x80491d, cloud(x * 1.3, z * 7) * 0.7 + 0.3 * cloud(x * 9, z * 21)), 30)
  add(slab(0, soffit.y - 0.012, soffit.out + 0.012, L, 0.04, 0.024, 0x7d6450))
  // The dark hollow behind the board, with 15 blocks to a bay.
  strip(soffit.out, soffit.y + 0.03, fascia.out - 0.02, soffit.y + 0.03, 0x2f2620)
  const m = Math.max(1, Math.round(15 * part))
  for (let i = 0; i < m; i++)
    add(slab((i - (m - 1) / 2) * (L / m), soffit.y - 0.02, (soffit.out + fascia.out) / 2, 0.085, 0.07, fascia.out - soffit.out, 0x7b6350))
  // One plain board, a little weathered, under a thin dark lip.
  const wood = (x: number, y: number, z: number) =>
    mix(0x8d6b52, 0x745542, cloud(x * 0.9 + z, y * 13) * 0.75 + 0.25 * cloud(x * 14, y * 40))
  add(slab(0, fascia.foot, fascia.out, L, fascia.top - fascia.foot, 0.03, wood))
  strip(fascia.out, fascia.top, fascia.balls - 0.02, fascia.top - 0.012, (x, y, z) => shade(wood(x, y, z), 0.8))
  add(slab(0, fascia.top - 0.014, fascia.balls - 0.02, L, 0.02, 0.016, 0x4a372c))
  // Round tiles run down to the edge, 30 to a bay, each closed by a white ball.
  const k = Math.max(1, Math.round(30 * part)),
    step = L / k
  for (let i = 0; i < k; i++) {
    const x = (i - (k - 1) / 2) * step,
      t = cloud(i * 3.7, 5)
    add(
      painted(new T.SphereGeometry(0.046, 10, 7).translate(x, fascia.top + 0.004 * (t - 0.5), fascia.balls), (_x, y) =>
        mix(0xd4d0c9, 0xf7f5f0, Math.min(1, Math.max(0, (y - fascia.top + 0.046) / 0.07))),
      ),
      sheet(
        5,
        1,
        (u, v): V3 => {
          const a = Math.PI * (1 - u)
          return [x + 0.044 * Math.cos(a), fascia.top + 0.035 * Math.sin(a) + (roof - fascia.top) * v, fascia.balls - 0.02 - (fascia.balls - trough.out) * v]
        },
        mix(0xe5e0d9, 0xc6baa6, t),
      ),
    )
  }
  strip(fascia.balls - 0.03, fascia.top, trough.out - 0.01, roof - 0.01, 0x9a8d7b)
  // The trough: rendered walls, a moulding below the rim, earth inside.
  const cast = (x: number, y: number, z: number) =>
    mix(0xf3f0eb, 0xd3c9b8, 0.5 * cloud(x * 1.6 + z, y * 2.5) * cloud(x * 6, y * 0.8) + 0.18 * cloud(x * 21, y * 17))
  const foot2 = trough.foot
  // It rests on three blocks to a bay, and light comes through between them. A47960S.
  const blocks = Math.max(1, Math.round(3 * part))
  for (let i = 0; i < blocks; i++)
    add(slab((i / blocks - 0.5) * L + 0.13, roof, trough.out - trough.deep / 2, 0.26, foot2 - roof, trough.deep, cast))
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

// What grew in the trough in A46158S, on 31 August: small sprigs with a few rose, white
// and yellow flowers, a hand or two high, with the sky between them, and short trails
// over the rim here and there. In June (A45557S, A45594S, A45595S) hardly one showed,
// so the thin stretches of the later plate are followed all along.
export function eastPlanting(seed: number, L = pitch) {
  const roll = dice(seed * 97 + 13),
    jog = (k: number) => k * (roll() - 0.5),
    middle = trough.out - trough.deep / 2
  const thick = (x: number) => 0.35 + 0.9 * cloud(seed * 5.1 + x * 0.8, 3.3)
  const row = (n: number, make: (x: number, s: number) => { y: number; z: number; size: number; height: number; lean: number; colour?: number }) =>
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
  grow('foliage', row(Math.round(40 * share), upright(1.15, 0.36)).map(({ colour: _, ...q }) => q))
  const hang = (x: number, s: number) => {
    const size = (0.32 + 0.36 * roll()) * (0.55 + 0.8 * s * cloud(x * 2.3 + seed, 9))
    return { y: trough.top - 0.03, z: trough.out + 0.01, size, height: size * 1.4, lean: 1.5 }
  }
  grow('trailer', row(Math.round(16 * share), hang))
  grow('ivyGeranium', row(Math.round(4 * share), hang))
}
