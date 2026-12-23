// The four round reliefs by Max Blondat on the halls of Sèvres: fire and water in
// the east, air and earth in the west. The wall opens like torn paper on a gold
// ground, and a child stands in the hole. Every opening is traced on A47066,
// A47087S and A47088S, turned upright. How far the bodies stand out is inferred.
import * as T from 'three'
import { ease, fuse, painted, sheet } from '../southKit.ts'
import { mix, noise } from './faience.ts'

type P2 = [number, number]
// Points in the tracings: 235.3 to a metre, from the middle of the oval.
const unit = 1 / 235.3
interface Tracing {
  mid: P2
  // The traced earth is seen from the side, so it comes out narrow.
  wide?: number
  holes: string[]
  // Bodies: from, to, and how thick.
  bodies: [number, number, number, number, number][]
  lines: string[]
}
const tracings: Record<string, Tracing> = {
  air: {
    mid: [200, 282],
    holes: [
      '100,178 103,160 118,146 135,135 150,128 153,147 165,153 178,160 186,180 183,205 172,215 165,203 158,206 150,192 141,197 133,186 120,190 106,200',
      '157,118 165,110 175,112 185,102 200,100 212,105 225,104 238,113 250,118 268,136 262,150 245,168 243,155 236,144 222,138 207,143 199,156 196,175 186,150 177,136 167,133 171,124 162,126',
      '85,306 110,300 140,290 158,288 140,315 121,343 122,355 132,359 144,353 165,336 152,368 153,380 160,385 143,392 135,403 122,421 106,402 95,380 98,355 88,328',
      '176,374 185,352 199,320 205,336 215,331 225,333 234,323 245,320 252,309 266,304 272,292 286,285 287,268 300,258 312,238 307,275 300,310 299,345 286,375 270,400 262,428 240,432 200,441 160,440 135,434 150,427 160,424 163,413 175,409 178,397 186,390 184,378',
      '228,268 262,266 279,263 277,270 250,273 226,276 206,301 212,284',
      '272,143 285,158 300,178 309,196 298,190 287,176 276,166',
    ],
    bodies: [
      [222, 163, 224, 172, 21],
      [226, 205, 205, 265, 27],
      [200, 275, 186, 300, 25],
      [184, 300, 131, 349, 14],
      [194, 306, 163, 372, 14],
      [207, 200, 180, 158, 10],
      [180, 158, 164, 138, 7],
      [240, 196, 272, 148, 11],
      [110, 225, 160, 240, 26],
      [85, 262, 175, 268, 18],
      [262, 225, 300, 215, 24],
      [215, 325, 275, 292, 11],
      [132, 420, 178, 384, 12],
    ],
    lines: [
      '208,160 211,152 219,149 230,152 237,160',
      '215,170 218,171',
      '227,170 230,171',
      '221,176 224,177',
      '192,292 194,303 190,314',
      '213,215 219,222 230,220 238,212',
      '150,232 141,222 129,224 122,235 110,232',
      '116,252 104,246 92,255',
      '160,250 150,244 142,252',
      '262,205 273,198 284,206 296,200',
      '270,232 280,226 292,232',
      '164,136 159,126',
      '166,135 165,123',
      '169,137 172,127',
    ],
  },
  fire: {
    mid: [180, 279],
    holes: [
      '140,100 150,98 165,102 180,96 205,95 220,106 236,118 231,133 218,130 205,137 193,133 184,137 171,141 158,130 152,113',
      '133,108 144,120 142,145 147,166 150,187 160,225 156,241 143,215 131,180 122,150 126,122',
      '90,138 101,133 97,152 89,180 80,207 78,190 84,165',
      '70,235 82,238 80,262 86,285 82,310 88,340 95,365 101,398 121,426 99,416 85,385 76,330 69,280',
      '240,163 258,154 268,168 262,186 266,204 252,215 262,235 271,246 280,270 283,285 290,300 285,326 274,331 270,310 262,304 264,292 252,280 250,264 240,240 226,224 215,235 206,260 200,301 194,295 200,260 210,235 224,205 233,180',
      '111,360 122,362 141,381 126,380',
    ],
    bodies: [
      [205, 163, 204, 172, 26],
      [200, 215, 190, 290, 33],
      [232, 212, 254, 142, 10],
      [178, 210, 162, 150, 11],
      [105, 175, 125, 235, 24],
      [120, 235, 150, 290, 24],
      [185, 318, 118, 352, 16],
      [195, 325, 255, 350, 17],
      [150, 345, 215, 368, 18],
      [226, 240, 245, 300, 13],
      [250, 285, 268, 345, 10],
      [130, 400, 180, 420, 24],
    ],
    lines: [
      '183,158 187,146 200,142 214,143 226,150 230,160',
      '193,170 198,171',
      '211,170 216,171',
      '200,182 205,184 211,182',
      '112,363 132,342 158,318 171,313',
      '160,322 182,336 214,334 240,344',
      '100,160 108,186 104,212 114,240',
      '118,150 126,186 138,220 146,252',
      '182,245 194,252 209,246',
      '236,250 244,272 240,300',
    ],
  },
  water: {
    mid: [230, 268],
    holes: [
      '200,58 214,60 217,82 219,104 206,94',
      '226,72 232,70 233,112 228,106',
      '237,70 250,68 251,146 243,138 238,122',
      '255,71 270,76 271,170 262,190 256,162',
      '275,78 290,85 291,190 283,180 275,170',
      '295,90 305,100 316,115 312,150 315,172 309,192 301,206 296,194',
      '149,108 160,122 167,130 178,150 176,176 181,200 200,225 196,241 175,215 170,180 160,140 147,126',
      '150,238 163,250 175,257 190,268 185,300 188,340 184,380 185,431 172,420 160,405 145,380 149,330 146,300 152,280',
      '205,274 222,275 220,312 223,350 222,446 205,440 206,400 203,350',
      '330,163 340,172 350,185 356,202 361,215 358,228 366,240 362,258 355,275 352,290 345,300 341,326 325,311 328,298 335,285 345,260 336,254 330,240 325,215 333,196',
      '300,354 318,360 336,370 331,392 325,410 311,421 304,408 298,395',
      '278,335 288,340 290,381 278,375',
    ],
    bodies: [
      [198, 150, 280, 212, 32],
      [178, 122, 200, 150, 22],
      [285, 215, 300, 232, 20],
      [158, 238, 235, 266, 12],
      [235, 266, 335, 255, 13],
      [250, 285, 258, 335, 22],
      [258, 335, 350, 372, 15],
      [120, 250, 150, 300, 20],
      [330, 330, 345, 370, 14],
      [120, 390, 160, 440, 26],
      [255, 380, 262, 420, 17],
    ],
    lines: [
      '182,124 200,150 232,180 268,204 296,222',
      '196,132 210,160 236,192',
      '214,142 230,172 262,212',
      '236,156 252,186 284,218',
      '188,146 214,172 250,206',
      '246,286 252,300 264,304',
      '205,262 226,270 240,268',
      '250,338 268,346 300,352',
      '190,118 186,126 192,130',
    ],
  },
  earth: {
    mid: [218, 290],
    wide: 1.12,
    holes: [
      '145,162 149,136 158,126 170,118 186,115 205,111 219,115 230,118 240,130 246,138 249,165 236,186 239,165 235,141 216,120 196,121 183,140 182,165 188,186 165,186 150,178',
      '117,205 135,209 150,220 164,219 176,222 181,250 175,290 171,325 160,346 145,334 139,318 130,305 129,286 124,270 128,240',
      '240,214 262,225 276,229 290,235 316,234 314,252 319,270 320,300 326,330 317,356 319,380 312,427 300,420 297,398 291,380 285,330 280,290 270,270 255,262 243,240',
      '75,226 95,214 85,240 75,252',
      '80,371 95,364 97,398 101,430 80,441 83,405',
    ],
    bodies: [
      [209, 146, 208, 160, 24],
      [209, 205, 206, 300, 27],
      [188, 210, 118, 186, 11],
      [230, 206, 302, 180, 11],
      [118, 186, 98, 180, 8],
      [302, 182, 318, 210, 9],
      [206, 310, 200, 400, 38],
      [205, 400, 235, 460, 40],
      [105, 270, 112, 350, 17],
      [112, 350, 150, 390, 24],
      [335, 260, 345, 400, 14],
    ],
    lines: [
      '188,142 194,132 208,128 222,132 230,142',
      '198,151 203,152',
      '213,151 218,152',
      '204,163 209,165 214,163',
      '125,400 140,402 160,420 180,442 195,460 206,480 215,502',
      '180,320 188,350 184,385 196,420',
      '205,330 206,372 214,410 236,450',
      '228,325 232,360 246,395',
      '196,222 204,228 214,226',
    ],
  },
}
const read = (s: string): P2[] =>
  s.split(' ').map((q) => {
    const [x, y] = q.split(',')
    return [Number(x), Number(y)]
  })

// Distance to an outline, more than nothing inside it.
function within(p: P2[], x: number, y: number) {
  let near = 1e9,
    odd = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[j],
      [bx, by] = p[i]
    const dx = bx - ax,
      dy = by - ay
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
    near = Math.min(near, Math.hypot(x - ax - t * dx, y - ay - t * dy))
    if (ay > y !== by > y && x < ax + (dx * (y - ay)) / dy) odd = !odd
  }
  return odd ? near : -near
}

// The part of a sheet where `keep` is more than nothing, cut clean along its edge.
// `wall` carries the edge back to another depth.
export function cutout(
  [u0, u1, v0, v1]: [number, number, number, number],
  step: number,
  keep: (u: number, v: number) => number,
  place: (u: number, v: number) => [number, number, number],
  paint: (u: number, v: number) => number,
  wall?: { place: (u: number, v: number) => [number, number, number]; paint: number },
) {
  const nu = Math.round((u1 - u0) / step),
    nv = Math.round((v1 - v0) / step),
    du = (u1 - u0) / nu,
    dv = (v1 - v0) / nv
  const field = new Float32Array((nu + 1) * (nv + 1))
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) field[j * (nu + 1) + i] = keep(u0 + i * du, v0 + j * dv)
  const at: number[] = [],
    tone: number[] = [],
    index: number[] = [],
    known = new Map<string, number>(),
    side: number[] = [],
    sideIndex: number[] = []
  const colour = new T.Color()
  const corner = (key: string, u: number, v: number) => {
    let k = known.get(key)
    if (k === undefined) {
      known.set(key, (k = at.length / 3))
      at.push(...place(u, v))
      colour.setHex(paint(u, v))
      tone.push(colour.r * 255 + 0.5, colour.g * 255 + 0.5, colour.b * 255 + 0.5, 255)
    }
    return k
  }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const c = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ].map(([a, b]) => ({ a, b, f: field[b * (nu + 1) + a] }))
      const ring: number[] = [],
        rims: P2[] = []
      for (let k = 0; k < 4; k++) {
        const p = c[k],
          q = c[(k + 1) % 4]
        if (p.f > 0) ring.push(corner(p.a + ',' + p.b, u0 + p.a * du, v0 + p.b * dv))
        if (p.f > 0 !== q.f > 0) {
          const t = p.f / (p.f - q.f),
            a = p.a + (q.a - p.a) * t,
            b = p.b + (q.b - p.b) * t
          const key = [Math.min(p.a, q.a), Math.min(p.b, q.b), p.a === q.a ? 'v' : 'u'].join()
          ring.push(corner(key, u0 + a * du, v0 + b * dv))
          rims.push([u0 + a * du, v0 + b * dv])
        }
      }
      for (let k = 2; k < ring.length; k++) index.push(ring[0], ring[k - 1], ring[k])
      if (wall)
        for (let k = 0; k + 1 < rims.length; k += 2) {
          const [p, q] = [rims[k], rims[k + 1]],
            n = side.length / 3
          side.push(...place(...p), ...place(...q), ...wall.place(...q), ...wall.place(...p))
          // Leaving the kept part first means the hole lies to the right.
          const out = c.find((e) => e.f <= 0)!
          const flip =
            (q[0] - p[0]) * (v0 + out.b * dv - p[1]) - (q[1] - p[1]) * (u0 + out.a * du - p[0]) > 0
          if (flip) sideIndex.push(n, n + 2, n + 1, n, n + 3, n + 2)
          else sideIndex.push(n, n + 1, n + 2, n, n + 2, n + 3)
        }
    }
  const make = (p: number[], ix: number[]) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setIndex(ix)
    g.computeVertexNormals()
    return g
  }
  const face = make(at, index)
  face.setAttribute('color', new T.BufferAttribute(new Uint8Array(tone), 4, true))
  const front = painted(face)
  return wall && side.length ? fuse(front, painted(make(side, sideIndex), wall.paint)) : front
}

// Half width and half height of the oval, up to the thin line cut round it.
export const oval = { w: 0.75, h: 1.08 }
const deep = 0.085

// Faces +z. Its middle is the origin and the wall lies at z 0.
export function blondat(name: string) {
  const { mid, wide = 1, holes, bodies, lines } = tracings[name]
  const rx = (x: number) => (x - mid[0]) * unit * wide,
    ry = (y: number) => (mid[1] - y) * unit
  const torn = holes.map((h) => read(h).map(([x, y]): P2 => [rx(x), ry(y)]))
  const limbs = bodies.map(([a, b, c, d, r]) => [rx(a), ry(b), rx(c), ry(d), r * unit])
  const drawn = lines.map((l) => read(l).map(([x, y]): P2 => [rx(x), ry(y)]))
  const edge = (x: number, y: number) => {
    const q = Math.hypot(x / oval.w, y / oval.h)
    return ((1 - q) * Math.max(q, 0.5)) / Math.max(0.5, Math.hypot(x / oval.w ** 2, y / oval.h ** 2))
  }
  const open = (x: number, y: number) => {
    let d = -1
    for (const p of torn) d = Math.max(d, within(p, x, y))
    return d
  }
  // A thin line of any drawing, as a groove.
  const groove = (x: number, y: number) => {
    let near = 1
    for (const l of drawn)
      for (let i = 1; i < l.length; i++) {
        const [ax, ay] = l[i - 1],
          dx = l[i][0] - ax,
          dy = l[i][1] - ay
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
        near = Math.min(near, Math.hypot(x - ax - t * dx, y - ay - t * dy))
      }
    return ease(0.011, 0.002, near)
  }
  const swell = (x: number, y: number) => {
    let h = 0
    for (const [ax, ay, bx, by, r] of limbs) {
      const dx = bx - ax,
        dy = by - ay
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 1e-9)))
      const d = Math.hypot(x - ax - t * dx, y - ay - t * dy) / r
      if (d < 1) h = Math.max(h, 0.5 * r * Math.sqrt(1 - d * d))
    }
    return h
  }
  // The ground between the bodies sinks a little toward each opening.
  const height = (x: number, y: number) => {
    const hole = -open(x, y),
      body = swell(x, y)
    const rim = edge(x, y)
    return (
      0.012 -
      0.014 * ease(0.014, 0.004, Math.abs(rim - 0.052)) -
      0.03 * ease(0.09, 0, hole) * (body > 0.004 ? 0.35 : 1) -
      0.016 * ease(0.02, 0, hole) +
      0.62 * body -
      0.007 * groove(x, y) +
      0.004 * (noise(x * 14 + 3, y * 14) - 0.5) * ease(0.02, 0.1, rim)
    )
  }
  const front = cutout(
    [-oval.w - 0.03, oval.w + 0.03, -oval.h - 0.03, oval.h + 0.03],
    0.0115,
    (x, y) => Math.min(edge(x, y) + 0.018, -open(x, y)),
    (x, y) => [x, y, height(x, y)],
    (x, y) =>
      mix(
        mix(0xece9e4, 0xd5d0c9, 0.55 * noise(x * 5, y * 5)),
        0x9d9382,
        0.55 * groove(x, y) +
          0.3 * ease(0.05, 0, -open(x, y)) +
          0.5 * ease(0.012, 0.003, Math.abs(edge(x, y) - 0.052)),
      ),
    { place: (x, y) => [x, y, -deep], paint: 0xb09a6c },
  )
  // Gold ground, worn and stained. Behind water it is drawn with upright reeds.
  const gold = sheet(
    40,
    56,
    (u, v) => {
      const q = (v - 0.5) * 2 * 0.99,
        y = q * 1.06,
        x = (u - 0.5) * 2 * 0.735 * Math.sqrt(1 - q * q)
      const reed = name === 'water' ? 0.008 * Math.abs(Math.sin(x * 58)) : 0
      return [x, y, -deep + 0.004 + reed + 0.008 * noise(x * 6, y * 6)]
    },
    (x, y) =>
      name === 'air' || name === 'earth'
        ? mix(0xb9a98c, 0x8f7f63, noise(x * 5 + 2, y * 5))
        : mix(0xbf9f68, 0x94754a, noise(x * 5 + 2, y * 5)),
  )
  return fuse(front, gold)
}
