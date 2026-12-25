// Measures of the fountain by Roux-Spitz, R48 on plan VI. The origin is the middle of the basin,
// x runs east and z south. Lengths are metres. See docs/places/ville-de-paris.md.
export const origin = { x: 207.5, z: -183.3, bearing: 0 }
export const basin = { out: 2.2, in: 2.05, high: 0.2 }
export const poolLevel = 0.1
export const fence = { x: 6, from: -6, to: 5.9, high: 2.05, back: 1.5, bay: 1.7 }
export function rouxSpitzHit(x: number, z: number, pad: number) {
  if (Math.hypot(x, z) < basin.out + 0.05 + pad) return true
  if (Math.hypot(x + 0.35, z - 2.52) < 0.2 + pad) return true
  if (Math.abs(z - fence.from) < 0.05 + pad && x > fence.x - pad && x < fence.x + fence.back + pad)
    return true
  return (
    x > fence.x - 0.65 - pad && x < fence.x + 0.05 + pad && z > fence.from - pad && z < fence.to + pad
  )
}
