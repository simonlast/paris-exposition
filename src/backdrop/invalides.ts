import { Finish, Mass } from './mass.ts'
import { forecourt } from './invalidesCourt.ts'
import { northFront } from './invalidesFront.ts'

// A45492 has the whole Hôtel far darker than the pavilions in front of it.
const stone = 0x685d4c,
  pale = 0x786d59,
  slate = 0x3a3f47,
  // Last regilded in 1869. Postcard 696 shows a dome darker than the sky in
  // every part, so the leaf is dull and the lead has weathered.
  gilt = 0x8f6f3a,
  lead = 0x4c4e4c

// Hôtel des Invalides from the esplanade. The north front, court ranges and
// church follow the published overall dimensions: a 196 m front. The dome's
// proportions were measured in A45486 and A45492, which agree within half a
// metre. The small ornament is interpretive.
// Positions follow IGN's outlines in the frame of the fair (frame.ts): the
// front at z = 744, the dome at 977, on the axis of its own gate.
// The ground climbs from the fair to the Invalides: IGN's terrain is 3.4 m
// higher at the front and 5.8 m at the dome than on the esplanade. The scene is
// level, so the building carries the difference. A45492 agrees within half a metre.
const rise = 3.4
export function invalides(m: Mass) {
  forecourt(m)
  m.at(-1.85, rise, 744.1, 180, () => northFront(m))
  m.at(-1.2, rise, 76.4, 0, () => {
    m.box(0, -rise, 733.6, 206, rise - 0.02, 130, 0xb9ae98)
    m.box(0, -rise, 830.5, 60, rise - 0.02, 64, 0xb9ae98)
    ranges(m)
  })
}

function ranges(m: Mass) {
  // Ranges around the courts and the long nave of Saint-Louis.
  for (const x of [-90.6, -38.9, 38.9, 90.6]) {
    m.box(x, 0, 741.5, 14, 17, 113, stone, Finish.facade)
    m.at(x, 0, 741.5, 90, () => m.roof(0, 17, 0, 113, 7.2, 14.6, 0, slate))
  }
  for (const z of [740, 792]) {
    m.box(0, 0, z, 192, 16, 12, stone, Finish.facade)
    m.roof(0, 16, z, 192, 6, 12.6, 4, slate)
  }
  m.box(0, 0, 834, 24, 22, 74, stone, Finish.facade)
  m.at(0, 0, 834, 90, () => m.roof(0, 22, 0, 74, 9, 25, 0, slate))
  dome(m)
}

function dome(m: Mass) {
  // Its floor is another 2.4 m up.
  m.at(0, 2.4, 901, 0, () => {
    m.box(0, -5.8, 0, 57, 5.8, 57, stone)
    // Square church, 56 m on a side, with two orders and a balustrade.
    m.box(0, 0, 0, 56, 30.5, 56, stone, Finish.facade)
    for (const y of [14.6, 29.6]) m.box(0, y, 0, 58, 1.1, 58, pale)
    m.box(0, 30.7, 0, 54, 1.4, 54, pale)
    for (const turn of [0, 90, 180, 270])
      m.at(0, 0, 0, turn, () => {
        for (const x of [-26, -21, -9.5, -6, 6, 9.5, 21, 26]) {
          m.column(x, 1, 28.7, 0.75, 13.4, pale)
          m.column(x, 16, 28.7, 0.66, 13.4, pale)
        }
        m.box(0, 30, 27.5, 23, 1, 4, pale)
        m.roof(0, 31, 27.5, 23, 5, 4, 11.4, pale, Finish.stone)
        for (const x of [-24, 24]) m.figure(x, 32, 25, 4.4, pale)
      })
    // Drum, with columns paired on the eight buttresses.
    m.turned(
      0,
      0,
      [
        [16.4, 31.5],
        [16.4, 35.2],
        [14.2, 35.4],
        [14.2, 51],
      ],
      40,
      stone,
    )
    for (let i = 0; i < 24; i++)
      m.at(0, 0, 0, i * 15 + 7.5, () => {
        const buttress = i % 3 !== 1
        m.column(0, 35.4, 15.7, 0.72, 13.4, pale)
        if (buttress) m.box(0, 35.4, 14.9, 1.7, 13.4, 1.6, stone)
      })
    for (let i = 0; i < 12; i++)
      m.at(0, 0, 0, i * 30, () => {
        m.box(0, 37.2, 14.16, 2.5, 9.2, 0.26, 0x2a2f33, Finish.window)
        m.box(0, 46.6, 14.4, 3.4, 0.6, 0.8, pale)
      })
    m.turned(
      0,
      0,
      [
        [16.6, 48.8],
        [17.5, 49.6],
        [17.6, 50.8],
        [15.6, 51],
        [15.6, 52],
        [13.5, 52.2],
        [13.5, 58.6],
        [14.7, 59.1],
        [14.8, 59.9],
        [13.5, 60.2],
      ],
      48,
      pale,
    )
    for (let i = 0; i < 12; i++)
      m.at(0, 0, 0, i * 30, () => {
        m.box(0, 53.4, 13.4, 2.1, 4.3, 0.32, 0x2a2f33, Finish.window)
        // Scrolled buttresses rise between the attic windows.
        m.at(0, 0, 0, 15, () => {
          m.box(0, 52, 14.4, 1.4, 6.7, 1.5, pale)
          m.box(0, 52, 15.6, 1.4, 3.6, 1.2, pale)
          m.turned(
            0,
            14.4,
            [
              [0.4, 59.9],
              [0.6, 60.5],
              [0.25, 61.1],
              [0.4, 61.6],
              [0, 62.6],
            ],
            8,
            pale,
          )
        })
      })
    // A tall, slightly pointed shell. Gilded ribs and trophies stand out
    // from the older, duller leaf on the lead between them.
    const radius = (t: number) => 13.4 * Math.sqrt(Math.max(0, 1 - t ** 1.8))
    const profile = Array.from({ length: 19 }, (_, i): [number, number] => {
      const t = (i / 18) * 0.965
      return [radius(t), 60.2 + 15.2 * t]
    })
    m.turned(0, 0, profile, 60, lead, Finish.lead)
    for (let i = 0; i < 12; i++)
      m.at(0, 0, 0, i * 30 + 15, () => {
        for (let j = 0; j < 17; j++) {
          const [r, y] = profile[j],
            [R, Y] = profile[j + 1]
          const w = 0.24 + r * 0.03,
            W = 0.24 + R * 0.03
          m.quad(
            [-w, y, r + 0.34],
            [w, y, r + 0.34],
            [W, Y, R + 0.34],
            [-W, Y, R + 0.34],
            gilt,
            Finish.gilt,
          )
          for (const s of [-1, 1])
            m.quad(
              [s * w, y, r + (s > 0 ? 0.34 : -0.1)],
              [s * w, y, r + (s > 0 ? -0.1 : 0.34)],
              [s * W, Y, R + (s > 0 ? -0.1 : 0.34)],
              [s * W, Y, R + (s > 0 ? 0.34 : -0.1)],
              gilt,
              Finish.gilt,
            )
        }
        m.at(0, 0, 0, 15, () => {
          // Hanging trophies: arms, a shield and a helmeted lucarne.
          for (const [j, size] of [
            [2, 2.7],
            [5, 2.6],
            [8, 2.2],
            [11, 1.7],
            [13, 1.2],
          ]) {
            const [r, y] = profile[j]
            const lean = (profile[j + 1][0] - r) / (profile[j + 1][1] - y)
            const at = (x: number, u: number, out: number): [number, number, number] => [
              x,
              y + u,
              r + lean * u + out,
            ]
            const s = size / 2
            m.quad(
              at(-s * 0.62, 0, 0.1),
              at(s * 0.62, 0, 0.1),
              at(s * 0.45, size * 0.8, 0.12),
              at(-s * 0.45, size * 0.8, 0.12),
              gilt,
              Finish.gilt,
            )
            for (const k of [-1, 1])
              m.beam(at(-k * s, 0.1, 0.12), at(k * s, size * 0.9, 0.14), 0.24, gilt, Finish.gilt)
          }
        })
      })
    // Lantern, obelisk and cross.
    m.turned(
      0,
      0,
      [
        [4.08, 74],
        [4.66, 74.66],
        [4.66, 75.5],
        [4.08, 75.88],
        [4.08, 77.67],
        [4.56, 77.95],
        [4.56, 78.42],
        [3.04, 78.61],
      ],
      24,
      gilt,
      Finish.gilt,
    )
    m.turned(
      0,
      0,
      [
        [1.9, 78.61],
        [1.9, 84.25],
      ],
      12,
      0x4a463a,
      Finish.lead,
    )
    for (let i = 0; i < 8; i++)
      m.at(0, 0, 0, i * 45, () => m.column(0, 78.61, 2.66, 0.32, 5.65, gilt, 6))
    m.turned(
      0,
      0,
      [
        [3.32, 84.25],
        [3.42, 84.9],
        [2.09, 85.32],
        [1.42, 86.81],
        [0.85, 87.81],
        [0.66, 89.3],
        [0.15, 95.94],
        [0.1, 97.93],
      ],
      12,
      gilt,
      Finish.gilt,
    )
    m.beam([-0.9, 96.85, 0], [0.9, 96.85, 0], 0.22, gilt, Finish.gilt)
  })
}
