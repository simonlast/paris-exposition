// The curtains of the closed bridge shops, hung as real cloth. Each is gathered on its
// rod half open, drawn to its place and left to hang, so that no two folds are alike.
// They share no photograph: plain heavy cloth, as Simon asked.
//   node curtains.mjs        hangs what is not kept yet in .test/cloth, then packs all
//   node curtains.mjs 3      hangs only that one
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { fall, openness, skin, stuffs, tangles } from './drape.mjs'
import { thin } from './thin.mjs'

// Every window is hung for one opening and drawn to the size of each shop.
const wide = 1.5,
  high = 3.4
// stuff, full: metres of cloth for each metre of rod. fold: how wide a fold is on the
// rod. foot: how much shorter than the window it is cut. Its weight draws it out by a tenth of
// a metre, so that less than that lies on the sill. shut: how much of its place the cloth covers. drawn: how open it hung before.
// caught: where the hem is caught up, along it, and by how much.
const leaves = [
  { stuff: 'wool', full: 1.9, fold: 0.125, foot: 0.015, drawn: 0.55 },
  { stuff: 'cretonne', full: 2, fold: 0.105, foot: 0.12, drawn: 0.6 },
  { stuff: 'velvet', full: 1.8, fold: 0.15, foot: 0.01, drawn: 0.5 },
  { stuff: 'cotton', full: 2.1, fold: 0.11, foot: 0.03, drawn: 0.65 },
  { stuff: 'cretonne', full: 1.8, fold: 0.12, foot: 0.13, drawn: 0.45, shut: 0.93 },
  { stuff: 'wool', full: 1.7, fold: 0.14, foot: 0.11, drawn: 0.6, caught: [0.72, 0.12] },
  { stuff: 'cotton', full: 1.8, fold: 0.115, foot: 0.12, drawn: 0.5, caught: [0.2, 0.05] },
  { stuff: 'velvet', full: 1.95, fold: 0.13, foot: -0.03, drawn: 0.6, shut: 0.95 },
]
const kept = new URL('../../.test/cloth/', import.meta.url)
const mix = (a, b, t) => a + (b - a) * t
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))

function hang(k) {
  const { stuff, full, fold, foot, drawn, shut = 1, caught } = leaves[k]
  let seed = 1925 + 77 * k
  const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  // Folds on the rod, some of them half as wide again as others.
  const count = Math.round((wide * shut) / fold)
  const widths = Array.from({ length: count }, () => 0.65 + 0.7 * dice())
  const sum = widths.reduce((a, b) => a + b)
  // A row of the cloth when it covers `cover` of the rod: its points at even lengths.
  const cloth = wide * shut * full
  const row = (cover) => {
    const size = wide * cover
    const build = (deep) => {
      const line = [[0, 0]]
      let x = 0
      for (const w of widths) {
        const step = (size * w) / sum
        for (let i = 1; i <= 24; i++) {
          const t = i / 24
          // Round at the front and at the back, with steep sides.
          const lean = 0.12 * Math.min(1, deep / step) * step * Math.sin(4 * Math.PI * t)
          line.push([
            x + t * step + lean,
            (deep * (0.7 + 0.3 * w) * (1 - Math.cos(2 * Math.PI * t))) / 2,
          ])
        }
        x += step
      }
      const run = [0]
      for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])) // prettier-ignore
      return { line, run }
    }
    let [a, b] = [0, 0.4]
    for (let i = 0; i < 40; i++) {
      const c = (a + b) / 2
      if (build(c).run.at(-1) > cloth) b = c
      else a = c
    }
    const { line, run } = build(a)
    const middle = line.reduce((s, p) => s + p[1], 0) / line.length
    return (u) => {
      const l = u * run.at(-1)
      let i = 1
      while (i < run.length - 1 && run[i] < l) i++
      const t = (l - run[i - 1]) / (run[i] - run[i - 1])
      return [mix(line[i - 1][0], line[i][0], t), mix(line[i - 1][1], line[i][1], t) - middle]
    }
  }
  const [open, closed] = [row(drawn * shut), row(shut)]
  const long = high - foot - 0.045
  const nx = 2 * Math.round(cloth / 0.056),
    ny = 2 * Math.round(long / 0.06)
  const piece = {
    stuff: stuffs[stuff],
    panels: [
      {
        nx,
        ny,
        cut: (u, v) => [u * cloth, v * long],
        start: (u, v) => {
          const [x, z] = open(u)
          return [x, Math.max(-high + 0.004, -v * long), z * 0.9 + (v * long > high ? 0.05 : 0)]
        },
      },
    ],
  }
  const plane = (axis, sign, at) => (x, y, z, n) => {
    n[0] = n[1] = n[2] = 0
    n[axis] = sign
    return sign * ([x, y, z][axis] - at)
  }
  const state = fall(piece, {
    // The board behind, the frame of the window before it, the sill and the wall.
    solids: [
      plane(2, 1, -0.125),
      plane(2, -1, 0.088),
      plane(1, 1, -high),
      plane(0, 1, -0.004),
      plane(0, -1, wide + 0.03),
    ],
    hold: (_p, u, v) => {
      if (v === 0) {
        const [x, z] = closed(u)
        return [x, 0, z]
      }
      if (caught && v === 1 && Math.abs(u - caught[0]) < 0.012)
        return [closed(u)[0], -high + foot + caught[1], 0.075]
      return null
    },
    crowd: (_p, _u, v) => mix(0.55, 1, ease(v * 8)),
    stages: [
      { seconds: 3.2, sub: 14 },
      { seconds: 1.5, sub: 22 },
    ],
    seed: 25 + k,
    log: true,
  })
  const s = skin(state)
  console.log(k, tangles(s).length, 'points caught')
  const light = openness(s)
  mkdirSync(kept, { recursive: true })
  writeFileSync(
    new URL(`curtain-${k}.json`, kept),
    JSON.stringify({
      P: [...s.P].map((x) => +x.toFixed(4)),
      N: [...s.N].map((x) => +x.toFixed(3)),
      faces: s.faces,
      flat: s.flat.map(({ id, at }) => [id, ...at.map((x) => +x.toFixed(4))]),
      light: [...light].map((x) => +x.toFixed(3)),
      long,
    }),
  )
}
const only = process.argv[2]
for (let k = 0; k < leaves.length; k++)
  if (only === undefined ? !existsSync(new URL(`curtain-${k}.json`, kept)) : +only === k) hang(k)
if (only === undefined) pack()

// What the scene draws: a few thousand faces for each, most where the folds turn, with
// the smooth normals and the shade of the fine cloth.
function pack() {
  const head = [leaves.length],
    chunks = []
  for (let k = 0; k < leaves.length; k++) {
    const c = JSON.parse(readFileSync(new URL(`curtain-${k}.json`, kept)))
    // Nothing on the face of the cloth looks back into the room.
    for (let i = 0; i < c.N.length; i += 3) {
      const n = [c.N[i], c.N[i + 1], Math.max(0.05, c.N[i + 2])]
      const size = Math.hypot(...n)
      for (let q = 0; q < 3; q++) c.N[i + q] = n[q] / size
    }
    const { flat, faces } = thin({ ...c, flat: c.flat.map(([id, ...at]) => ({ id, at })) }, 5200)
    const place = Int16Array.from(flat.flatMap(({ id, at: [, down] }) => {
      const shade = mix(0.24, 1, c.light[id] ** 0.8) * mix(0.62, 1, ease(down / 0.35))
      return [...c.P.slice(3 * id, 3 * id + 3).map((x) => Math.round(x * 8192)), Math.round(shade * 32767)]
    })) // prettier-ignore
    const normal = Int8Array.from(
      flat.flatMap(({ id }) => [...c.N.slice(3 * id, 3 * id + 3), 0].map((x) => Math.round(x * 127))),
    )
    const uv = Uint16Array.from(
      flat.flatMap(({ at }) => [at[0], c.long - at[1]].map((x) => Math.round(x * 8192))),
    )
    const corners = Uint16Array.from(faces.flat())
    head.push(flat.length, corners.length)
    for (const a of [place, normal, uv, corners]) chunks.push(Buffer.from(a.buffer))
    if (corners.byteLength % 4) chunks.push(Buffer.alloc(2))
    console.log(k, flat.length, 'points', faces.length, 'faces')
  }
  const file = gzipSync(Buffer.concat([Buffer.from(Uint32Array.from(head).buffer), ...chunks]), { level: 9 }) // prettier-ignore
  writeFileSync(new URL('../../src/places/bridge/shops/curtains.bin', import.meta.url), file)
  console.log(file.length, 'bytes')
}
