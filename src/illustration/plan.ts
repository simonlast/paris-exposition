// The pavilion of the weekly L'Illustration, by Lambert, Saacké and Bailly. Plain data, no three.js.
// Place, platform, body and doors come from R. 60 on plan VII of the official report. Heights were
// read from the colour plate that the weekly printed of it, scaled on the door, whose own print
// (PH1985:0165, 2.02 m from sill to lintel by the width of the plan) shows every part of it.
// The origin is the middle on the ground, x along the avenue to the east and z to the south.
export const illustration = { x: 34.33, z: -160.36, bearing: -6.2 } as const
export const platform = { x: 2.675, z: 2.875, cut: 1.08, step: 0.16, rise: 0.15, top: 0.3 } as const
// Half sizes of the eight-sided body, and the corners where its columns stand.
export const body = { x: 1.37, z: 1.565, door: 0.88, side: 0.92 } as const
export const heights = { sill: 0.42, glass: 2.94, band: 3.68, soffit: 3.85, top: 5.85 } as const
// Foot of the medallion on the door, whose middle is 1.075 m over the sill.
export const medallion = heights.sill + 1.075 - 0.269
export const roof = { x: 2.1, z: 2.3 } as const
export const post = { wide: 0.23, apart: 0.74 } as const
// The three-sided window on the west side.
export const bay = { out: 0.52, half: 0.72 } as const

type P = [number, number]
export const eight = (dx = 0): P[] => {
  const { x, z, door, side } = body
  return [
    [-door, z + dx],
    [door, z + dx],
    [x + dx, side],
    [x + dx, -side],
    [door, -z - dx],
    [-door, -z - dx],
    [-x - dx, -side],
    [-x - dx, side],
  ]
}
export const deck = (back = 0): P[] => {
  const x = platform.x - back,
    z = platform.z - back,
    c = platform.cut - 0.59 * back
  return [
    [c - x, z],
    [x - c, z],
    [x, z - c],
    [x, c - z],
    [x - c, -z],
    [c - x, -z],
    [-x, c - z],
    [-x, z - c],
  ]
}
const onDeck = (x: number, z: number, back: number) => {
  const a = Math.abs(x) - platform.x + back,
    b = Math.abs(z) - platform.z + back
  return a < 0 && b < 0 && a + b < -(platform.cut - 0.59 * back)
}
export const illustrationHeight = (x: number, z: number) =>
  onDeck(x, z, platform.step) ? platform.top : onDeck(x, z, 0) ? platform.rise : 0
export function illustrationHit(x: number, z: number, pad: number) {
  const [a, b] = [Math.abs(x), Math.abs(z)]
  if (a < body.x + 0.2 + pad && b < body.z + 0.2 + pad && a + b < body.x + body.side + 0.25 + pad)
    return true
  if (x < 0 && x > -body.x - bay.out - pad && b < bay.half) return true
  // The corner posts with the lattice between them.
  return (
    a > roof.x - post.apart - 0.12 - pad &&
    a < roof.x + 0.42 + pad &&
    b > roof.z - post.apart - 0.12 - pad &&
    b < roof.z + 0.42 + pad &&
    (a > roof.x - 0.3 - pad || b > roof.z - 0.3 - pad)
  )
}
