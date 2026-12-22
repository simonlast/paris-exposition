import { heap } from './flowerBeds.ts'
import { ball } from './gardens.ts'
import { box } from './kit.ts'

// The boxes along the rails of the barges. A73765X shows dark, fine, upright
// plants with a few small yellow and rust heads, and a clipped ball of box over
// each post. The species is uncertain.
const heads = [0xe2b84a, 0xc9803a, 0xa8452c, 0xe7cf7a]
// Bays of the hull, from the middle. See quayBoat.ts.
const posts = 2.26
export function flowerBoxes(start: number, end: number, y: number, z: number, { trough = true } = {}) {
  const long = end - start,
    middle = (start + end) / 2
  if (trough) box(middle, y, z, long, 0.25, 0.32, 0xf1e9d8)
  heap('boxShoot', middle, z, long - 0.1, 0.24, {
    y: y + 0.23,
    tall: 0.95,
    size: 0.95,
    step: 0.15,
    power: 16,
    dome: 0.1,
    lean: 0.4,
    wave: 0.34,
    colours: heads,
  })
  for (let i = -8; i < 8; i++) {
    const x = posts * i
    if (x > start + 0.2 && x < end - 0.2) ball(x, z, y + 0.3, 1.05 + 0.08 * Math.sin(5 * i + z))
  }
}
