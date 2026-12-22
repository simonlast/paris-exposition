import { frames, toSite } from '../albert/plan.ts'
import { heap } from '../flowerBeds.ts'
import { caneChair } from '../flowerBoat.ts'
import { backedPane, beam, both, box, drum, finish, group, oval, relief } from '../kit.ts'
import { Strips, type Outline } from './hullForm.ts'
import { gangway, hem, quay, rope, shore, skiff, water } from './parts.ts'
import { bremaud as place } from './plan.ts'

// The restaurant barge Brémaud. Hull, rooms and gangway are traced from the plan
// and the roof from the air, see plan.ts. No photograph from the ground is
// known: the woodwork between them is inferred from other restaurant boats of
// the time, and it carries no lettering. x runs back from the stem at 0 to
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
const room = { from: 8.4, to: 27 }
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
      for (const z of [2.62, 2.84, 3.06]) box(-long / 2, deck - 0.002, k * z, long - 4, 0.006, 0.012, 0x55452f)
  })
}

// A closed cabin wall with panels below and small-paned windows above.
function wall(from: number, to: number, z: number, k: number, lights: number) {
  const w = to - from,
    x = -(from + to) / 2,
    out = z + k * 0.03
  box(x, deck, z, w, eave - deck, 0.06, cream)
  box(x, deck, out + k * 0.01, w, 0.16, 0.05, green)
  box(x, deck + 0.94, out + k * 0.02, w, 0.06, 0.08, white)
  const bay = w / lights
  for (let i = 0; i < lights; i++) {
    const c = -(from + (i + 0.5) * bay),
      wide = bay - 0.42
    box(c, deck + 0.26, out, wide, 0.58, 0.03, white)
    box(c, deck + 0.32, out + k * 0.012, wide - 0.12, 0.46, 0.03, cream)
    window(c, out, k, wide, deck + 1.04, 1.32)
  }
  for (let i = 0; i <= lights; i++) box(-(from + i * bay), deck, out + k * 0.012, 0.13, eave - deck, 0.05, white)
}
function window(x: number, z: number, k: number, w: number, y: number, h: number) {
  backedPane(x, y, z + k * 0.004, w, h, 0.02, 0x2c3436)
  // Short lace-white curtains on a rail, drawn to the sides.
  for (const s of both) box(x + s * (w / 2 - 0.13), y, z + k * 0.018, 0.2, h * 0.98, 0.008, 0xd9d2c1)
  for (const s of both) box(x + (s * w) / 2, y - 0.03, z + k * 0.03, 0.06, h + 0.08, 0.06, white)
  for (const q of [y - 0.05, y + h]) box(x, q, z + k * 0.035, w + 0.12, 0.06, 0.08, white)
  const n = Math.max(2, Math.round(w / 0.34))
  for (let i = 1; i < n; i++) box(x - w / 2 + (w * i) / n, y, z + k * 0.026, 0.022, h, 0.022, white)
  for (const q of [0.3, 0.66]) box(x, y + h * q, z + k * 0.026, w, 0.022, 0.022, white)
}

// The open side of the dining room: a boarded parapet with a flower box, posts
// with curved brackets, and a scalloped cloth below the eaves.
function open(k: number) {
  const z = k * house.half
  const bays = 8,
    pitch = (room.to - room.from) / bays
  const breast = (from: number, to: number) => {
    const w = to - from,
      x = -(from + to) / 2
    if (w < 0.3) return
    box(x, deck, z, w, 0.84, 0.035, green)
    const n = Math.round(w / 0.17)
    for (let i = 0; i < n; i += 2)
      box(-(from + ((i + 0.5) * w) / n), deck + 0.08, z, w / n, 0.74, 0.05, white)
    box(x, deck, z, w, 0.09, 0.07, white)
    box(x, deck + 0.82, z, w, 0.06, 0.13, white)
  }
  for (let i = 0; i < bays; i++) {
    const a = room.from + i * pitch,
      b = a + pitch
    const way = k < 0 && a < door[1] && b > door[0]
    if (way) {
      breast(a, Math.max(a, door[0]))
      breast(Math.min(b, door[1]), b)
      for (const d of door) box(-d, deck, z, 0.09, 1.1, 0.09, white)
    } else {
      breast(a, b)
      flowers(-(a + b) / 2, k)
    }
  }
  for (let i = 0; i <= bays; i++) {
    const x = -(room.from + i * pitch)
    box(x, deck, z, 0.12, eave - deck, 0.12, white)
    box(x, eave - 0.52, z, 0.17, 0.05, 0.17, white)
    for (const s of both) {
      if ((s > 0 && !i) || (s < 0 && i === bays)) continue
      for (let j = 0; j < 5; j++) {
        const p = (t: number) => [0.06 + 0.52 * (1 - Math.cos((t * Math.PI) / 2)), eave - 0.6 + 0.52 * Math.sin((t * Math.PI) / 2)]
        const [d, y] = p(j / 5),
          [D, Y] = p((j + 1) / 5)
        beam(x + s * d, y, z, x + s * D, Y, z, 0.05, 0.05, white)
      }
    }
  }
  box(-(room.from + room.to) / 2, eave - 0.09, z, room.to - room.from, 0.1, 0.1, white)
}
function flowers(x: number, k: number) {
  const z = k * (house.half + 0.15)
  box(x, deck + 0.68, z, 1.72, 0.22, 0.2, green)
  for (const y of [0.68, 0.87]) box(x, deck + y, z + k * 0.012, 1.74, 0.025, 0.2, white)
  heap('boxShoot', x, z, 1.66, 0.26, {
    y: deck + 0.87,
    tall: 0.34,
    size: 0.62,
    step: 0.12,
    power: 8,
    dome: 0.25,
    lean: 0.6,
    wave: 0.35,
    colours: [0xc8463c, 0xd9685a, 0x5d6f38, 0x4d5f30, 0x6b7d42, 0xefe4d6],
  })
}

function table(x: number, z: number, turn: number) {
  group(x, deck, z, turn, () => {
    finish('plain', () => {
      box(0, 0.735, 0, 0.86, 0.012, 0.86, 0xf1ece0)
      for (const s of both) {
        box(s * 0.43, 0.44, 0, 0.012, 0.3, 0.86, 0xe9e3d5, 0, 0, s * 0.05)
        box(0, 0.44, s * 0.43, 0.86, 0.3, 0.012, 0xe9e3d5, 0, -s * 0.05)
      }
    })
    finish('paint', () => {
      box(0, 0, 0, 0.09, 0.72, 0.09, dark)
      box(0, 0, 0, 0.52, 0.04, 0.09, dark, 45)
      box(0, 0, 0, 0.52, 0.04, 0.09, dark, -45)
      // Plates, a carafe and glasses.
      for (const s of both) {
        drum(s * 0.27, 0.748, 0.02, 0.115, 0.014, 0xf7f3ea, 16, 1.15)
        drum(s * 0.2, 0.748, 0.21, 0.03, 0.12, 0xc9d2cd, 10, 1.2)
      }
      drum(0.03, 0.748, -0.16, 0.055, 0.17, 0xb9c6c0, 12, 0.6)
      drum(0.03, 0.918, -0.16, 0.024, 0.09, 0xb9c6c0, 10, 1.2)
      for (const s of both)
        relief('delices-cane-chair', caneChair, s * 0.78, 0, 0.03 * s, 0.96, 0.96, 0.96, 0xcbb487, s > 0 ? 0 : 180)
    })
  })
}

function inside() {
  finish('timber', () => {
    for (let i = 0; i < 14; i++)
      box(-(room.from + room.to) / 2, deck, -house.half + ((i + 0.5) * 2 * house.half) / 14, room.to - room.from, 0.012, (2 * house.half) / 14 - 0.008, i % 3 ? 0xa28357 : 0x957849)
  })
  finish('paint', () => {
    // Boarded ceiling with beams and globes.
    box(-(room.from + room.to) / 2, eave - 0.02, 0, room.to - room.from, 0.03, 2 * house.half, 0xe9e1cd)
    for (let i = 1; i < 8; i++) box(-(room.from + (i * (room.to - room.from)) / 8), eave - 0.14, 0, 0.09, 0.13, 2 * house.half, white)
    for (const u of [9.5, 12, 14.3, 16.6, 21.3, 23.6, 25.9]) {
      drum(-u, eave - 0.52, 0, 0.012, 0.5, 0xa98a4c, 8)
      drum(-u, eave - 0.55, 0, 0.07, 0.06, 0xa98a4c, 14)
      oval(-u, eave - 0.8, 0, 0.26, 0.26, 0.26, 0xf6efdc)
    }
    // Cabin ends toward the room, with a sideboard before the kitchen.
    for (const [u, s] of [
      [room.from, -1],
      [room.to, 1],
    ]) {
      box(-u, deck, 0, 0.07, eave - deck, 2 * house.half, cream)
      const f = -u + s * 0.05
      box(f, deck, 0, 0.04, 0.16, 4.5, green)
      box(f, deck + 0.95, 0, 0.05, 0.07, 4.5, white)
      for (const z of [-1.65, 0, 1.65]) {
        box(f, deck + 0.24, z, 0.035, 0.62, 1.3, white)
        box(f, deck + 1.16, z, 0.035, 1.35, 1.3, white)
        box(f + s * 0.01, deck + 1.22, z, 0.035, 1.23, 1.18, z ? 0xd8ccb0 : dark)
      }
    }
    box(-room.to + 0.62, deck, -1.2, 0.55, 0.98, 1.9, dark)
    box(-room.to + 0.62, deck + 0.98, -1.2, 0.62, 0.05, 2, 0xd9d0bd)
  })
  for (const [i, u] of [9.9, 12.2, 14.5, 20.6, 22.9, 25.2].entries())
    for (const k of both) table(-u, k * 1.42, k * 3 + i * 2 - 5)
  for (const u of [16.8, 18.7]) table(-u, 1.42, u - 16)
}

function cabins() {
  finish('paint', () => {
    for (const k of both) {
      wall(house.from + 0.9, room.from, k * house.half, k, 2)
      wall(room.to, house.to, k * house.half, k, 1)
      open(k)
    }
    // The bow end is a bay with canted sides, the stern end has a door.
    const f = -(house.from + 0.9)
    box(f, deck, 0, 0.06, eave - deck, 2 * house.half, cream)
    group(f, 0, 0, 90, () => {
      for (const x of [-1.45, 1.45]) {
        window(x, -0.03, -1, 1.1, deck + 1.04, 1.32)
        box(x, deck + 0.26, -0.03, 1.1, 0.58, 0.03, white)
      }
      leaf(0, -0.03, -1)
      box(0, deck, -0.04, 2 * house.half, 0.16, 0.05, green)
    })
    const b = -house.to
    box(b, deck, 0, 0.06, eave - deck, 2 * house.half, cream)
    group(b, 0, 0, 90, () => {
      leaf(-1.2, 0.03, 1)
      window(0.9, 0.03, 1, 1.5, deck + 1.04, 1.1)
      box(0, deck, 0.04, 2 * house.half, 0.16, 0.05, green)
    })
  })
}
function leaf(x: number, z: number, k: number) {
  box(x, deck + 0.05, z + k * 0.02, 1, 2.2, 0.06, white)
  box(x, deck + 0.05, z + k * 0.035, 0.84, 2.1, 0.05, green)
  for (const s of both) box(x + s * 0.2, deck + 0.24, z + k * 0.05, 0.3, 0.6, 0.04, 0x446a55)
  backedPane(x, deck + 1.02, z + k * 0.065, 0.66, 0.96, 0.02, 0x2c3436)
  box(x, deck + 1.02, z + k * 0.075, 0.025, 0.96, 0.02, white)
  drum(x + 0.34, deck + 0.98, z + k * 0.09, 0.03, 0.05, 0xb08d45, 10)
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
        box(-u, eave - 0.05, (q * house.half * 1.02), 0.05, 0.12 + rise * (1 - (q * 0.79) ** 2), house.half / n + 0.01, cream)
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
    for (const k of both) for (const u of [32.1, 33.7]) box(-u, deck, k * 2.75, 0.09, eave - deck + 0.03, 0.09, white)
  })
  finish('plain', () => {
    const arch = (t: number) => rise * (1 - (2 * t - 1) ** 2)
    for (const k of both)
      relief('bremaud-hem', () => hem(28.8, 0.24, 0.17, 0.09, () => 0), -18.9, eave + 0.05, k * (half + 0.005), 1, 1, 1, 0xe9dfc8)
    relief('bremaud-end', () => hem(5.9, 0.24, 0.17, 0.09, arch), -34.01, eave + 0.06, 0, 1, 1, 1, 0xe9dfc8, 90)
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
      if (k > 0) for (const h of [0.3, 0.62, 0.93]) beam(-long + 0.06, y + h, -0.5, -long + 0.06, y + h, 0.5, 0.03, 0.03, white)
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
    // The rudder and its long tiller.
    box(-long - 0.62, -0.6, 0, 1.15, 1.75, 0.1, green)
    drum(-long - 0.06, -0.6, 0, 0.06, 2.6, tar, 10)
    beam(-long + 1.2, 2.05, 0.2, -long - 2.6, 1.86, -0.05, 0.09, 0.09, dark)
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
    inside()
    roof()
    rails()
    gear()
    gangway({ x: place.gangway - stem[0], from: edge, to: -form.half, deck: deck + 0.12, wide: 1.5, paint: white, dark })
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
