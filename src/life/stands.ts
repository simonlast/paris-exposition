import { bar } from './seating.ts'
import { fuse, painted, slab } from '../southKit.ts'
import * as T from 'three'

// Pale blue-green cases with corner posts and four stub feet. A47967S.
export function crate() {
  const board = 0x9fb0b0,
    post = 0x8ea2a3
  const parts = [slab(0, 0.07, 0, 0.94, 0.88, 0.94, board), slab(0, 0.9, 0, 0.88, 0.052, 0.88, 0x3c3022)]
  for (const x of [-1, 1])
    for (const z of [-1, 1]) parts.push(slab(x * 0.455, 0, z * 0.455, 0.09, 1.01, 0.09, post))
  for (const s of [-1, 1])
    for (const y of [0.09, 0.9]) {
      parts.push(
        slab(s * 0.468, y, 0, 0.04, 0.07, 0.84, post),
        slab(0, y, s * 0.468, 0.84, 0.07, 0.04, post),
      )
    }
  return fuse(...parts)
}

// Cast stone, eight flat sides, with a plain rim. A47099.
export function trough() {
  const flat = (r0: number, r1: number, y0: number, y1: number, c: number, open = true) => {
    const g = new T.CylinderGeometry(r1, r0, y1 - y0, 8, 1, open).toNonIndexed()
    g.computeVertexNormals()
    return painted(g.rotateY(Math.PI / 8).translate(0, (y0 + y1) / 2, 0), c)
  }
  const stone = 0xd8d2c4
  const ring = new T.RingGeometry(0.435, 0.53, 8, 1).rotateX(-Math.PI / 2).rotateY(Math.PI / 8)
  return fuse(
    flat(0.515, 0.53, 0, 1, stone),
    painted(ring.translate(0, 1, 0), 0xe4dfd2),
    flat(0.435, 0.435, 0.8, 1, 0x8b8272),
    painted(
      new T.CircleGeometry(0.45, 8)
        .rotateX(-Math.PI / 2)
        .rotateY(Math.PI / 8)
        .translate(0, 0.88, 0),
      0x3a2e20,
    ),
  )
}

// Coopered tub with two hoops for the clipped standards. A45525.
export function tub() {
  const wall = (y: number) => 0.17 + y * 0.12
  const parts = [
    painted(
      new T.CylinderGeometry(wall(0.36), wall(0), 0.36, 12, 1, true).translate(0, 0.18, 0),
      0x6f7466,
    ),
    painted(new T.CircleGeometry(0.2, 12).rotateX(-Math.PI / 2).translate(0, 0.32, 0), 0x3a2e20),
  ]
  for (const y of [0.07, 0.29])
    parts.push(
      painted(
        new T.CylinderGeometry(wall(y) + 0.007, wall(y) + 0.005, 0.03, 12, 1, true).translate(0, y, 0),
        0x4b4a44,
      ),
    )
  return fuse(...parts)
}

// Refreshment and paper stands. One metre is one unit, front towards +z.
export function kiosk(w: number, d: number, h: number, dark: boolean) {
  const body = dark ? 0x5e4c39 : 0xf0ece0,
    edge = dark ? 0x46382a : 0xb58d62,
    inner = dark ? 0x3a3026 : 0xcfc6b2
  const rail = 0.05,
    counter = dark ? 0.95 : 0.98
  const parts = [
    // Panelled front and ends below the counter.
    slab(0, 0.06, d / 2 - 0.05, w, counter - 0.06, 0.05, body),
    slab(0, 0, d / 2 - 0.02, w + 0.04, 0.08, 0.05, edge),
    slab(0, counter, d / 2 + 0.03, w + 0.26, 0.045, 0.42, dark ? 0x6d5943 : 0xe6dfcd),
    slab(0, counter - 0.05, d / 2 + 0.03, w + 0.2, 0.05, 0.34, edge),
    slab(0, 0, -d / 2 + 0.03, w, h - 0.2, 0.05, inner),
    // Flat roof with a deep painted fascia.
    slab(0, h - 0.2, 0.16, w + 0.7, 0.2, d + 0.9, body),
    slab(0, h - 0.215, 0.16, w + 0.72, 0.03, d + 0.92, edge),
    slab(0, h, 0.16, w + 0.78, 0.035, d + 0.98, edge),
  ]
  for (const s of [-1, 1]) {
    parts.push(
      slab((s * w) / 2, 0.06, 0, 0.05, counter - 0.06, d - 0.06, body),
      slab((s * w) / 2, 0, d / 2 - 0.05, 0.08, h - 0.2, 0.08, edge),
      slab((s * w) / 2, 0, -d / 2 + 0.05, 0.08, h - 0.2, 0.08, edge),
    )
    for (let i = 0; i < 4; i++)
      parts.push(slab((s * w) / 2, counter + 0.2 + i * 0.22, 0, 0.035, 0.03, d - 0.1, edge))
  }
  const panels = Math.round(w / 0.55)
  for (let i = 0; i <= panels; i++)
    parts.push(
      slab((i / panels - 0.5) * (w - rail), 0.08, d / 2 - 0.018, rail, counter - 0.13, 0.022, edge),
    )
  // Shelves with boxes and bottles, small enough to read as stock.
  for (let k = 0; k < 4; k++) {
    const y = counter + 0.1 + k * 0.28
    parts.push(slab(0, y, -d / 2 + 0.17, w - 0.1, 0.022, 0.26, edge))
    for (let i = 0; i < 13; i++) {
      const roll = Math.abs(Math.sin(i * 12.9 + k * 78.2) * 43758.5) % 1
      if (roll < 0.18) continue
      const c = [0x8a4a34, 0x3f5a4c, 0xc8a25a, 0xd9d0bb, 0x3d4a66, 0x9a7a58][Math.floor(roll * 31) % 6]
      const x = ((i + 0.5) / 13 - 0.5) * (w - 0.24)
      parts.push(slab(x, y + 0.022, -d / 2 + 0.18, 0.06 + 0.08 * roll, 0.11 + 0.1 * roll, 0.09, c))
    }
  }
  return fuse(...parts)
}

// White slatted garden bench beside the Belgian portal. A47136S.
export function whiteBench() {
  const paint = 0xeeeae0
  const parts = [slab(0, 0.42, 0.02, 2.1, 0.035, 0.42, paint)]
  for (const y of [0.55, 0.68, 0.81, 0.94]) parts.push(slab(0, y, -0.2, 2.1, 0.045, 0.028, paint))
  for (let i = 0; i <= 12; i++)
    parts.push(slab((i / 12 - 0.5) * 2.04, 0.46, -0.2, 0.035, 0.5, 0.024, paint))
  for (const x of [-1, 0, 1])
    for (const z of [-0.18, 0.18]) parts.push(slab(x * 1, 0, z, 0.06, 0.42, 0.06, paint))
  return fuse(...parts)
}

export function hosepipe(path: [number, number][], ground: (x: number, z: number) => number) {
  const [ox, oz] = path[0]
  return bar(
    path.map(([x, z]) => [x - ox, ground(x, z) + 0.022, z - oz]),
    0.02,
    0xa89c8a,
    path.length * 5,
    6,
  )
}
