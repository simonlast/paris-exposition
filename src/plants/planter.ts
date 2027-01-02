import { heap } from './flowerBeds.ts'
import { ball } from './gardens.ts'
import { box } from '../kit/kit.ts'
import * as T from 'three'
import { grow, type Seedling } from './bedding.ts'
import { random } from './weave.ts'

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

// The blue barge has thin, loose plants in single flowers as wide as a palm, white and a pale
// lilac pink, over ragged leaves. A45420S. Petunias are the likeliest.
const pale = [0xf2e9ef, 0xe8d4e1, 0xf4eef0, 0xe2cbdb, 0xd9b6cc]
export function sprayBoxes(start: number, end: number, y: number, z: number) {
  const r = random(Math.round(53 * (start + 40) + z))
  box((start + end) / 2, y, z, end - start, 0.25, 0.32, 0xf1e9d8)
  const flowers: Seedling[] = [],
    leaves: Seedling[] = []
  for (let x = start + 0.1; x < end - 0.1; x += 0.15) {
    const full = 0.8 + 0.2 * Math.sin(1.7 * x + z) + 0.12 * Math.sin(5.1 * x)
    const plant = {
      x: x + 0.07 * (r() - 0.5),
      y: y + 0.24,
      z: z + 0.14 * (r() - 0.5),
      size: full * (0.6 + 0.25 * r()),
      height: full * (0.55 + 0.35 * r()),
      turn: 6.3 * r(),
      tilt: new T.Vector3(0.6 * (r() - 0.5), 1, 0.6 * (r() - 0.5)).normalize(),
      colour: pale[Math.floor(pale.length * r())],
    }
    ;(r() < 0.7 ? flowers : leaves).push(plant)
  }
  grow('petunia', flowers)
  grow('petuniaLate', leaves)
}

// Pelargoniums along the quay side of the Amours, from A47104S: leggy plants of every height that
// lean over the lip of the trough, thick in one place and thin in the next, with small red heads
// on some of them only. `out` is the side they lean to.
export function quayGeraniums(start: number, end: number, y: number, z: number, out: 1 | -1) {
  const r = random(Math.round(97 * (start + 40)))
  const plants: Seedling[] = [],
    falling: Seedling[] = []
  for (let x = start + 0.1; x < end - 0.1; x += 0.1) {
    const full = Math.sin(1.9 * x + 1) + 0.7 * Math.sin(4.3 * x) + 0.4 * Math.sin(9.1 * x + 2)
    if (r() > 0.75 + 0.35 * full) continue
    const flowering = r() < 0.36 + 0.2 * Math.sin(0.9 * x)
    plants.push({
      x: x + 0.08 * (r() - 0.5),
      y: y + 0.17,
      z: z + 0.16 * (r() - 0.5),
      size: 0.72 + 0.3 * r(),
      height: (0.66 + 0.4 * r()) * (1 + 0.16 * full),
      turn: 6.3 * r(),
      tilt: new T.Vector3(0.6 * (r() - 0.5), 1, out * (0.05 + 0.6 * r())).normalize(),
      // The heads of the others are over and look like leaves.
      colour: flowering ? [0xb23a22, 0x9c2c1c, 0xc24a2c][Math.floor(3 * r())] : 0x6f7a48,
    })
    if (r() < 0.2 + 0.12 * full)
      falling.push({
        x,
        y: y + 0.24,
        z: z + out * 0.13,
        size: 0.45 + 0.35 * r(),
        height: 0.35 + 0.4 * r(),
        turn: (out > 0 ? 0 : Math.PI) + 0.8 * (r() - 0.5),
        colour: 0x6f7a48,
      })
  }
  grow('leggy', plants)
  grow('ivyGreen', falling)
}
// And below the windows ivy that has grown out of its boxes and hangs towards the water.
export function quayIvy(start: number, end: number, y: number, z: number) {
  const r = random(431)
  box((start + end) / 2, y, z, end - start, 0.25, 0.32, 0xb8ae98)
  const ivy: Seedling[] = []
  for (let x = start + 0.1; x < end - 0.1; x += 0.13) {
    const full = Math.sin(1.3 * x + 2) + 0.8 * Math.sin(3.7 * x)
    if (r() > 0.98 + 0.25 * full) continue
    const over = r() < 0.6
    ivy.push({
      x,
      y: y + (over ? 0.27 : 0.22),
      z: z + (over ? 0.12 : 0.1 * (r() - 0.5)),
      size: (0.6 + 0.4 * r()) * (1 + 0.12 * full),
      height: (over ? 0.55 + 0.45 * r() : 0.35 + 0.3 * r()) * (1 + 0.15 * full),
      turn: over ? 1.1 * (r() - 0.5) : 6.3 * r(),
      tilt: new T.Vector3(0.5 * (r() - 0.5), 1, over ? 0.5 : 0.2).normalize(),
      shade: 0.15 * r(),
      colour: 0x6f7a48,
    })
  }
  grow('ivyGreen', ivy)
}
