// The tower of the newspaper L'Intransigeant, beside the Porte d'honneur. Plain data, no three.js.
// Place, outline and steps come from G. 66 on plan VII of the official report. Heights were solved
// from print PH1985:0164 of the Canadian Centre for Architecture with the width of the plan, and
// checked on plate A46208, which the body fits to two pixels. Door and steps are the best fit of both.
// Plan VII draws it 5 m further to the south-east. Both photographs put it here: with the tower on
// this spot the kerb, the tree beside it and the end of the palace all fall where they show them.
// The origin is the middle of the tower on the ground, x to its door in the east, z to the south.
export const intransigeant = { x: -58.77, z: -153.16, bearing: 2 } as const
// Half the width of the square, and what its cut corners take from the long and the short way.
export const body = { half: 2.687, x: 0.721, z: 0.578, foot: 0.615, top: 6.02, crown: 6.34 } as const
// The three steps with the paper's name: how far each stands back, its cut corners, foot and top.
export const bands = [
  { back: 0.369, x: 0.604, z: 0.484, foot: 6.49, high: 0.822, top: 7.55 },
  { back: 0.629, x: 0.472, z: 0.378, foot: 7.66, high: 0.747, top: 8.61 },
  { back: 0.863, x: 0.396, z: 0.317, foot: 8.755, high: 0.633, top: 9.56 },
] as const
export const porch = {
  front: 3.13,
  half: 1.887,
  floor: 0.56,
  soffit: 5.5,
  top: 5.74,
  leaf: 2.6,
} as const
export const opening = { half: 0.93, top: 3.69 } as const
// The men over the door, inside their frame.
export const panel = { foot: 3.985, high: 1.08, wide: 2.04 } as const
export const steps = { half: 1.3, low: 1.68, cheek: 1.88, first: 4.33, tread: 0.35, end: 4.1 } as const
// The planted ground on both sides of the steps, out to its hoops.
export const bed = { from: -2.45, to: 3.85, wide: 1.25 } as const
// The low room at the back stands on the plan alone.
export const back = { half: 1.66, far: -3.95, top: 3 } as const

export const intransigeantHit = (x: number, z: number, pad: number) =>
  // Round the body with its planted strip.
  (x > -body.half - pad && x < bed.to + pad && Math.abs(z) < body.half + bed.wide + pad) ||
  (x < 0 && x > back.far - pad && Math.abs(z) < back.half + pad) ||
  (x > 0 && x < steps.first + pad && Math.abs(z) < steps.cheek + pad)

export type Cut = { half: number; x: number; z: number }
export const cut = (grow: number): Cut => ({
  half: body.half + grow,
  x: body.x + grow * 0.25,
  z: body.z + grow * 0.25,
})
export const step = (k: number, grow = 0): Cut => ({
  half: body.half - bands[k].back + grow,
  x: bands[k].x + grow * 0.25,
  z: bands[k].z + grow * 0.25,
})
export const outline = ({ half: s, x, z }: Cut) => [
  [x - s, s],
  [s - x, s],
  [s, s - z],
  [s, z - s],
  [s - x, -s],
  [x - s, -s],
  [-s, z - s],
  [-s, s - z],
]
// The eight sides, each from its middle, facing out. `kind` is the wide sides or the cut corners.
export function sides(
  c: Cut,
  fn: (x: number, z: number, turn: number, half: number, corner: boolean) => void,
) {
  const o = outline(c)
  o.forEach(([ax, az], i) => {
    const [bx, bz] = o[(i + 1) % 8]
    const long = Math.hypot(bx - ax, bz - az)
    fn(
      (ax + bx) / 2,
      (az + bz) / 2,
      (Math.atan2(bz - az, bx - ax) * 180) / Math.PI,
      long / 2,
      i % 2 === 1,
    )
  })
}

export type Carving = {
  cast: string
  x: number
  y: number
  z: number
  facing: number
  scale: number
  wide: number
}
// Where each carving hangs, in the tower's own frame. Its files are smaller than the tower by `grown`,
// because the print was solved before the plan gave the width.
export const grown = 1.06
export function carvings(): Carving[] {
  const all: Carving[] = []
  // Widths of the casts as they are drawn from the print.
  const round = (c: Cut, y: number, flat: [string, number], cant: [string, number], shut: boolean) =>
    sides(c, (x, z, turn, half, corner) => {
      // The porch stands before the middle of the door side.
      if (shut && !corner && x > 1) return
      const [cast, width] = corner ? cant : flat
      all.push({ cast, x, y, z, facing: -turn, scale: grown, wide: (2 * half) / (width * grown) })
    })
  round(cut(0), body.foot, ['wall', 3.71], ['corner', 0.868], true)
  const widths = [
    [3.458, 0.732],
    [3.167, 0.57],
    [2.842, 0.478],
  ]
  bands.forEach((b, k) =>
    round(step(k), b.foot, ['band-' + (k + 1), widths[k][0]], ['cant-' + (k + 1), widths[k][1]], false),
  )
  all.push({
    cast: 'men',
    x: porch.leaf - 0.045,
    y: panel.foot,
    z: 0,
    facing: 90,
    scale: panel.high / 0.941,
    wide: (panel.wide * 0.941) / (panel.high * 1.86),
  })
  return all
}
