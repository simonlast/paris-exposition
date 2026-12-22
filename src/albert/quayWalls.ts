import { Form } from '../cours/form.ts'
import { lowerQuay, restaurant, tower } from './quay.ts'

// Parapet, retaining wall and steps of the lower quay, in the frame of plate IX. The parapet
// is that of plate CNAM-II-42: long blocks over a course that stands back a little. The wall
// below it, its ends and the steps are inferred from the plan.
const tones = [0xc3b9a4, 0xb9af9a, 0xcbc2ae, 0xb3a893, 0xbfb6a3]
const { west, east, parapet, high, wall, floor, stair } = lowerQuay

export function lowerQuayWalls() {
  const f = new Form(120)
  const stone = () => f.use('stone', tones[Math.floor(f.random() * tones.length)], f.vary(0.05))
  // Blocks from l to r. y is the foot of the course, z its middle.
  const course = (l: number, r: number, y: number, h: number, z: number, d: number, long: number) => {
    for (let x = l; x < r - 0.02; ) {
      let step = long * (0.8 + 0.45 * f.random())
      if (r - x - step < long * 0.5) step = r - x
      stone()
      f.box(x + step / 2, y, z, step - 0.006, h - 0.005, d - 0.006 * f.random(), 0.01)
      x += step
    }
  }
  const mid = (parapet[0] + parapet[1]) / 2,
    deep = parapet[1] - parapet[0]
  const low = (l: number, r: number) => {
    course(l, r, -0.1, 0.38, mid, deep - 0.05, 1.7)
    course(l, r, 0.28, high - 0.28, mid, deep, 1.55)
  }
  low(west, tower.x)
  low(tower.x + tower.w, stair.l - 0.34)
  low(stair.r + 0.34, restaurant.gates[0][0] - 0.2)
  // The wall down to the quay, in courses of dressed stone under a flat coping.
  const face = (l: number, r: number) => {
    const n = 6,
      h = (-floor - 0.16) / n
    for (let i = 0; i < n; i++) course(l, r, floor + i * h - (i ? 0 : 0.05), h + (i ? 0 : 0.05), wall - 0.17, 0.34 + 0.012 * (n - i), 1.15)
    course(l, r, -0.16, 0.18, wall - 0.17, 0.46, 1.6)
  }
  face(west, tower.x)
  face(tower.x + tower.w, stair.l - 0.3)
  face(stair.r + 0.3, restaurant.terrace.l)
  // Steps, with a wall and a sloping coping on each side.
  const { l, r, head, foot, steps } = stair,
    going = (foot - head) / steps,
    rise = -floor / steps
  for (let i = 0; i < steps; i++) {
    stone()
    f.box((l + r) / 2, -(i + 1) * rise - 0.3, head + (i + 0.5) * going + 0.012, r - l, 0.3, going + 0.024, 0.012)
  }
  for (const x of [l - 0.15, r + 0.15]) {
    f.use('stone', tones[1])
    f.box(x, floor - 0.1, (head + wall) / 2, 0.3, -floor + 0.08, wall - head)
    course(x - 0.17, x + 0.17, -0.1, 0.38, 25.45, 0.95, 1)
    course(x - 0.17, x + 0.17, 0.28, high - 0.28, 25.45, 0.95, 1)
    stone()
    f.box(x, 0.0, (parapet[1] + wall) / 2, 0.34, 0.12, wall - parapet[1] + 0.06, 0.012)
  }
  // Both ends of the lower quay are closed by a wall under the same parapet.
  for (const [x, s] of [
    [west, 1],
    [east, -1],
  ])
    f.at(x, 0, 0, s * -90, () => {
      const [a, b] = s > 0 ? [-47.1, -parapet[0]] : [27.2, 46.5]
      course(a, b, -0.1, 0.38, -0.23, 0.42, 1.7)
      course(a, b, 0.28, high - 0.28, -0.23, 0.47, 1.55)
      for (let i = 0; i < 6; i++) course(a, b, floor + (i * -floor) / 6, -floor / 6, -0.12, 0.3, 1.15)
    })
  return f
}
