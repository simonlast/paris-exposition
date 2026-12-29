import { flagstone } from '../kit/kit.ts'

// Weathered grey, lighter than the wall below. The finish darkens it by a third.
export const parapetStone = [0xd9d3c7, 0xcfc8bb, 0xe0dbd0, 0xc8c2b6, 0xd4cdc0]
// The same number for the same place, so that the sequence that plants the trees stays as it is.
const dice = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return s - Math.floor(s)
}

// One course of long stones from `a` to `b` along x.
function course(a: number, b: number, y: number, h: number, z: number, d: number, long: number) {
  for (let x = a, k = 0; x < b - 0.02; k++) {
    const n = x * 1.7 + y * 31 + z * 3.3 + k
    let step = long * (0.8 + 0.45 * dice(n))
    if (b - x - step < long * 0.5) step = b - x
    const paint = parapetStone[Math.floor(dice(n + 5) * parapetStone.length)]
    flagstone(x + step / 2, y, z, step - 0.005, h - 0.004, d - 0.006 * dice(n + 9), paint)
    x += step
  }
}

// Mortar behind the joints of such stones. Without it the sun shows through them as white lines.
export function mortar(a: number, b: number, y: number, high: number, z: number, deep: number) {
  flagstone((a + b) / 2, y, z, b - a - 0.05, high - 0.03, deep - 0.06, 0x8f887b)
}

// The parapet of the quays: long blocks over a course that stands back a little, without posts.
// The form is that of plate CNAM-II-42. A45420S shows the left bank's straight and unbroken too,
// and Rol 100133 the plain stones of the right bank.
export function parapetWall(a: number, b: number, y: number, high: number, z = 0, deep = 0.53) {
  const low = high * 0.42
  mortar(a, b, y, high, z, deep - 0.05)
  course(a, b, y, low, z, deep - 0.05, 1.7)
  course(a, b, y + low, high - low, z, deep, 1.55)
}
