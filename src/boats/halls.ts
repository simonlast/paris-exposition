import * as T from 'three'
import { frames, toSite } from '../albert/plan.ts'
import { backedPane, both, box, drum, finish, group, relief } from '../kit.ts'
import { Strips, type Outline } from './hullForm.ts'
import { gangway, quay, rope, shore, water } from './parts.ts'
import { halls as place } from './plan.ts'

// The exhibition barge without a name on the plans. From the air it carries two
// white blocks with raised fins, a white gabled hall between them, a longer
// grey-roofed hall with tall openings to the west, white steps down to the bow
// and an open platform with a white bulwark to the east. The mouldings, doors
// and window bars are inferred. x runs back from the bow, east, to negative.
const plaster = 0xece6d8,
  shade = 0xd9d2c2,
  tar = 0x25221f,
  grey = 0xa9a69d,
  dark = 0x3b3a36,
  brass = 0xa78a4d
const { long } = place
const form: Outline = { long, half: 3.05, bow: 4.2, stern: 0.9, full: 2.2 }
// An empty barge rides high, which also keeps the short gangways easy.
const deck = 1.7
const top = (u: number) => 1.72 + 0.55 * Math.exp(-u / 3)
const wide = 2.8
const west = { from: 12.4, to: 28 },
  first = { from: 28, to: 31.9 },
  east = { from: 31.9, to: 40.2 },
  second = { from: 40.2, to: 44.1 }

function hull() {
  const s = new Strips(form)
  for (const k of both) {
    s.course('tar', k, 0, long, -0.6, 1.1, -0.15, 0)
    s.course('grey', k, 0, long, 1.1, top)
    s.strake('white', k, 0.02, long, 1.06, 0.1, 0.05)
    s.strake('white', k, 0.02, long, top, 0.08, 0.06, -0.14)
    for (const y of [0.24, 0.52, 0.8]) s.course('seam', k, 0.1, long, y, y + 0.012, 0.003)
    s.course('grey', -k, 0.02, long, deck - 0.05, top, -0.13)
    // The bulwark round the eastern platform.
    s.course('white', k, second.to, long, 1.8, 2.76, -0.04)
    s.course('white', -k, second.to, long, deck, 2.76, -0.14)
    s.strake('white', k, second.to, long, 2.74, 0.08, 0.02, -0.2)
  }
  s.deck('planks', 0.04, long, deck, 0.1)
  s.hang('halls', {
    tar: [tar, 'paint'],
    seam: [0x3d3934, 'paint'],
    grey: [0x8f9490, 'paint'],
    white: [plaster, 'paint'],
    planks: [0x8a765c, 'timber'],
  })
  finish('plain', () => {
    // The blunt end of the hull behind the platform.
    box(-long + 0.02, -0.6, 0, 0.06, 2.3, 0.7, tar)
    box(-long + 0.06, deck, 0, 0.1, 1.12, 0.7, plaster)
  })
}

// A white block between two fins that stand above its roof.
function block({ from, to }: { from: number; to: number }, gate: number, outer: number) {
  const x = -(from + to) / 2,
    w = to - from
  finish('plain', () => {
    box(x, deck, 0, w, 3.72, 2 * wide + 0.12, plaster)
    box(x, deck + 3.72, 0, w - 0.3, 0.06, 2 * wide - 0.2, 0xe2dccd)
    for (const u of [from + 0.13, to - 0.13]) {
      box(-u, deck, 0, 0.32, 4.1, 2 * wide + 0.42, plaster)
      box(-u, deck + 4.1, 0, 0.32, 0.36, 2 * wide - 0.5, plaster)
      box(-u, deck + 4.46, 0, 0.32, 0.36, 2 * wide - 1.5, plaster)
    }
    for (const k of both) {
      // A plinth, three grooves below the cornice and a stepped surround.
      const z = k * (wide + 0.06)
      box(x, deck, z + k * 0.04, w - 0.62, 0.22, 0.1, shade)
      for (const y of [3.18, 3.32, 3.46]) box(x, deck + y, z + k * 0.02, w - 0.62, 0.06, 0.06, plaster)
      for (const [s, d] of [
        [1, 0.05],
        [0.88, 0.1],
      ])
        for (const e of both) box(gate + e * (0.92 * s), deck, z + k * (d / 2), 0.14, 2.46 + s * 0.4, d, plaster)
      box(gate, deck + 2.56, z + k * 0.06, 1.98, 0.3, 0.14, plaster)
    }
  })
  finish('paint', () => {
    for (const k of both) door(gate, k * (wide + 0.07), k)
    // Doors onto the open deck.
    if (outer) group(outer > 0 ? -from + 0.03 : -to - 0.03, 0, 0, 90, () => door(0, 0, outer > 0 ? -1 : 1))
  })
}
function door(x: number, z: number, k: number) {
  box(x, deck + 0.02, z, 1.56, 2.5, 0.04, dark)
  for (const s of both) {
    box(x + s * 0.385, deck + 0.04, z + k * 0.015, 0.74, 2.44, 0.05, 0x55564f)
    backedPane(x + s * 0.385, deck + 0.5, z + k * 0.034, 0.52, 1.82, 0.02, 0x2c3436)
    for (const y of [0.92, 1.42, 1.92]) box(x + s * 0.385, deck + y, z + k * 0.044, 0.52, 0.02, 0.016, brass)
    box(x + s * 0.385, deck + 0.14, z + k * 0.044, 0.52, 0.24, 0.014, 0x66675f)
    drum(x + s * 0.07, deck + 0.95, z + k * 0.07, 0.014, 0.42, brass, 8)
  }
}

function westHall() {
  const { from, to } = west
  const x = -(from + to) / 2,
    w = to - from
  const eave = deck + 3.05
  const bays = 6,
    pitch = (w - 0.5) / bays
  finish('plain', () => {
    box(x, eave, 0, w, 0.24, 2 * wide + 0.16, plaster)
    box(x, eave + 0.24, 0, w, 0.07, 2 * wide + 0.34, plaster)
    box(-from - 0.12, deck, 0, 0.3, 4.05, 2 * wide + 0.42, plaster)
    box(-from - 0.12, deck + 4.05, 0, 0.3, 0.32, 2 * wide - 0.7, plaster)
    for (const k of both) {
      const z = k * wide
      for (let i = 0; i <= bays; i++) box(-(from + 0.4 + i * pitch), deck, z, 0.78, 3.06, 0.24, plaster)
      box(x, deck, z, w, 0.62, 0.2, plaster)
      for (let i = 0; i < bays; i++) {
        const c = -(from + 0.4 + (i + 0.5) * pitch)
        box(c, deck + 0.6, z + k * 0.05, pitch - 0.7, 0.07, 0.24, shade)
        relief('halls-head', head, c, deck + 2.42, z - 0.12, 1, 1, 1, plaster)
      }
    }
  })
  finish('zinc', () => {
    box(x - 0.1, eave + 0.31, 0, w - 0.3, 0.05, 2 * wide + 0.2, grey)
    for (let i = 1; i < 16; i++) box(-(from + 0.2 + (i * (w - 0.3)) / 16), eave + 0.36, 0, 0.035, 0.03, 2 * wide + 0.16, 0x9a978e)
  })
  finish('paint', () => {
    for (const k of both)
      for (let i = 0; i < bays; i++) {
        const c = -(from + 0.4 + (i + 0.5) * pitch),
          half = (pitch - 0.78) / 2
        const z = k * (wide - 0.04)
        backedPane(c, deck + 0.62, z, 2 * half, 2.44, 0.02, 0x2c3436)
        for (const s of [-1, -0.34, 0.34, 1]) box(c + s * half * 0.99, deck + 0.62, z + k * 0.025, Math.abs(s) === 1 ? 0.06 : 0.032, 2.44, 0.035, dark)
        for (const y of [0.64, 1.2, 1.78, 2.36]) box(c, deck + y, z + k * 0.025, 2 * half, 0.032, 0.035, dark)
      }
  })
}
// The solid above a round-headed opening, 1.77 m wide.
const span = (west.to - west.from - 0.5) / 6 - 0.78
function head() {
  const s = new T.Shape()
  const r = span / 2 + 0.01,
    rise = 0.5
  s.moveTo(-r, 0)
  s.lineTo(-r, 0.66)
  s.lineTo(r, 0.66)
  s.lineTo(r, 0)
  for (let i = 1; i <= 18; i++) {
    const a = (i / 18) * Math.PI
    s.lineTo(r * Math.cos(a), rise * Math.sin(a))
  }
  const g = new T.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false })
  g.name = 'Hall window head'
  return g
}

function eastHall() {
  const { from, to } = east
  const x = -(from + to) / 2,
    w = to - from
  const eave = deck + 2.95
  finish('plain', () => {
    for (const k of both) {
      const z = k * (wide - 0.1)
      box(x, deck, z, w, 2.98, 0.2, shade)
      box(x, deck, z + k * 0.05, w, 0.24, 0.2, plaster)
      box(x, eave - 0.12, z + k * 0.05, w, 0.14, 0.22, plaster)
      // Closed on the plan: tall sunk panels between flat strips.
      for (let i = 0; i <= 5; i++) box(-(from + 0.16 + (i * (w - 0.32)) / 5), deck, z + k * 0.04, 0.34, 2.86, 0.2, plaster)
      relief('halls-roof', () => slope(w, wide + 0.18), x, eave, 0, 1, 1, 1, 0xf0ece1, k > 0 ? 0 : 180)
    }
    box(x, eave + 0.74, 0, w, 0.06, 0.2, plaster)
  })
}
function slope(w: number, half: number) {
  // One side of the gabled roof, sagging a little between its rafters.
  const v: number[] = []
  const n = 24,
    m = 4
  const p = (i: number, j: number) => {
    const t = j / m
    const sag = 0.025 * Math.sin(Math.PI * t) * (1 - Math.cos((2 * Math.PI * i) / 4)) * 0.5
    return [-w / 2 + (w * i) / n, 0.76 * (1 - t) - sag, half * t]
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]
      for (const k of [0, 1, 2, 0, 2, 3]) v.push(...q[k])
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  g.name = 'Hall roof'
  return g
}

function ends() {
  finish('plain', () => {
    // White steps from the western hall down to the bow.
    box(-10.9, deck, 0, 2.8, 2.2, 4.7, plaster)
    box(-10.9, deck + 2.2, 0, 2.95, 0.1, 4.85, shade)
    box(-8.6, deck, 0, 1.8, 1.25, 3.5, plaster)
    box(-8.6, deck + 1.25, 0, 1.95, 0.08, 3.65, shade)
  })
  finish('paint', () => {
    for (const k of both)
      for (const x of [-11.5, -10.3]) {
        backedPane(x, deck + 1.12, k * 2.36, 0.62, 0.62, 0.02, 0x2c3436)
        for (const s of both) box(x + s * 0.33, deck + 1.08, k * 2.38, 0.05, 0.7, 0.05, dark)
        for (const y of [1.08, 1.74]) box(x, deck + y, k * 2.38, 0.7, 0.05, 0.05, dark)
      }
    // Hatch, windlass, bitts and a coil of rope on the bow.
    box(-5.6, deck, 0, 2.2, 0.36, 1.9, 0x6d7570)
    box(-5.6, deck + 0.36, 0, 2.3, 0.05, 2, 0x555c58)
    for (const z of [-0.45, 0.45]) box(-3.2, deck, z, 0.3, 0.72, 0.09, dark)
    group(-3.2, deck + 0.52, 0, 0, () => box(0, -0.12, 0, 0.24, 0.24, 1.1, 0x5b5148))
    for (const u of [4.2, long - 0.95])
      for (const k of both) {
        drum(-u, deck, k * 2.25, 0.095, 0.42, tar, 12)
        drum(-u, deck + 0.42, k * 2.25, 0.13, 0.05, tar, 12)
      }
    for (let i = 0; i < 4; i++) drum(-4, deck + i * 0.045, 1.2, 0.27 - 0.012 * i, 0.05, 0xa89468, 18)
    drum(-1.2, deck, 0, 0.05, 6.2, plaster, 12, 0.5)
    drum(-1.2, deck + 6.2, 0, 0.09, 0.04, brass, 12)
    // The rudder hangs at the eastern end.
    box(-long - 0.5, -0.6, 0, 1, 1.5, 0.1, tar)
  })
}

export function hallBarge() {
  const { plate, stem } = place
  const [x, z] = toSite(plate, ...stem)
  const gates = place.gangways.map((at) => at - stem[0])
  // The bow points west, so the boat turns its back: its own +z is the quay.
  group(x, water, z, frames[plate].bearing + 180, () => {
    hull()
    westHall()
    block(first, -gates[0], 0)
    eastHall()
    block(second, -gates[1], -1)
    ends()
  })
  group(x, water, z, frames[plate].bearing, () => {
    for (const at of gates) {
      const edge = shore(plate, stem[0] + at) - stem[1]
      gangway({ x: at, from: edge, to: -form.half, deck: deck + 0.1, wide: 1.5, paint: plaster, dark: tar })
    }
    const edge = shore(plate, stem[0]) - stem[1]
    finish('plain', () => {
      rope([4.2, 2.1, -2.25], [-2.5, quay + 0.05, edge - 0.6], 0.3)
      rope([long - 0.95, 2.1, -2.25], [long + 4, quay + 0.05, edge - 0.4], 0.3)
    })
  })
}
