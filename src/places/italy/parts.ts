import { along, curve, lobe, run, type Mason, type Point } from './mould.ts'
import { level } from './plan.ts'

// A pale, almost neutral grey: red over blue in the sun is 1.10 to 1.20 on both
// plates of the front. The bare wall gives .7 of the light of the marble on it (A47919S).
export const tones = {
  pier: 0xa8a5a0,
  wall: 0xa8a5a0,
  niche: 0xa3a19c,
  tuff: 0x99948a,
  shadow: 0x938e86,
  trim: 0xcfccc6,
  tablet: 0xd3d0ca,
  column: 0xcecbc5,
  step: 0xc6c2ba,
  soot: 0x77726a,
  sooty: 0x99958d,
  course: 0xcdcac3,
  boss: 0xaca79f,
  // Against the marble beside them in A47919S: the foot a fifth darker than the mouldings on it,
  // the brick between that plate, where it is well below the marble, and A45523S, where the sun of
  // June made it as pale. Under the roof rain has greyed band and cornice:
  // half and two thirds of the marble's light.
  foot: 0xbab7b1,
  brick: 0xe0dfdd,
  attic: 0xc4c2c0,
  cornice: 0xb0ada8,
}
/** The same paint with a share of its light, channel by channel. */
export const shaded = (paint: number, share: number) =>
  [16, 8, 0].reduce((sum, bit) => sum | (Math.round(((paint >> bit) & 255) * share) << bit), 0)
const half = (y: number, r: number, o: number): Point[] =>
  Array.from({ length: 8 }, (_, i): Point => {
    const a = -Math.PI / 2 + (i * Math.PI) / 7
    return [o + r * Math.cos(a), y + r + r * Math.sin(a)]
  })
export const bead = (y: number, o: number, r: number) => half(y - r, r, o)
const l = level
// Sections shared by the front, flanks and wing. [projection, height].
export const stone: Record<string, Point[]> = {
  footing: [
    [0.42, 0],
    [0.42, 0.92],
    [0.36, 0.95],
    [0.36, l.footing],
    [0.28, l.footing + 0.002],
  ],
  torus: half(l.footing, (l.torus - l.footing) / 2, 0.34),
  // The bell-shaped foot of the wall, hollow above and full below.
  bell: [
    [0.28, l.torus - 0.004],
    [0.36, l.torus],
    [0.37, l.torus + 0.05],
    ...curve([0.385, l.torus + 0.09], [0.33, 2.0], -0.22, 4),
    ...curve([0.3, 2.06], [0.12, l.cyma], 0.17, 6),
  ],
  band: [
    [0.12, l.cyma],
    [0.2, l.cyma + 0.03],
    [0.2, l.band - 0.02],
    [0.18, l.band],
    [-0.1, l.band + 0.01],
  ],
  base: [
    [0, l.dado - 0.02],
    [0.05, l.dado],
    [0.05, l.dado + 0.19],
    ...curve([0.05, l.dado + 0.2], [0, l.base], -0.45, 5),
  ],
  string: [
    [0, l.frieze - 0.02],
    [0.045, l.frieze],
    [0.045, l.frieze + 0.29],
    [0.085, l.frieze + 0.31],
    [0.12, l.frieze + 0.35],
    [0.12, l.string - 0.08],
    [0, l.string],
  ],
  fillet: [
    [0, l.fillet - 0.01],
    [0.05, l.fillet],
    [0.05, l.fillet + 0.055],
    [0, l.fillet + 0.065],
  ],
  roll: half(14.79, 0.045, 0.02),
  middle: [
    [0, l.middle - 0.12],
    [0.05, l.middle - 0.1],
    [0.05, l.middle],
    [0.07, l.middle + 0.02],
    ...curve([0.07, l.middle + 0.02], [0.24, l.middle + 0.3], -0.16, 6),
    [0.27, l.middle + 0.33],
    [0.36, l.middle + 0.34],
    [0.36, l.middle + 0.47],
    ...curve([0.38, l.middle + 0.48], [0.46, l.middleLip - 0.03], 0.2, 4),
    [0.46, l.middleLip],
  ],
  upper: [
    [0, l.meander],
    [0.02, l.meander + 0.01],
    [0.02, l.egg - 0.01],
    [0.06, l.egg + 0.02],
    ...curve([0.06, l.egg + 0.03], [0.16, l.egg + 0.27], -0.18, 5),
    [0.18, l.egg + 0.29],
    [0.28, l.egg + 0.3],
    [0.28, l.egg + 0.4],
    ...curve([0.3, l.egg + 0.41], [0.36, l.lip - 0.03], 0.2, 4),
    [0.36, l.lip],
  ],
  // Lead-coloured streaks gather under this projecting coping in A47919S.
  attic: [
    // A pale course leans out over the last bricks. The frieze stands before it and throws a
    // dark line, and under the lip runs a groove (A47919S, A45523S).
    [0, l.attic - 0.22],
    [0.02, l.attic - 0.215],
    [0.02, l.attic - 0.19],
    ...curve([0.025, l.attic - 0.18], [0.07, l.attic - 0.02], -0.2, 3),
    [0.07, l.attic],
    [0.13, l.attic + 0.006],
    [0.13, l.coping],
    [0.155, l.coping + 0.008],
    [0.155, l.coping + 0.026],
    ...curve([0.15, l.coping + 0.035], [0.29, l.crown - 0.12], 0.12, 5),
    [0.23, l.crown - 0.112],
    [0.23, l.crown - 0.07],
    [0.36, l.crown - 0.06],
    [0.36, l.crown],
    [0, l.crown + 0.08],
    [0, l.eave],
  ],
}

// Egg and dart on the swelling member of a cornice.
export function egg(
  f: Mason,
  path: Point[],
  y: number,
  o: number,
  pitch: number,
  h: number,
  closed = false,
) {
  along(
    f,
    path,
    y,
    o,
    pitch,
    () => {
      lobe(f, 0, 0, -0.015, pitch * 0.3, h, 0.062, 8, 2)
      // Leaf-shaped dart between neighbouring eggs.
      const w = pitch * 0.1,
        x = pitch / 2
      f.tri([x - w, h, 0], [x, -h, 0.012], [x, h, 0.045])
      f.tri([x, h, 0.045], [x, -h, 0.012], [x + w, h, 0])
    },
    closed,
  )
}
// Greek key cut as raised fillets, one unit to a pitch.
export function meander(
  f: Mason,
  path: Point[],
  y: number,
  h: number,
  o: number,
  pitch: number,
  d = 0.02,
) {
  along(f, path, y, o, pitch, () => {
    const t = h * 0.13,
      w = pitch / 2
    const bar = (l: number, b: number, r: number, T: number) => {
      f.quad([l, b, d], [r, b, d], [r, T, d], [l, T, d])
      f.quad([l, b, 0], [r, b, 0], [r, b, d], [l, b, d])
      f.quad([l, b, 0], [l, b, d], [l, T, d], [l, T, 0])
      f.quad([r, b, d], [r, b, 0], [r, T, 0], [r, T, d])
    }
    bar(-w, 0, w, t)
    bar(-w, t, -w + t, h)
    bar(-w + t, h - t, w * 0.62, h)
    bar(w * 0.62 - t, h * 0.3, w * 0.62, h - t)
    bar(-w * 0.35, h * 0.3, w * 0.62 - t, h * 0.3 + t)
    bar(-w * 0.35, h * 0.3 + t, -w * 0.35 + t, h * 0.64)
  })
}
// Three-petalled bronze lilies on the plinth band.
export function lily(f: Mason) {
  f.use('marble', 0xd6c69c)
  for (const s of [-1, 0, 1])
    f.at(0, 0, 0, 0, () =>
      lobe(f, s * 0.075, s ? 0.03 : 0.055, 0, s ? 0.06 : 0.035, s ? 0.03 : 0.075, 0.035, 7, 2),
    )
  lobe(f, 0, -0.05, 0, 0.03, 0.05, 0.03, 6, 2)
  f.use('marble', tones.trim)
}
export function moulded(f: Mason, path: Point[], names: (keyof typeof stone)[], closed = false) {
  for (const name of names) run(f, path, stone[name], closed)
}
