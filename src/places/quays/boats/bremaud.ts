import { frames, toSite } from '../../albert/plan.ts'
import { beam, both, box, drum, finish, group, oval, relief } from '../../../kit/kit.ts'
import { Strips, type Outline } from './hullForm.ts'
import { gangway, hem, quay, rope, shore, skiff, water } from './parts.ts'
import { bremaud as place } from './plan.ts'

// The restaurant barge Brémaud. Hull, rooms and gangway are traced from the plan
// and the roof from the air, see plan.ts. No photograph from the ground is
// known, so the house under the roof stands shut: plain boards between posts, no
// windows, furniture, flowers or lettering. x runs back from the stem at 0 to
// negative, z to the river, y up from the water.
const white = 0xeee8d9,
  cream = 0xe6dbc1,
  green = 0x355846,
  tar = 0x24201e,
  dark = 0x4a3a2c
const { long } = place
const form: Outline = { long, half: 3.5, bow: 1.6, stern: 1.4, full: 1.7 }
const deck = 1.2
const top = (u: number) => 1.16 + 0.5 * Math.exp(-u / 1.8)
// The house on the hull: a cabin at each end, the open dining room between.
const house = { from: 2.6, to: 30.2, half: 2.3 }
const door = [-place.gangway + place.stem[0] - 0.75, -place.gangway + place.stem[0] + 0.75]
const eave = 4.02

function hull() {
  const s = new Strips(form)
  for (const k of both) {
    s.course('tar', k, 0, long, -0.6, 0.62, -0.1, 0)
    s.course('green', k, 0, long, 0.62, top)
    s.strake('white', k, 0.02, long, 0.6, 0.09, 0.05)
    s.strake('white', k, 0.02, long, top, 0.09, 0.07, -0.16)
    for (const y of [0.2, 0.42]) s.course('seam', k, 0.1, long, y, y + 0.012, 0.003)
    s.course('green', -k, 0.02, long, deck - 0.05, top, -0.14)
  }
  s.deck('planks', 0.04, long, deck, 0.1)
  s.hang('bremaud', {
    tar: [tar, 'paint'],
    seam: [0x3b332e, 'paint'],
    green: [green, 'paint'],
    white: [white, 'paint'],
    planks: [0x8a745a, 'timber'],
  })
  // Seams of the deck where it can be seen beside the house.
  finish('timber', () => {
    for (const k of both)
      for (const z of [2.62, 2.84, 3.06])
        box(-long / 2, deck - 0.002, k * z, long - 4, 0.006, 0.012, 0x55452f)
  })
}

// The house: upright boards between posts, and a plain door at the gangway.
function cabins() {
  const from = house.from + 0.9,
    long = house.to - from,
    middle = -(from + house.to) / 2
  const seam = 0xb9ad93
  finish('paint', () => {
    box(middle, deck, 0, long, eave - deck, 2 * house.half, cream)
    for (const k of both) {
      const z = k * (house.half + 0.02)
      const bays = 11,
        pitch = long / bays
      for (let i = 0; i <= bays; i++) box(-(from + i * pitch), deck, z, 0.12, eave - deck, 0.09, white)
      for (let u = from + 0.2; u < house.to; u += 0.2)
        box(-u, deck + 0.16, z - k * 0.018, 0.012, eave - deck - 0.2, 0.006, seam)
      box(middle, deck, z, long, 0.16, 0.07, white)
      box(middle, eave - 0.1, z, long, 0.1, 0.09, white)
    }
    for (const u of [from, house.to])
      for (let z = -2.1; z < 2.2; z += 0.2)
        box(-u + (u === from ? 0.002 : -0.002), deck, z, 0.006, eave - deck, 0.012, seam)
    // The two leaves stand at the head of the gangway.
    const d = (door[0] + door[1]) / 2
    for (const s of both) box(-d + s * 0.36, deck + 0.04, -house.half - 0.05, 0.7, 2.1, 0.06, green)
  })
}

// One low vault over the whole length: white canvas to the west, felt over the
// bow, where the photograph from the air shows a pale skylight.
function roof() {
  const half = 2.95,
    rise = 0.34
  const s = (from: number, to: number, name: string, colour: number, kind: 'plain' | 'zinc') => {
    const shape = new Strips({ long, half, bow: 1.1, stern: 0.01, full: 2.4 })
    const n = 9
    const u = shape.stations(from, to)
    for (let i = 1; i < u.length; i++)
      for (let j = 0; j < 2 * n; j++) {
        const p = (v: number, t: number): [number, number, number] => {
          const q = t / n - 1
          const [x, , z] = shape.at(v, 1, 0)
          return [x, eave + 0.09 + rise * (1 - q * q), z * q]
        }
        shape.add(name, [p(u[i - 1], j), p(u[i - 1], j + 1), p(u[i], j + 1), p(u[i], j)])
        shape.add(name, [p(u[i - 1], j), p(u[i], j), p(u[i], j + 1), p(u[i - 1], j + 1)])
      }
    shape.hang('bremaud-roof', { [name]: [colour, kind] })
  }
  s(2.6, 14.4, 'felt', 0x9a958a, 'zinc')
  s(14.4, 34, 'canvas', 0xefeadd, 'plain')
  finish('plain', () => {
    // The low gable under the vault at each end.
    const n = 9
    for (const u of [house.from + 0.92, house.to - 0.03])
      for (let i = 0; i < 2 * n; i++) {
        const q = (i + 0.5) / n - 1
        box(
          -u,
          eave - 0.05,
          q * house.half * 1.02,
          0.05,
          0.12 + rise * (1 - (q * 0.79) ** 2),
          house.half / n + 0.01,
          cream,
        )
      }
  })
  finish('paint', () => {
    for (const k of both) box(-18.3, eave + 0.02, k * (half - 0.03), 31.2, 0.09, 0.05, white)
    box(-33.97, eave + 0.02, 0, 0.05, 0.09, 2 * half, white)
    // Skylight, stovepipes and the vent of the kitchen.
    box(-9, eave + 0.36, 0.2, 2, 0.28, 1.1, white)
    for (const k of both) box(-9, eave + 0.6, 0.2 + k * 0.28, 2.1, 0.03, 0.62, 0xdfe3de, 0, k * 0.25)
    for (const z of [-0.8, 0.5]) {
      drum(-29, eave + 0.3, z, 0.085, 0.75, 0x3a3734, 12)
      drum(-29, eave + 1.08, z, 0.16, 0.1, 0x3a3734, 12, 0.3)
    }
    box(-31.6, eave + 0.3, 0, 1.1, 0.2, 0.3, dark)
    // Posts of the covered stern.
    for (const k of both)
      for (const u of [32.1, 33.7]) box(-u, deck, k * 2.75, 0.09, eave - deck + 0.03, 0.09, white)
  })
  finish('plain', () => {
    const arch = (t: number) => rise * (1 - (2 * t - 1) ** 2)
    for (const k of both)
      relief(
        'bremaud-hem',
        () => hem(28.8, 0.24, 0.17, 0.09, () => 0),
        -18.9,
        eave + 0.05,
        k * (half + 0.005),
        1,
        1,
        1,
        0xe9dfc8,
      )
    relief(
      'bremaud-end',
      () => hem(5.9, 0.24, 0.17, 0.09, arch),
      -34.01,
      eave + 0.06,
      0,
      1,
      1,
      1,
      0xe9dfc8,
      90,
    )
  })
}

// Railing round the stern, from the gangway on the quay side to the middle of
// the river side, as on the plan. Towards the bow there is only a rope.
function rails() {
  const s = new Strips(form)
  const gate = door[1]
  finish('paint', () => {
    for (const [k, from] of [
      [-1, gate],
      [1, 18.2],
    ] as const) {
      const u = [from]
      while (u.at(-1)! + 1.35 < long - 1.4) u.push(u.at(-1)! + 1.35)
      u.push(long - 1.35, long - 0.75, long - 0.32, long - 0.02)
      const y = top(20) + 0.08
      for (let i = 0; i < u.length; i++) {
        const [x, , z] = s.at(u[i], k, 0, -0.08)
        drum(x, y, z, 0.022, 0.92, white, 8)
        if (!i) continue
        const [X, , Z] = s.at(u[i - 1], k, 0, -0.08)
        beam(x, y + 0.93, z, X, y + 0.93, Z, 0.05, 0.05, dark)
        for (const h of [0.3, 0.62]) beam(x, y + h, z, X, y + h, Z, 0.022, 0.022, white)
      }
      // Across the stern, from the last post on one side to the one opposite.
      if (k > 0) {
        const [x, , z] = s.at(long - 0.02, k, 0, -0.08)
        beam(x, y + 0.93, -z, x, y + 0.93, z, 0.05, 0.05, dark)
        for (const h of [0.3, 0.62]) beam(x, y + h, -z, x, y + h, z, 0.022, 0.022, white)
      }
      for (let v = 3; v < from - 0.5; v += 2.4) {
        const [x, , z] = s.at(v, k, 0, -0.08)
        drum(x, y, z, 0.02, 0.85, white, 8)
      }
    }
  })
  finish('plain', () => {
    for (const [k, from] of [
      [-1, door[0]],
      [1, 18.2],
    ] as const)
      for (let v = 3; v < from - 0.5; v += 2.4) {
        const b = Math.min(from, v + 2.4)
        rope([-v, top(20) + 0.9, k * 3.42], [-b, top(20) + 0.9, k * 3.42], 0.06)
      }
  })
}

function gear() {
  finish('paint', () => {
    // Three slender staffs at the bow, as from the air; bitts and a windlass.
    for (const [x, z, h] of [
      [-0.55, 0, 6.6],
      [-1.35, 2.3, 5.6],
      [-1.35, -2.3, 5.6],
    ]) {
      drum(x, deck, z, 0.045, h, white, 10, 0.5)
      oval(x, deck + h, z, 0.11, 0.11, 0.11, 0xb99a4f)
    }
    for (const x of [-1.9, -long + 1])
      for (const k of both) {
        drum(x, deck, k * 2.8, 0.1, 0.42, tar, 12)
        drum(x, deck + 0.42, k * 2.8, 0.135, 0.05, tar, 12)
      }
    // The rudder and its post.
    box(-long - 0.62, -0.6, 0, 1.15, 1.75, 0.1, green)
    drum(-long - 0.06, -0.6, 0, 0.06, 1.95, tar, 10)
  })
}

export function bremaud() {
  const { plate, stem } = place
  const frame = frames[plate]
  const [x, z] = toSite(plate, ...stem)
  const edge = shore(plate, place.gangway) - stem[1]
  group(x, water, z, frame.bearing, () => {
    hull()
    cabins()
    roof()
    rails()
    gear()
    gangway({
      x: place.gangway - stem[0],
      from: edge,
      to: -form.half,
      deck: deck + 0.12,
      wide: 1.5,
      paint: white,
      dark,
    })
    finish('plain', () => {
      rope([-1.9, 1.5, -2.8], [4.2, quay + 0.05, edge - 0.7], 0.5)
      rope([-long + 1, 1.5, -2.8], [-long - 4, quay + 0.05, edge - 0.7], 0.5)
      rope([1.6, 0.55, edge + 1.1], [1.9, quay, edge - 0.3], 0.1)
      rope([-29.5, 0.55, edge + 1.2], [-29, quay, edge - 0.3], 0.1)
    })
    skiff(1.7, edge + 1.1, 4, 4.8, 0x7e8a84, 0x9d8a69)
    skiff(-29.3, edge + 1.2, -3, 4.4, 0x5d6b62, 0x9d8a69)
    skiff(-34.4, edge + 1.45, 3, 6.2, 0xd8d1bf, 0x9d8a69, true)
  })
}
