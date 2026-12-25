import { Form } from '../cours/form.ts'
import { lowerQuay } from './quay.ts'
import { toPlate, type Plate } from './plan.ts'
import { bank, joint, lineAt, reach } from './quayPlan.ts'

// The parapet of the Cours Albert Ier, in the frame of one plate. Its height and its long
// blocks over a course that stands back a little are those of plate CNAM-II-42. The steps
// behind the French village and their walls follow plate IX.
const tones = [0xc3b9a4, 0xb9af9a, 0xcbc2ae, 0xb3a893, 0xbfb6a3]
const high = 0.66
const deep = 0.47

export function quayParapet(plate: Plate) {
  const f = new Form(plate === 'IX' ? 120 : 121)
  const { parapet, gaps } = bank.find((b) => b.plate === plate)!
  const stone = () => f.use('stone', tones[Math.floor(f.random() * tones.length)], f.vary(0.05))
  // Blocks from l to r. y is the foot of the course, z its middle.
  const course = (l: number, r: number, y: number, h: number, z: number, d: number, long: number) => {
    for (let x = l; x < r - 0.02;) {
      let step = long * (0.8 + 0.45 * f.random())
      if (r - x - step < long * 0.5) step = r - x
      stone()
      f.box(x + step / 2, y, z, step - 0.006, h - 0.005, d - 0.006 * f.random(), 0.01)
      x += step
    }
  }
  const low = (l: number, r: number, z = 0) => {
    course(l, r, -0.1, 0.38, z, deep - 0.05, 1.7)
    course(l, r, 0.28, high - 0.28, z, deep, 1.55)
  }
  const [west, east] =
    plate === 'XI'
      ? [toPlate(plate, reach.west, 0)[0], toPlate(plate, joint, -10)[0]]
      : [toPlate(plate, joint, -10)[0], toPlate(plate, reach.east, -40)[0]]
  // Open at the stairs and at the buildings.
  const ends = [west, ...gaps.flat(), east]
  for (let i = 0; i < ends.length; i += 2) {
    const bends = parapet.map(([x]) => x).filter((x) => x > ends[i] && x < ends[i + 1])
    const marks = [ends[i], ...bends, ends[i + 1]]
    for (let k = 1; k < marks.length; k++) {
      const [a, b] = [marks[k - 1], marks[k]]
      const [p, q] = [lineAt(parapet, a + 1e-4), lineAt(parapet, b - 1e-4)]
      f.at(a, 0, p, (Math.atan2(q - p, b - a) * 180) / Math.PI, () => low(0, Math.hypot(b - a, q - p)))
    }
  }
  if (plate === 'IX') steps(f, course, stone, lineAt(bank[0].strip, lowerQuay.stair.l))
  return f
}
// Steps, with a wall and a flat coping on each side.
function steps(
  f: Form,
  course: (l: number, r: number, y: number, h: number, z: number, d: number, long: number) => void,
  stone: () => void,
  wall: number,
) {
  const { floor, stair } = lowerQuay
  const { l, r, head, foot, steps } = stair,
    going = (foot - head) / steps,
    rise = -floor / steps
  for (let i = 0; i < steps; i++) {
    stone()
    f.box(
      (l + r) / 2,
      -(i + 1) * rise - 0.3,
      head + (i + 0.5) * going + 0.012,
      r - l,
      0.3,
      going + 0.024,
      0.012,
    )
  }
  for (const x of [l - 0.15, r + 0.15]) {
    f.use('stone', tones[1])
    f.box(x, floor - 0.1, (head + wall) / 2, 0.3, -floor + 0.08, wall - head)
    course(x - 0.17, x + 0.17, -0.1, 0.38, 25.45, 0.95, 1)
    course(x - 0.17, x + 0.17, 0.28, high - 0.28, 25.45, 0.95, 1)
    stone()
    f.box(x, 0, (26.02 + wall) / 2, 0.34, 0.12, wall - 26.02 + 0.06, 0.012)
  }
}
