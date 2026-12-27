import { heap } from './flowerBeds.ts'
import { ball } from './gardens.ts'
import { box, relief } from '../kit/kit.ts'
import type * as T from 'three'

// The boxes along the rails of the barges. A73765X shows dark, fine, upright
// plants with a few small yellow and rust heads, and a clipped ball of box over
// each post. The species is uncertain.
const heads = [0xe2b84a, 0xc9803a, 0xa8452c, 0xe7cf7a]
// In May most of the heads on the flowered barge were still closed.
const closed = [
  0x59612f, 0x4d5a30, 0x59612f, 0xe2b84a, 0x4d5a30, 0x66592c, 0x4d5a30, 0x59612f, 0x7a5a30, 0x4d5a30,
  0xc9a03a,
]
// Bays of the hull, from the middle. See quayBoat.ts.
const posts = 2.26
export function flowerBoxes(
  start: number,
  end: number,
  y: number,
  z: number,
  { trough = true, balls, quiet = false }: { trough?: boolean; balls?: number[]; quiet?: boolean } = {},
) {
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
    colours: quiet ? closed : heads,
  })
  for (const x of balls ?? Array.from({ length: 16 }, (_, i) => posts * (i - 8))) {
    if (x > start + 0.2 && x < end - 0.2)
      ball(x, z, y + 0.3, 1.05 + 0.08 * Math.sin((5 * x) / posts + z))
  }
}

// The blue barge has taller, thinner sprays, one by one. A45420S.
export function sprayBoxes(
  start: number,
  end: number,
  y: number,
  z: number,
  plant: () => T.BufferGeometry,
  every: number,
) {
  box((start + end) / 2, y, z, end - start, 0.25, 0.32, 0xf1e9d8)
  const n = Math.round((end - start) / every)
  for (let j = 0; j < n; j++) {
    const a = j * 2.4 + z + start
    const x = start + ((j + 0.5) * (end - start)) / n
    const h = 0.9 + 0.15 * Math.cos(a) + 0.17 * Math.sin(a * 0.23)
    relief(
      'boat-thin-spray',
      plant,
      x,
      y + 0.25,
      z + 0.026 * Math.sin(a),
      1.17 + 0.12 * Math.cos(a * 5),
      h,
      1.11,
      j % 3 ? 0xfff2de : 0xb2d7c8,
      j * 137.5 + start * 38,
    )
  }
}
