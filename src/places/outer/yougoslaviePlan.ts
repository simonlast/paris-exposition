// Measures of the pavilion of the Serbs, Croats and Slovenes, plot 86, from the working
// drawings of Stjepan Hribar. The origin is the middle of the front at ground level, x to the
// east and z out to the avenue. See docs/places/italy-and-outer.md.
export const half = 7
export const deep = 11
export const floor = 0.45
export const steps = { half: 2.49, first: 0.52, run: 0.34, rise: 0.15 }
// Blocks beside the steps, each with an octagonal stone tub.
export const block = { x: 3.05, half: 0.56, out: 1.14 }
export const portal = { half: 3.25, out: 0.36, open: 2.05, back: -0.48 }
// The two chestnuts between which one reaches the door, from the plates.
export const trees = [
  [-3.05, 1.95],
  [4.45, 1.8],
] as const
export function yougoslavieLevel(x: number, z: number) {
  const a = Math.abs(x)
  if (z < portal.back || z > block.out) return 0
  if (a > steps.half) return a < block.x + block.half && z > 0 ? floor : 0
  return Math.max(0, floor - steps.rise * Math.max(0, Math.ceil((z - steps.first) / steps.run)))
}
export function yougoslavieHit(x: number, z: number, pad: number) {
  const a = Math.abs(x)
  // The door is shut, as on both plates.
  if (a < portal.open - pad && z > portal.back + pad && z < block.out) return false
  return (
    (a < half + 0.04 + pad && z < 0.04 + pad && z > -deep - 0.04 - pad) ||
    (a < portal.half + pad && z < portal.out + 0.05 + pad && z > 0) ||
    (Math.abs(a - block.x) < block.half + pad && z > 0 && z < block.out + pad)
  )
}
