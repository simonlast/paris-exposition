import { Shape } from 'three'
import { Finish, type Mass } from './mass.ts'
import { festoonUrn } from './festoonUrn.ts'
import { ionic, lift, middle, pale, type Point, shade, stone, sweep } from './palaisWalls.ts'
import { muses, place } from './sculpture.ts'

// The main entrance on the avenue. Every height and depth is from LiDAR, the
// groups on their stands and the arched gable from A47920, the roofs behind
// from A-144_0025. The arches, stairs and columns below are hidden in our
// photographs and follow the standing building.
const deck = lift(22.5),
  coping = lift(25.7),
  face = -41.4,
  stand = -37.3

export function porch(m: Mass) {
  m.at(0, 0, middle, 0, () => {
    // In this frame z counts from the middle of the front, south positive.
    const line: Point[] = [
      [-53, 33.4],
      [-38.8, 33.4],
      [-38.8, 31.2],
      [stand, 31.2],
      [stand, 20],
      [-38.8, 20],
      [-38.8, 17.6],
      [face, 17.6],
      [face, -17.6],
      [-38.8, -17.6],
      [-38.8, -20],
      [stand, -20],
      [stand, -31.2],
      [-38.8, -31.2],
      [-38.8, -33.4],
      [-53, -33.4],
    ]
    const open = (i: number) => i !== 7,
      all = (i: number) => i < line.length - 1
    const only = (f: (i: number) => boolean) => (i: number) => all(i) && f(i)
    sweep(
      m,
      line,
      [
        [0.7, -0.8],
        [0.7, 3.1],
        [0.5, 3.4],
        [0, 3.45],
        [0, 19.2],
      ],
      stone,
      Finish.stone,
      only(open),
    )
    sweep(
      m,
      line,
      [
        [-1, 18.9],
        [0, 18.9],
        [0, 19.6],
        [0.1, 19.65],
        [0.1, 20.2],
        [0.3, 20.4],
        [0, 20.5],
        [0, 21.7],
        [0.3, 21.95],
        [0.35, 22.5],
        [1.35, 22.6],
        [1.4, 23],
        [1.6, 23.4],
        [1.6, deck],
        [0.2, deck + 0.2],
      ],
      pale,
      Finish.stone,
      all,
    )
    // The parapet, with a hand rail on a row of low blocks.
    sweep(
      m,
      line,
      [
        [0.2, deck + 0.2],
        [0.2, deck + 0.8],
        [0.05, deck + 0.9],
        [0.05, coping - 0.5],
        [0.25, coping - 0.35],
        [0.25, coping],
        [-0.7, coping],
        [-0.7, deck],
      ],
      stone,
      Finish.stone,
      only((i) => i === 0 || i === 7 || i === 14),
    )
    for (const [a, b, c, d] of [
      [-53, -38.9, -33.3, 33.3],
      [-39, stand - 0.05, 20, 31.2],
      [-39, stand - 0.05, -31.2, -20],
    ])
      m.quad(
        [a, deck + 0.1, d],
        [b, deck + 0.1, d],
        [b, deck + 0.1, c],
        [a, deck + 0.1, c],
        0x7d7a70,
        Finish.lead,
      )
    for (let z = -16.8; z < 17; z += 0.8) m.box(face + 0.75, 22.05, z, 1, 0.45, 0.32, stone)
    arches(m)
    for (const s of [-1, 1]) stands(m, s)
    gable(m)
  })
}

function arches(m: Mass) {
  const wall = new Shape()
  wall.moveTo(-17.6, 0)
  wall.lineTo(17.6, 0)
  wall.lineTo(17.6, 19)
  wall.lineTo(-17.6, 19)
  const arch = (x: number, r: number, foot: number) => {
    const s = new Shape()
    s.moveTo(x - r, foot)
    s.lineTo(x + r, foot)
    s.lineTo(x + r, 12.4)
    s.absarc(x, 12.4, r, 0, Math.PI, false)
    s.closePath()
    return s
  }
  m.at(face, 0, 0, -90, () => {
    for (const x of [-11, 0, 11]) {
      wall.holes.push(arch(x, 3.6, 2.4))
      const ring = arch(x, 4.15, 2.4)
      ring.holes.push(arch(x, 3.6, 2.4))
      m.slab(ring, 0, 0.5, pale, Finish.stone, 18)
      m.box(x, 15.7, 0.25, 1.1, 1.8, 0.9, pale)
      m.box(x, 2.4, -4.4, 7.4, 13.8, 0.2, 0x2a2f33, Finish.window)
    }
    m.slab(wall, -0.7, 1.4, stone, Finish.stone, 18)
    m.box(0, 0, -5.6, 35, 19, 2, shade)
    // Coupled columns on tall blocks carry the entablature forward.
    for (const x of [-16.6, -15.1, -6.25, -4.75, 4.75, 6.25, 15.1, 16.6]) {
      m.box(x, 0, 0.55, 1.45, 4.6, 1.5, pale)
      ionic(m, x, 4.6, 0.55, 0.62, 14.4)
      m.box(x, 18.1, 0.55, 1.7, 0.85, 1.6, pale)
    }
    for (let i = 0; i < 12; i++) m.box(0, 0.2 * i, 7.4 - 0.55 * i, 35, 0.2, 1.4, 0xb7ab94)
  })
}

// Each stand steps up twice to a group cut in stone. Small urns flank it.
function stands(m: Mass, s: number) {
  const z = s * 25.35,
    y = lift(24.8)
  m.box(-40.4, deck, z, 6, y - deck, 10.6, stone)
  m.box(-40.4, y, z, 6.2, 0.35, 8.3, pale)
  m.box(-40.3, y + 0.35, z, 5.8, lift(28.4) - y - 0.35, 6.8, stone)
  m.box(-40.3, lift(28.4), z, 6.9, 0.45, 7.5, pale)
  m.at(-40.3, lift(28.4) + 0.45, z, -90, () => place(m, muses(), 0x988d79, Finish.stone))
  // The pier below: a sunk panel between flat columns (inferred).
  m.at(stand, 0, z, -90, () => {
    for (const e of [-1, 1]) {
      m.box(e * 4.6, 3.45, 0.1, 1.5, 14.6, 0.35, pale)
      m.box(e * 4.6, 18, 0.18, 1.9, 0.9, 0.5, pale)
      m.box(e * 3.1, 5, 0.03, 0.22, 11.6, 0.16, pale)
    }
    for (const h of [5, 16.4]) m.box(0, h, 0.05, 6.4, 0.24, 0.2, pale)
    m.box(0, 14, 0.14, 1.5, 1.9, 0.35, pale)
    m.box(0, 3.4, 0.25, 7.2, 0.5, 0.7, pale)
  })
  // A shield and its scrolls on the front of the stand.
  m.box(-37.35, y + 1, z, 0.2, 1.9, 3.4, pale)
  for (const e of [-1, 1]) {
    m.turned(
      -37.6,
      z + e * 2.9,
      [
        [0.15, y + 0.4],
        [0.45, y + 0.9],
        [0.3, y + 1.6],
        [0.5, y + 2.4],
        [0.35, y + 3.1],
      ],
      8,
      pale,
    )
    festoonUrn(m, -39.5, deck, z + e * 5.8)
  }
  // The low zinc roofs that run back from the stand to the glass.
  m.box(-47.4, deck, z, 7.6, 1.2, 5.6, stone)
  m.roof(-47.4, deck + 1.2, z, 8.2, 1.4, 6.2, 0, 0x6b6c66, Finish.lead)
  // The back of the block, over the roofs behind it.
  m.box(-52.85, 18, s * 27.6, 0.3, deck + 0.35 - 18, 11.9, stone)
  m.box(-52.85, 22.4, s * 34, 0.42, coping + 0.12 - 22.4, 2.3, stone)
}

// A great arched gable ends the short glass vault towards the avenue.
function gable(m: Mass) {
  const rise = (k: number, r: number): [number, number] => {
    const t = (k / 20) * Math.PI,
      bulge = Math.abs(Math.cos(t)) ** 0.86
    return [Math.sign(Math.cos(t)) * r * bulge, lift(23.5) + (r - 7.1) * Math.sin(t) ** 0.94]
  }
  // A bow of stone between two arcs, open below.
  const bow = (out: number, within: number) => {
    const s = new Shape()
    for (let k = 0; k <= 20; k++) {
      const [x, y] = rise(k, out)
      if (k) s.lineTo(x, y)
      else s.moveTo(x, y)
    }
    for (let k = 20; k >= 0; k--) {
      const [x, y] = rise(k, within)
      s.lineTo(x, y)
    }
    s.closePath()
    return s
  }
  m.at(-52.4, 0, 0, -90, () => {
    m.slab(bow(22.3, 20.2), -0.4, 2.2, stone)
    m.slab(bow(20.3, 18.3), -0.7, 1.4, pale)
    // Rosettes in the soffit and the mullions of the window.
    for (let k = 1; k < 20; k++) {
      const [x, y] = rise(k, 19.3)
      m.box(x, y - 0.55, 0.1, 1, 1.1, 0.35, pale)
    }
    for (let x = -15; x <= 15; x += 5) {
      const y = lift(23.5) + 11.2 * Math.sqrt(1 - (x / 18.3) ** 2)
      m.box(x, deck, -0.2, 0.5, y - deck, 0.5, stone)
    }
    m.box(0, lift(26.6), -0.15, 34, 0.4, 0.45, stone)
  })
}
