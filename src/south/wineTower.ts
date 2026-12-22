// One Plumet tower. A single face and a single shaft repeat around the square.
// Heights and widths follow the joint fit; A45415 and A46215S give the parts.
import * as T from 'three'
import { box, drum, group, relief, both } from '../kit.ts'
import { fuse, painted, planting, sheet, slab, turned, type V3 } from '../southKit.ts'
import { spread } from '../signs/block.ts'
import { solid } from '../signs/solid.ts'
import { ledge } from '../gardens.ts'
import { awning } from './galleryEave.ts'
import { mix, plate, shade, sweep } from './plumet.ts'
import { columns, faceGlass, facePlants, faceShell, pane } from './towerBay.ts'
import { repeats, screen, shaft, slots, strip, s } from './towerShaft.ts'

const wall = 0xf6efe2,
  pale = 0xfaf5ea

// Avenue-side entrance: a trough canopy, tiled awning and a restaurant front.
function entrance() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const o = 12.84
  add(slab(0, 0, 10.8, 13.6, 0.12, 4.9, 0xd9cfbc))
  for (const i of both) {
    add(
      slab(i * 5.9, 0, o, 0.92, 6.9, 0.92, wall),
      slab(i * 5.9, 0, o, 1.04, 0.5, 1.04, shade(wall, 0.88)),
    )
    for (const [y, w] of [
      [6.5, 1.04],
      [7.32, 1.16],
      [6.92, 1.3],
    ])
      add(slab(i * 5.9, y, o, w, 0.2, w, pale))
    for (let k = -2; k <= 2; k++) add(slab(i * 7.2 + k * 0.29, 0.9, 12.46, 0.05, 2.85, 0.07, 0x6b5a44))
    for (const y of [0.9, 1.85, 3]) add(slab(i * 7.2, y, 12.46, 1.15, 0.06, 0.06, 0x6b5a44))
    add(
      slab(i * 7.2, 0.72, 12.5, 1.5, 0.18, 0.3, pale),
      slab(i * 7.2, 0, 12.42, 1.86, 0.5, 0.1, shade(wall, 0.86)),
    )
    add(
      slab(i * 7.2, 4.5, 12.42, 1.4, 0.8, 0.07, shade(wall, 0.94)),
      slab(i * 7.2, 5.6, 12.5, 1.9, 0.12, 0.24, pale),
    )
    // Wings return to the shafts beside each pier.
    // The gallery's walk runs on through them, framed at both ends (A46163S).
    add(
      slab(i * 7.5, 0, 11.05, 1.4, 0.12, 2.1, 0xd9cfbc),
      slab(i * 7.2, 0, 9.4, 1.8, 5.4, 1.2, wall),
      slab(i * 7.2, 0, 12.25, 1.8, 5.4, 0.3, wall),
      slab(i * 7.2, 5.4, 10.6, 1.8, 0.45, 3.6, wall),
      slab(i * 7.2, 5.85, 10.7, 2, 0.6, 4, pale),
    )
    for (const e of both) {
      const x = i * 7.2 + e * 0.92
      add(
        slab(x, 0, 9.89, 0.08, 5.52, 0.22, pale),
        slab(x, 0, 12.19, 0.08, 5.52, 0.18, pale),
        slab(x, 5.3, 11.04, 0.08, 0.22, 2.12, pale),
        slab(x - e * 0.01, 0, 9.36, 0.06, 0.5, 0.84, shade(wall, 0.86)),
      )
    }
    add(
      slab(i * 7.2, 0.9, 12.41, 1.15, 2.85, 0.04, 0x2b3434),
      slab(i * 7.2, 3.75, 12.5, 1.2, 0.16, 0.2, pale),
    )
  }
  add(
    slab(0, 5.62, 10.45, 11, 0.22, 4, 0xe5dcc8),
    slab(0, 5.84, 12.15, 10.9, 0.55, 0.7, pale),
    slab(0, 6.3, 12.15, 11, 0.12, 0.84, pale),
  )
  for (let i = -5; i <= 5; i++) add(slab(i, 5.45, 12.4, 0.2, 0.3, 0.5, wall))
  // Shop wall, three wide bays under a brown signboard. A46215S reads the
  // two outer names and most of RESTAURANT. The word below it starts with G and
  // seems to end in LL, so GRILL is inferred.
  add(slab(0, 0, 8.75, 10.9, 5.7, 0.3, 0xd6c8ae), slab(0, 4.62, 8.93, 10.6, 0.62, 0.06, 0xe2d6bd))
  for (const x of columns.concat([-5.3, 5.3])) add(slab(x, 0.1, 9, 0.3, 4.6, 0.26, 0xb4a184))
  for (const c of [-2.774, 0, 2.774]) {
    add(slab(c, 0.12, 8.94, 2.4, 0.7, 0.1, 0x7e6c52), slab(c, 3.3, 8.98, 2.4, 0.1, 0.08, 0x54452f))
    for (let k = -1; k <= 1; k++) add(slab(c + k * 0.8, 0.8, 8.98, 0.07, 3.75, 0.08, 0x54452f))
  }
  add(slab(0, 3.95, 9.1, 10.4, 1.25, 0.1, 0x8c775a))
  const names: [string, number, number, number, number][] = [
    ['CHAMPAGNE', -2.78, 4.25, 2.5, 0.41],
    ['RESTAURANT', 0, 4.7, 2.42, 0.27],
    ['GRILL', 0, 4.08, 2.42, 0.25],
    ['ALSACE', 2.76, 4.25, 2.1, 0.41],
  ]
  for (const [t, x, y, w, h] of names)
    add(painted(solid(spread(t, x, y, w, h, h * 0.21), 9.1, 9.156), 0x1b1511))
  return fuse(...parts)
}
// Timber balustrade of the avenue terrace in A46215S.
function terrace() {
  const wood = 0x8a7a63,
    parts: T.BufferGeometry[] = []
  for (const y of [23.46, 24.02]) parts.push(slab(0, y, 9.46, 8.6, 0.09, 0.12, wood))
  for (const x of [-4.25, ...columns.slice(1, 3), 4.25])
    parts.push(slab(x, 23.4, 9.46, 0.18, 0.92, 0.2, wood))
  for (let i = 0; i < 44; i++)
    parts.push(slab((i - 21.5) * 0.19, 23.5, 9.42, 0.035, 0.52, 0.03, 0x4a4032))
  return fuse(...parts)
}
// The free fronts: three doors under a planted cornice. Only the wall's outline
// shows in the plates, so the joinery follows the avenue front.
function service() {
  const parts: T.BufferGeometry[] = []
  const add = (...q: T.BufferGeometry[]) => parts.push(...q)
  const z = 8.45
  add(slab(0, 0, 8.05, 10.6, 5.9, 0.8, wall))
  // The plinth stops at the doors. Drawn through, it lay in the plane of the leaves.
  for (const [a, b] of [
    [-5.38, -3.774],
    [-1.774, -1],
    [1, 1.774],
    [3.774, 5.38],
  ])
    add(slab((a + b) / 2, 0, 8.1, b - a, 0.7, 0.86, shade(wall, 0.86)))
  const prof: [number, number][] = [
    [0, 5.5],
    [0.1, 5.56],
    [0.14, 5.7],
    [0.5, 5.86],
    [0.5, 6.02],
    [0.44, 6.08],
    [0.44, 6.46],
    [0.5, 6.46],
    [0.5, 6.54],
    [0.3, 6.54],
  ]
  add(...sweep(5.32, z, 7.7, 0.3, prof, pale, 4), plate(5.3, z + 0.4, 7.7, 0.3, 6.48, true, 0x5f5039))
  for (const x of [-2.774, 0, 2.774]) {
    add(
      slab(x, 0.1, z + 0.01, 1.7, 3.7, 0.04, 0x222b2b),
      slab(x, 0.02, z + 0.25, 2.3, 0.12, 0.6, 0xc4b9a6),
    )
    for (const i of both) {
      for (let k = 0; k < 3; k++)
        add(slab(x + i * (0.9 + 0.11 * k), 0, z + 0.12 - k * 0.04, 0.11, 3.95 + 0.11 * k, 0.24, pale))
      // Leaves with kick panels, rails and a bronze pull.
      add(
        slab(x + i * 0.42, 0.14, z + 0.05, 0.8, 0.85, 0.06, 0x5d4b38),
        slab(x + i * 0.42, 0.26, z + 0.09, 0.56, 0.6, 0.03, 0x6d5943),
      )
      for (const u of [0.06, 0.42, 0.79]) add(slab(x + i * u, 0.14, z + 0.06, 0.06, 2.8, 0.07, 0x5d4b38))
      add(slab(x + i * 0.12, 1.15, z + 0.13, 0.03, 0.4, 0.04, 0xb09058))
    }
    add(
      slab(x, 2.9, z + 0.07, 1.7, 0.1, 0.1, 0x5d4b38),
      slab(x, 1.9, z + 0.05, 1.7, 0.05, 0.06, 0x5d4b38),
    )
    for (let k = -3; k <= 3; k++) add(slab(x + k * 0.24, 3, z + 0.05, 0.03, 0.8, 0.04, 0x8a7450))
    for (let k = 0; k < 3; k++)
      add(slab(x, 3.8 + 0.11 * k, z + 0.12 - k * 0.04, 1.9 + 0.22 * k, 0.11, 0.24, pale))
    add(slab(x, 4.28, z + 0.2, 2.5, 0.12, 0.44, pale))
  }
  for (const x of [-4.95, -1.387, 1.387, 4.95]) {
    add(slab(x, 0.7, z + 0.03, 0.34, 4.8, 0.08, pale), slab(x, 5.1, z + 0.06, 0.44, 0.34, 0.14, pale))
    add(
      slab(x, 3.2, z + 0.16, 0.12, 0.3, 0.2, 0x4c4a40),
      turned(
        [
          [0, 3.44],
          [0.11, 3.5],
          [0.14, 3.64],
          [0.1, 3.8],
          [0, 3.84],
        ],
        10,
        0xf4ead0,
      ).translate(x, 0, z + 0.26),
    )
  }
  return fuse(...parts)
}
function entranceGlass() {
  const q = fuse(
    ...[-2.774, 0, 2.774].map((c) =>
      pane(
        c,
        0.82,
        8.92,
        2.4,
        3.75,
        (u, v) => mix(0x1d2423, 0x5a5b4d, 0.8 * v * v + 0.2 * Math.abs(u - 0.5)),
        4,
        5,
      ),
    ),
  )
  q.name = 'glazed entrance'
  return q
}

// Faces are numbered by the bearing they look toward: 0 south, 90 west in kit terms.
export function wineTower(avenue: number, gallery: number) {
  box(0, 0, 0, 15.2, 6.2, 15.2, wall)
  box(0, 6, 0, 13.9, 16.8, 13.9, wall)
  box(0, 22.8, 0, 15.7, 2.5, 15.7, wall)
  box(0, 25.3, 0, 16, 0.18, 16, 0xb8ad9a)
  box(0, 25.42, 0, 6.4, 0.6, 6.4, wall)
  box(0, 26, 0, 7.4, 0.16, 7.4, pale)
  for (const a of [0, 90, 180, 270])
    group(0, 0, 0, a, () => {
      relief('tower-face', faceShell, 0, 0, 0, 1, 1, 1, 0xffffff)
      relief('tower-glass', faceGlass, 0, 0, 0, 1, 1, 1, 0xffffff)
      relief('tower-shaft', shaft, s, 0, s, 1, 1, 1, 0xffffff)
      group(s + strip, 0, s + strip, -45, () => {
        for (const [y, Y] of slots) {
          const n = repeats(Y - y)
          relief(
            'tower-screen-' + n,
            () => screen(n),
            0,
            y,
            -0.21,
            1,
            (Y - y) / (n * 0.46 + 0.08),
            1,
            0xffffff,
          )
        }
      })
      facePlants(a === avenue)
      if (a === avenue) relief('tower-terrace', terrace, 0, 0, 0, 1, 1, 1, 0xffffff)
      if (a === avenue) {
        relief('tower-entrance', entrance, 0, 0, 0, 1, 1, 1, 0xffffff)
        relief('tower-entrance-glass', entranceGlass, 0, 0, 0, 1, 1, 1, 0xffffff)
        relief('gallery-awning-' + (avenue === 90 ? 'east' : 'west'), () => awning(1, avenue === 90), 0, 0, 12.84, 10.7 / 6.36, 1, 1, 0xffffff)
        // Dark, low and trailing, with hardly a flower. A45486.
        ledge(0, 6.42, 12.4, 10.6, { depth: 0.3, rise: 0.4, drop: 0.7, flowers: 'salmon', bloom: 0.06 })
        for (const i of both) {
          ledge(i * 7.2, 6.45, 12.5, 1.8, {
            depth: 0.3,
            rise: 0.35,
            drop: 0.4,
            flowers: 'salmon',
            bloom: 0.06,
          })
          planting('ball', i * 5.9, 7.12, 12.84, 1.2, 1.45, 1.2)
        }
      } else if (a !== gallery) {
        relief('tower-service', service, 0, 0, 0, 1, 1, 1, 0xffffff)
        ledge(0, 6.5, 8.75, 10, { depth: 0.3, rise: 0.4, drop: 0.45, flowers: 'pale', bloom: 0.3 })
      }
    })
  drum(0, 26.24, 0, 0.6, 0.5, pale, 8, 0.6)
}
