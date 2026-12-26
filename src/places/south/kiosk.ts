// Refreshment stand with a hipped tile roof beside the Studium Louvre, the lamp
// masts behind it, and the garland between the iron gateways. Placed where the
// sight lines of A45560S and A47963 cross. The bottles, the shelves and the far
// sides are inferred.
import * as T from 'three'
import { both, group, relief } from '../../kit/kit.ts'
import { dice, fuse, painted, sheet, slab, turned, type V3 } from '../../kit/southKit.ts'
import { bar } from './diamantaires.ts'
import { mix } from './plumet.ts'
import { gates } from './ironGateSites.ts'
import { tiledFace, type Edge } from './roofTiles.ts'
import { kiosk } from './kioskSites.ts'

const wood = 0x9a6843,
  deep = 0x744c36,
  worn = 0xb48458
const { half, eave, peak, post } = kiosk

function roof() {
  const parts: T.BufferGeometry[] = []
  const pale = [0xd8d4c8, 0xcfcabd, 0xe0dccf, 0xc6c2b6, 0xdad3c2]
  const corner = (k: number): V3 => {
    const a = Math.PI / 4 + (k * Math.PI) / 2
    return [Math.SQRT2 * half * Math.sin(a), eave, Math.SQRT2 * half * Math.cos(a)]
  }
  // The slope hangs a little, so its foot flattens.
  const hip = (k: number): Edge =>
    Array.from({ length: 7 }, (_, i) => {
      const t = i / 6,
        c = corner(k)
      return [c[0] * (1 - t), eave + (peak - eave) * (t - 0.09 * Math.sin(Math.PI * t)), c[2] * (1 - t)]
    })
  for (let k = 0; k < 4; k++) {
    parts.push(
      tiledFace(
        hip(k + 3),
        hip(k),
        (_q, _r, _c, roll) => pale[Math.floor(roll * pale.length)],
        60 + k,
        0.115,
        0.17,
      ),
    )
    const e = hip(k)
    for (let i = 1; i < e.length; i++) parts.push(bar(e[i - 1], e[i], 0.075, 0xd9d5c9, 0.07))
    // Rafter feet and a fascia under the tiles.
    const [a, b] = [corner(k + 3), corner(k)]
    parts.push(
      bar(
        [a[0] * 0.97, eave - 0.05, a[2] * 0.97],
        [b[0] * 0.97, eave - 0.05, b[2] * 0.97],
        0.03,
        deep,
        0.09,
      ),
    )
  }
  parts.push(
    turned(
      [
        [0.09, peak - 0.06],
        [0.1, peak],
        [0.04, peak + 0.07],
        [0.07, peak + 0.15],
        [0.05, peak + 0.22],
        [0.008, peak + 0.3],
        [0, peak + 0.42],
      ],
      14,
      0xc9c4b6,
    ),
  )
  parts.push(
    painted(
      new T.BoxGeometry(2 * half - 0.2, 0.03, 2 * half - 0.2).translate(0, eave - 0.02, 0),
      0x8a6a50,
    ),
  )
  return fuse(...parts)
}
function body() {
  const parts: T.BufferGeometry[] = []
  const roll = dice(83)
  const frieze = 0.46
  parts.push(slab(0, 0, 0, 2 * post + 0.1, 0.07, 2 * post + 0.1, 0xb8b0a0))
  for (let k = 0; k < 4; k++) {
    const turn = (g: T.BufferGeometry) => g.rotateY((k * Math.PI) / 2)
    const add = (...g: T.BufferGeometry[]) => parts.push(...g.map(turn))
    add(slab(post, 0, post, 0.11, eave - 0.04, 0.11, wood))
    // Boarded frieze over the opening, each board of its own tone.
    for (let i = 0; i < 20; i++) {
      const w = (2 * post - 0.1) / 20
      add(
        slab(
          -post + 0.05 + (i + 0.5) * w,
          eave - 0.06 - frieze,
          post,
          w - 0.008,
          frieze,
          0.03,
          [wood, worn, deep][Math.floor(roll() * 3)],
        ),
      )
    }
    add(slab(0, eave - 0.1 - frieze, post + 0.01, 2 * post, 0.06, 0.08, deep))
    // Counter on three sides, a door on the north.
    if (k !== 2) {
      add(slab(0, 0.07, post - 0.03, 2 * post, 0.92, 0.03, deep))
      add(slab(0, 0.98, post + 0.06, 2 * post + 0.3, 0.045, 0.42, 0xb9906c))
      for (let i = 0; i < 4; i++) {
        const w = (2 * post - 0.12) / 4,
          x = -post + 0.06 + (i + 0.5) * w
        add(slab(x, 0.07, post, w - 0.05, 0.9, 0.035, worn))
        add(slab(x, 0.18, post + 0.02, w - 0.2, 0.68, 0.02, 0xa67a58))
        for (const s of both)
          add(
            bar(
              [x - s * (w / 2 - 0.12), 0.22, post + 0.033],
              [x + s * (w / 2 - 0.12), 0.82, post + 0.033],
              0.02,
              deep,
              0.012,
            ),
          )
      }
    } else {
      add(slab(0, 0.07, post, 2 * post, 2.1, 0.04, wood))
      for (let i = -4; i <= 4; i++) add(slab(i * 0.27, 0.07, post + 0.022, 0.012, 2.1, 0.01, deep))
    }
  }
  // Shelves on the closed side, with bottles, siphons and stacked glasses.
  for (const y of [1.25, 1.62])
    parts.push(slab(0, y, -post + 0.16, 2 * post - 0.3, 0.025, 0.24, 0xa07a58))
  const bottle = (x: number, y: number, z: number, h: number, paint: number, cap: number) =>
    parts.push(
      turned(
        [
          [0.036, y],
          [0.038, y + 0.01],
          [0.038, y + 0.6 * h],
          [0.013, y + 0.76 * h],
          [0.012, y + 0.93 * h],
          [0.015, y + 0.935 * h],
          [0.014, y + h],
          [0, y + h],
        ],
        10,
        (_x, v) => (v > y + 0.9 * h ? cap : v > y + 0.2 * h && v < y + 0.45 * h ? 0xe4dcc4 : paint),
      ).translate(x, 0, z),
    )
  for (const y of [1.275, 1.645])
    for (let i = 0; i < 17; i++)
      bottle(
        -1.0 + i * 0.125 + 0.02 * roll(),
        y,
        -post + 0.14 + 0.05 * roll(),
        0.24 + 0.07 * roll(),
        [0x2f4a2e, 0x4a3420, 0x7a5a28, 0x3f5648, 0x6d2f26][Math.floor(roll() * 5)],
        [0xb08a3c, 0x9a3a2c, 0xd8d2c0][Math.floor(roll() * 3)],
      )
  for (let k = 0; k < 9; k++)
    parts.push(
      turned(
        [
          [0.026, 1.025],
          [0.033, 1.13],
          [0.029, 1.13],
          [0.023, 1.032],
          [0, 1.032],
        ],
        10,
        0xc9d0cc,
      ).translate(0.42 + 0.08 * (k % 5), 0, post + 0.02 + 0.1 * Math.floor(k / 5)),
    )
  bottle(-0.7, 1.025, post + 0.05, 0.3, 0x2f4a2e, 0xb08a3c)
  bottle(-0.56, 1.025, post + 0.1, 0.27, 0x7a5a28, 0xd8d2c0)
  return fuse(...parts)
}
// Slim concrete lamp mast on a spreading eight-sided foot. A47963.
function mast() {
  const pale = 0xd9d4c8
  const foot = turned(
    [
      [0.62, 0],
      [0.62, 0.12],
      [0.5, 0.22],
      [0.31, 0.52],
      [0.27, 0.66],
      [0.25, 1.32],
      [0.17, 1.42],
    ],
    8,
    pale,
  )
  return fuse(
    foot,
    turned(
      [
        [0.15, 1.38],
        [0.105, 4.2],
        [0.07, 4.3],
        [0.058, 5.9],
        [0.12, 5.93],
        [0.12, 5.97],
        [0.035, 6.0],
        [0.03, 6.3],
        [0.07, 6.38],
        [0.075, 6.5],
        [0.03, 6.62],
        [0, 6.9],
      ],
      12,
      (_x, y) => (y > 4.25 ? 0xcac6ba : pale),
    ),
  )
}
// A cord between the two gateways hung with dry leaves and faded strips,
// close together and of uneven length, as A45560S shows them in the sun.
function garland() {
  const parts: T.BufferGeometry[] = []
  const [near, far] = gates
  const roll = dice(97)
  const from: V3 = [near.x, near.y + 3.45, near.z - near.wide],
    to: V3 = [far.x, far.y + 3.05, far.z]
  const at = (t: number): V3 => [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t - 0.62 * 4 * t * (1 - t),
    from[2] + (to[2] - from[2]) * t,
  ]
  for (let i = 0; i < 40; i++) parts.push(bar(at(i / 40), at((i + 1) / 40), 0.012, 0x6d6248))
  const tones = [0x8d8676, 0x7c7566, 0x9b9484, 0x706a5c, 0x77775f, 0x8a7f6a]
  const strands = 190
  for (let i = 0; i < strands; i++) {
    const p = at((i + 0.2 + 0.6 * roll()) / strands),
      long = 0.08 + 0.15 * roll() ** 1.4,
      wide = 0.014 + 0.013 * roll(),
      turn = roll() * Math.PI,
      curl = 0.9 * (roll() - 0.5),
      drift = 0.05 * (roll() - 0.5),
      tone = tones[Math.floor(roll() * tones.length)]
    const strip = (back: boolean) =>
      sheet(
        1,
        6,
        (u, v): V3 => {
          const a = turn + curl * v * 3,
            w = (u - 0.5) * wide * (1 - 0.75 * v ** 4)
          return [
            p[0] + Math.cos(a) * w + drift * v * v,
            p[1] - long * v + 0.012 * Math.sin(v * 9 + i),
            p[2] + Math.sin(a) * w + 0.02 * Math.sin(v * 6 + i),
          ]
        },
        (_x, y) => mix(tone, 0x7d7768, Math.max(0, 0.35 * Math.sin(y * 50 + i))),
        back,
      )
    parts.push(strip(false), strip(true))
  }
  return fuse(...parts)
}
export function kiosks() {
  group(kiosk.x, 0, kiosk.z, 0, () => {
    relief('kiosk-roof', roof, 0, 0, 0, 1, 1, 1, 0xffffff)
    relief('kiosk-body', body, 0, 0, 0, 1, 1, 1, 0xffffff)
  })
  for (const [x, z] of kiosk.masts) relief('kiosk-mast', mast, x, 0, z, 1, 1, 1, 0xffffff)
  relief('kiosk-garland', garland, 0, 0, 0, 1, 1, 1, 0xffffff)
}
