import { Vector3 } from 'three'
import { Form, type XYZ } from '../cours/form.ts'

// Mallet-Stevens's Pavillon des Renseignements et du Tourisme. The official
// floor plan (report, plan VII, G. 64) gives every wall and the four feet of
// the tower. Heights were solved from plate CNAM-II-6 and the air photograph
// A-144_0025 together, to about 2 pixels. The architect's perspective gives
// the red. See research/atlas/tourism.md.
// The origin is the axis of the tower on the ground, x east, z south.
export const tourist = {
  blade: { half: 2.17, south: 2.5, north: 2.5, thick: 0.2, east: 24.3, tip: 24.3 },
  clock: { half: 1.24, plane: 1.24, foot: 23.28, top: 29.08, hub: 27.94, dial: 0.95 },
  // Upper sides of the three platforms over the entrance.
  eaves: [2.8, 3.78, 4.74],
  porch: { left: -2.1, right: 2.58, front: 2.95, back: -2.7 },
  hall: { left: -5.8, right: 4.2, far: -28.1, near: -5.4, top: 3.95 },
  nave: { left: -3.1, right: 2.15, far: -24.6, top: 7.2, glass: 5.1 },
  // Covered stand for motor coaches beside the entrance.
  garage: { left: -6.1, front: 5.1, wall: 3, back: -2.9, top: 4.74 },
}
// Board of services over the entrance.
export const notice = { left: -2.24, right: -0.1, top: 7.84, face: 2.46 }
const { blade, clock, eaves, porch, hall, nave, garage } = tourist
// Half the width of the open pair of doors.
const door = 1.12

const white = 0xe6e4dc,
  soft = 0xeeeae0,
  red = 0xa63a2b,
  letter = 0x9a3024,
  frame = 0x3d4242,
  dark = 0x2b2f2f

// Thin walls and slabs of cement, with a crisp edge.
const wall = (f: Form, l: number, r: number, b: number, t: number, z0: number, z1: number) =>
  f.box((l + r) / 2, b, (z0 + z1) / 2, r - l, t - b, z1 - z0, 0.012)

function clockTower(f: Form) {
  f.use('plaster', white)
  const t = blade.thick / 2,
    roof = eaves[2]
  // Two crossed blades. At the ground each stands on a pair of short feet and
  // the crossing is open.
  wall(f, -blade.half, blade.half, roof, blade.east, -t, t)
  wall(f, -t, t, roof, blade.tip, t, blade.south)
  wall(f, -t, t, roof, blade.tip, -blade.north, -t)
  for (const s of [-1, 1]) {
    f.box(s * (blade.half - 0.4), 0, 0, 0.8, roof, 2 * t, 0.012)
    f.box(0, 0, s * (blade.south - 0.4), 2 * t, roof, 0.8, 0.012)
  }
  // The head: two clock slabs, joined by the blade between them.
  const { half, plane, foot, top } = clock
  for (const s of [-1, 1]) f.box(0, foot, s * (plane - 0.08), 2 * half, top - foot, 0.16, 0.012)
  wall(f, -t, t, blade.tip, top, 0.16 - plane, plane - 0.16)
  // Blade across the head, behind the platforms.
  wall(f, -half + 0.12, half - 0.12, blade.east, top - 0.35, -t, t)
  // Four platforms on each side, open between the clocks.
  for (const y of [25.28, 26.21, 27.17, 28.14])
    for (const s of [-1, 1]) f.box(s * 0.93, y, 0, 1.5, 0.1, 2 * plane - 0.32, 0.01)
  // Four small platforms in each angle of the cross, right under the clocks.
  for (const y of [21.8, 22.27, 22.72, 23.17])
    for (const s of [-1, 1])
      for (const e of [-1, 1]) f.box(e * (t + 0.54), y, s * (t + 0.57), 1.08, 0.08, 1.14, 0.008)

  // Dial of round studs, with plain hands. South at a quarter past ten, as in
  // the plate. The north face showed the same time.
  for (const s of [0, 180])
    f.at(0, clock.hub, 0, s, () => {
      f.use('metal', letter)
      const z = plane
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6
        f.at(Math.sin(a) * clock.dial, Math.cos(a) * clock.dial, z, 0, () => stud(f, 0.062))
      }
      const hand = (hour: number, long: number, tail: number, w: number, at: number) => {
        const a = (hour * Math.PI) / 6
        f.bar(
          [-Math.sin(a) * tail, -Math.cos(a) * tail, z + at],
          [Math.sin(a) * long, Math.cos(a) * long, z + at],
          w,
          0.025,
        )
      }
      f.use('metal', dark)
      hand(10.25, 0.58, 0.14, 0.12, 0.07)
      hand(3.15, 0.84, 0.17, 0.1, 0.1)
      f.at(0, 0, z, 0, () => stud(f, 0.075, 0.13))
    })

  // Searchlights on the two fins throw their light up at the head. The plate
  // shows the southern one, and none on the wide blade.
  for (const [x, z, turn] of [
    [0, blade.south - 0.22, 180],
    [0, 0.22 - blade.north, 0],
  ])
    f.at(x, blade.tip, z, turn, () => searchlight(f))
}
// Round stud on a wall that faces +z.
function stud(f: Form, r: number, deep = 0.045) {
  const n = 14
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n,
      b = ((i + 1) * 2 * Math.PI) / n
    const p = (q: number, z: number): XYZ => [r * Math.cos(q), r * Math.sin(q), z]
    f.tri([0, 0, deep], p(a, deep), p(b, deep))
    f.quad(p(a, 0), p(b, 0), p(b, deep), p(a, deep))
  }
}
function searchlight(f: Form) {
  f.use('metal', dark)
  f.box(0, 0, 0, 0.26, 0.03, 0.18, 0.005)
  for (const s of [-1, 1]) f.bar([s * 0.14, 0.02, 0], [s * 0.17, 0.33, 0], 0.03, 0.02)
  // Drum, tipped back to look upwards.
  f.at(
    0,
    0.32,
    0,
    0,
    () => {
      const n = 16
      const ring = (z: number, r: number) =>
        Array.from({ length: n + 1 }, (_, i): XYZ => {
          const a = (i * 2 * Math.PI) / n
          return [r * Math.cos(a), r * Math.sin(a), z]
        })
      const rows = [
        ring(-0.17, 0.06),
        ring(-0.12, 0.14),
        ring(0.1, 0.155),
        ring(0.12, 0.17),
        ring(0.15, 0.17),
      ]
      for (let k = 1; k < rows.length; k++)
        for (let i = 0; i < n; i++)
          f.quad(rows[k - 1][i], rows[k - 1][i + 1], rows[k][i + 1], rows[k][i])
      for (let i = 0; i < n; i++) f.tri([0, 0, -0.17], rows[0][i + 1], rows[0][i])
      f.use('metal', 0xb9bcb4)
      for (let i = 0; i < n; i++) f.tri([0, 0, 0.13], rows[4][i], rows[4][i + 1])
    },
    -0.85,
  )
}

// The words are in signs/tourism.ts.
function board(f: Form) {
  const { left: l, right: r, top: t } = notice,
    b = eaves[2]
  f.use('plaster', white)
  wall(f, l, r, b, t, notice.face - 0.1, notice.face)
}

// Steel window or door: outer frame, bars and glass, over a dim room.
function light(
  f: Form,
  l: number,
  r: number,
  b: number,
  t: number,
  z: number,
  uprights: number[],
  rows: number,
) {
  f.use('metal', frame)
  const w = 0.05
  f.box((l + r) / 2, b, z, r - l, w, 0.06, 0.004)
  f.box((l + r) / 2, t - w, z, r - l, w, 0.06, 0.004)
  for (const x of [l + w / 2, r - w / 2]) f.box(x, b, z, w, t - b, 0.06, 0.004)
  for (const x of uprights) f.box(x, b, z, 0.055, t - b, 0.06, 0.004)
  for (let i = 1; i < rows; i++) f.box((l + r) / 2, b + ((t - b) * i) / rows, z, r - l, 0.026, 0.045)
  f.use('pane', 0x9aa8a4)
  f.quad([l, b, z], [r, b, z], [r, t, z], [l, t, z])
}

// Wall that runs north to south, cast in one piece round its openings.
function pierced(
  f: Form,
  l: number,
  r: number,
  top: number,
  z0: number,
  z1: number,
  openings: number[][],
) {
  f.at(r, 0, 0, -90, () =>
    f.slab(
      [
        [-z1, 0],
        [-z0, 0],
        [-z0, top],
        [-z1, top],
      ],
      l - r,
      r - l,
      openings.map(([a, b, foot, head]) => [
        [-b, foot],
        [-a, foot],
        [-a, head],
        [-b, head],
      ]),
      true,
    ),
  )
  f.quad([l, top, z1], [r, top, z1], [r, top, z0], [l, top, z0])
}

function entrance(f: Form) {
  const { left, right, front, back } = porch
  // Low platform of the porch.
  f.use('stone', 0xcfc9bc)
  f.box((left + right) / 2, 0, (front + back) / 2, right - left, 0.13, front - back, 0.015)
  f.use('stone', 0x8f8a80)
  for (let x = left + 0.6; x < right - 0.1; x += 0.6)
    f.box(x, 0.128, (front + back) / 2, 0.006, 0.004, front - back)
  for (let z = back + 0.6; z < front - 0.1; z += 0.6)
    f.box((left + right) / 2, 0.128, z, right - left, 0.004, 0.006)
  // Three thin platforms pass round the blades of the tower.
  f.use('plaster', white)
  for (const y of eaves) wall(f, left - 0.02, right, y - 0.1, y, back, front)
  // Low white reflectors near the front edge, two on each of the lower
  // platforms. The plate shows only their outline.
  f.use('metal', 0xe6e2d8)
  for (const y of [eaves[0], eaves[1]])
    for (const x of [-1.28, 1.04])
      f.lathe(
        x,
        2.45,
        [
          [y, 0.07],
          [y + 0.03, 0.07],
          [y + 0.05, 0.15],
          [y + 0.12, 0.215],
          [y + 0.13, 0.215],
          [y + 0.125, 0.2],
          [y + 0.065, 0.13],
          [y + 0.055, 0],
        ],
        24,
      )
  // Wall between the porch and the coach stand, with its little window.
  const [w0, w1] = [left - 0.2, left]
  const win = { a: 0.88, b: 1.66, foot: 1.6, top: 2.28 }
  pierced(f, w0, w1, eaves[2], back, front, [[win.a, win.b, win.foot, win.top]])
  f.at((w0 + w1) / 2, 0, (win.a + win.b) / 2, 90, () =>
    light(f, -0.39, 0.39, win.foot, win.top, 0, [], 2),
  )
  // Entrance hall: a tall white block behind the tower.
  f.use('plaster', white)
  const top = nave.top
  wall(f, left - 0.4, right - 0.3, eaves[2], top, back - 0.2, back)
  for (const x of [left - 0.4, right - 0.3])
    wall(f, x - 0.1, x + 0.1, eaves[2] - 1, top, hall.near, back - 0.1)
  wall(f, left - 0.4, right - 0.3, top - 1.5, top - 1.4, hall.near, back - 0.1)
  // Glass screen with level bars at the back of the porch. The middle pair of
  // doors stands open.
  const at = back - 0.08,
    high = 2.7
  wall(f, left, right, eaves[0] - 0.1, eaves[2], back - 0.16, back - 0.02)
  light(f, left, -door, 0.13, high, at, [], 5)
  light(f, door, right, 0.13, high, at, [], 5)
  f.use('metal', frame)
  f.box(0, high - 0.05, at, 2 * door, 0.05, 0.06, 0.004)
  for (const s of [-1, 1])
    f.at(s * door, 0, at - 0.03, s * 84, () => {
      const [l, r] = s > 0 ? [-door + 0.02, 0] : [0, door - 0.02]
      light(f, l, r, 0.15, high - 0.06, 0, [], 5)
      f.use('metal', 0xb7b2a4)
      for (const d of [-0.05, 0.05])
        f.box(s > 0 ? l + 0.09 : r - 0.09, 0.95, d, 0.022, 0.55, 0.03, 0.004)
    })
  // Vestibule with a sunk mat, as on the floor plan.
  const near = hall.near
  f.use('stone', 0xb9b2a3)
  f.box((left + right) / 2, 0, (back + near) / 2, right - left, 0.13, back - near)
  f.use('weave', 0x6b5a44)
  f.box(0.1, 0.12, (back + near) / 2, 3.6, 0.016, 1.9, 0.004)
  f.use('plaster', white)
  wall(f, left - 0.1, left, 0, 3, near, back)
  wall(f, right, right + 0.1, 0, 3, near, back)
  wall(f, left, right, 2.95, 3.05, near, back)
}

function coaches(f: Form) {
  const { left, front, wall: end, back, top } = garage
  const right = porch.left - 0.2,
    roof = eaves[1]
  // Outer wall, white without and red within, with two tall slots.
  f.use('plaster', white)
  const slots = [
    [-1.75, -1.2],
    [0.35, 0.9],
  ]
  const cuts = slots.map(([a, b]) => [a, b, 1.65, 3.15])
  pierced(f, left - 0.2, left, top, hall.near, end, cuts)
  wall(f, left, right, 0, top, back - 0.18, back)
  wall(f, left, right, 4.3, 4.42, hall.near, back - 0.18)
  f.use('plaster', red)
  pierced(f, left, left + 0.024, roof - 0.1, back, end - 0.02, cuts)
  f.box((left + right) / 2, 0, back + 0.012, right - left, roof - 0.1, 0.024)
  // Flat roof that runs out far beyond the walls.
  f.use('plaster', white)
  wall(f, left - 0.22, right + 0.03, roof - 0.12, roof, back, front)
  // A parapet as high as the porch runs along its front, cut by one slot.
  for (const [l, r] of [
    [left - 0.2, left + 1.07],
    [left + 1.26, right],
  ])
    wall(f, l, r, roof, top, end - 0.16, end)
  wall(f, left + 1.07, left + 1.26, roof, roof + 0.16, end - 0.16, end)
  f.use('stone', 0xb9b3a6)
  f.box((left + right) / 2, 0, (back + end) / 2, right - left, 0.04, end - back)
}

// The public walks down the middle under the skylight, between two long
// counters. The plan draws both, with a lobby at either end. Their fronts, the
// slim posts and the slabs of the floor are inferred.
function interior(f: Form) {
  const { left, right, near, far } = hall,
    n = nave
  const inside = 0.13
  f.use('stone', 0xb9b2a3)
  // It meets the floor of the vestibule, without a slot at the door.
  f.box((left + right) / 2, 0, (far + 0.1 + near) / 2, right - left - 0.4, inside, near - far - 0.1)
  f.use('stone', 0x7f796d)
  for (let z = near - 0.8; z > n.far; z -= 0.8)
    f.box((n.left + n.right) / 2, inside, z, n.right - n.left - 0.1, 0.002, 0.006)
  for (let x = n.left + 0.4; x < n.right; x += 0.8)
    f.box(x, inside, (n.far + near) / 2, 0.006, 0.002, near - n.far)
  f.use('plaster', white)
  // Aisle ceilings, and the edge of the high middle.
  const ceiling = (l: number, r: number, a: number, b: number) =>
    f.box((l + r) / 2, 3.46, (a + b) / 2, r - l, 0.08, b - a)
  ceiling(left + 0.2, n.left - 0.2, far + 0.2, near - 0.2)
  ceiling(n.right + 0.2, right - 0.2, far + 0.2, near - 0.2)
  ceiling(n.left - 0.2, n.right + 0.2, far + 0.2, n.far - 0.2)
  for (const s of [-1, 1]) {
    const wallAt = s < 0 ? n.left - 0.1 : n.right + 0.1
    wall(f, wallAt - 0.1, wallAt + 0.1, 3.3, 3.62, n.far, near)
    for (let i = 0; i <= 4; i++) {
      const z = near - 0.15 - ((near - n.far - 0.3) * i) / 4
      f.use('plaster', white)
      f.box(wallAt, inside, z, 0.16, 3.2, 0.16, 0.012)
    }
    // Counter: recessed foot, flush front, dark top.
    const [a, b] = [n.far + 0.1, near - 0.3]
    const x = wallAt + s * 0.05
    f.use('wood', 0x2f2b27)
    f.box(x, inside, (a + b) / 2, 0.34, 0.1, b - a)
    f.use('wood', 0xb58a55)
    const bays = 12
    for (let i = 0; i < bays; i++) {
      const w = (b - a) / bays
      f.box(x, inside + 0.1, a + (i + 0.5) * w, 0.42, 0.86, w - 0.012, 0.006)
    }
    f.use('wood', 0x3a2f27)
    f.box(x - s * 0.03, inside + 0.96, (a + b) / 2, 0.56, 0.05, b - a + 0.04, 0.01)
  }
  // Ends of the high room over the two lobbies.
  f.use('plaster', white)
  wall(f, n.left, n.right, 2.95, n.glass, near - 0.16, near - 0.02)
  wall(f, n.left, n.right, 2.95, n.glass, n.far - 0.12, n.far + 0.02)
  for (const [l, r] of [
    [n.left - 0.2, -1.95],
    [1.95, n.right + 0.2],
  ])
    for (const z of [near - 0.09, n.far - 0.05]) wall(f, l, r, inside, 3, z - 0.07, z + 0.07)
  // Far lobby with its own mat.
  f.use('weave', 0x6b5a44)
  f.box(0, inside, (far + n.far) / 2 - 0.05, 3.3, 0.012, 1.9, 0.004)
}

function bookingHall(f: Form) {
  const { left, right, far, near, top } = hall
  f.use('plaster', white)
  const t = 0.2,
    [b0, b1] = [2.95, 3.62]
  // Side aisles. A ribbon of glass runs all the way round under the coping.
  const run = (l: number, r: number) => {
    f.use('plaster', white)
    f.box((l + r) / 2, 0, -t / 2, r - l, b0, t, 0.012)
    f.box((l + r) / 2, b1, -t / 2, r - l, top - b1, t, 0.012)
    f.use('plaster', soft)
    f.box((l + r) / 2, 0, 0.012, r - l, 0.28, 0.03, 0.006)
    f.box((l + r) / 2, b0 - 0.03, 0.03, r - l, 0.05, 0.1, 0.008)
    f.use('metal', frame)
    const n = Math.round((r - l) / 1.1)
    for (let i = 0; i <= n; i++) f.box(l + ((r - l) * i) / n, b0, -0.09, 0.05, b1 - b0, 0.06)
    // Lead between the panes. The glaziers' subjects are not in any picture
    // that we can see, so the glass stays plain.
    f.use('metal', 0x2c2e2c)
    for (let i = 0; i < n * 3; i++) {
      if (i % 3) f.box(l + ((r - l) * i) / n / 3, b0, -0.085, 0.012, b1 - b0, 0.014)
    }
    for (const q of [1 / 3, 2 / 3]) f.box((l + r) / 2, b0 + (b1 - b0) * q, -0.085, r - l, 0.012, 0.014)
    f.use('pane', 0xa7aa98)
    f.quad([l, b0, -0.08], [r, b0, -0.08], [r, b1, -0.08], [l, b1, -0.08])
  }
  const long = near - far,
    wide = right - left
  f.at(right, 0, (far + near) / 2, -90, () => run(-long / 2, long / 2))
  f.at(left, 0, (far + near) / 2, 90, () => run(-long / 2, long / 2))
  f.at((left + right) / 2, 0, far, 180, () => run(-wide / 2, wide / 2))
  f.at(right, 0, near, 0, () => run(porch.right - 0.3 - right, 0))
  f.use('plaster', white)
  f.box((left + porch.left) / 2, 0, near - 0.1, porch.left - left, top, 0.2)
  // Aisle roofs behind the coping.
  f.use('zinc', 0x8d8f8a)
  for (const [l, r, a, b] of [
    [left + 0.15, nave.left, far + 0.15, near - 0.15],
    [nave.right, right - 0.15, far + 0.15, near - 0.15],
    [nave.left, nave.right, far + 0.15, nave.far],
  ])
    f.box((l + r) / 2, 3.58, (a + b) / 2, r - l, 0.06, b - a)
  // The nave rises in the middle. Its walls hide a roof of glass.
  const n = nave
  f.use('plaster', white)
  wall(f, n.left - 0.2, n.left, 3.6, n.top, n.far, near)
  wall(f, n.right, n.right + 0.2, 3.6, n.top, n.far, near)
  wall(f, n.left - 0.2, n.right + 0.2, 3.6, n.top, n.far - 0.2, n.far)
  wall(f, n.left, n.right, n.glass - 0.3, n.top, near - 0.15, near)
  interior(f)
  f.use('metal', 0x6d716d)
  const cx = (n.left + n.right) / 2,
    cz = (n.far + near) / 2,
    W = n.right - n.left - 0.7
  for (let i = 0; i <= 8; i++)
    f.box(cx - W / 2 + (W * i) / 8, n.glass, cz, 0.035, 0.05, near - n.far - 0.7)
  for (let i = 0; i <= 12; i++)
    f.box(cx, n.glass + 0.005, n.far + 0.35 + ((near - n.far - 0.7) * i) / 12, W, 0.05, 0.05)
  f.use('pane', 0x8f9a96)
  f.quad(
    [cx - W / 2, n.glass + 0.03, near - 0.35],
    [cx + W / 2, n.glass + 0.03, near - 0.35],
    [cx + W / 2, n.glass + 0.03, n.far + 0.35],
    [cx - W / 2, n.glass + 0.03, n.far + 0.35],
  )
  // Round ventilators along the west aisle in the air photograph.
  f.use('zinc', 0xa9aaa4)
  for (let i = 0; i < 7; i++)
    for (const x of [(left + n.left) / 2 - 0.05, (right + n.right) / 2 + 0.05])
      f.lathe(
        x,
        near - 2 - i * 2.9,
        [
          [3.62, 0.2],
          [3.86, 0.2],
          [3.86, 0.36],
          [3.93, 0.36],
          [4.05, 0.2],
          [4.09, 0],
        ],
        14,
      )
  // Lean-to with five doors on the side of the Grand Palais.
  const [z0, z1] = [-14.6, -9.1]
  f.use('plaster', white)
  f.box(left - 0.6, 0, (z0 + z1) / 2, 1.2, 2.5, z1 - z0, 0.012)
  f.use('plaster', soft)
  f.box(left - 0.62, 2.5, (z0 + z1) / 2, 1.34, 0.08, z1 - z0 + 0.12, 0.01)
  for (let i = 0; i < 5; i++)
    f.at(left - 1.2, 0, z0 + 0.55 + i * 1.1, 90, () => {
      f.use('wood', 0x7f8b86)
      f.box(0, 0.06, 0.01, 0.66, 1.98, 0.03, 0.006)
      f.use('wood', soft)
      for (const s of [-1, 1]) f.box(s * 0.37, 0, 0.012, 0.07, 2.08, 0.045)
      f.box(0, 2.04, 0.012, 0.81, 0.07, 0.045)
      f.use('metal', dark)
      f.box(0.25, 1, 0.045, 0.03, 0.1, 0.05, 0.004)
    })
}

// The square bed beside the porch held one bush.
function bush(f: Form) {
  const [x, z] = [3.4, -4.15]
  f.use('stone', 0xd4cec1)
  for (const s of [-1, 1]) {
    f.box(x + s * 0.76, 0, z, 0.12, 0.34, 1.9, 0.012)
    f.box(x, 0, z + s * 0.92, 1.4, 0.34, 0.12, 0.012)
  }
  f.use('stone', 0x4a3c2e)
  f.box(x, 0, z, 1.4, 0.28, 1.72)
  const greens = [0x3b5630, 0x4c6b38, 0x5f7f44, 0x6f8d4e]
  f.use('wood', 0x5a4a38)
  const stems: XYZ[] = []
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4,
      r = 0.2 + 0.4 * f.random(),
      h = 1 + 0.9 * f.random()
    const tip: XYZ = [x + Math.cos(a) * r, 0.28 + h, z + Math.sin(a) * r]
    f.tube(
      [
        [x + Math.cos(a) * 0.07, 0.26, z + Math.sin(a) * 0.07],
        [x + Math.cos(a) * r * 0.6, 0.28 + h * 0.6, z + Math.sin(a) * r * 0.6],
        tip,
      ],
      (t) => 0.018 - 0.012 * t,
      5,
    )
    stems.push(tip)
  }
  for (const [sx, sy, sz] of stems)
    for (let i = 0; i < 210; i++) {
      const u = f.random() * 6.283,
        v = 2 * f.random() - 1,
        r = 0.42 * Math.cbrt(f.random()),
        s = Math.sqrt(1 - v * v)
      const d = new Vector3(s * Math.cos(u), v * 0.9, s * Math.sin(u))
      f.leaf([sx + d.x * r, sy + d.y * r - 0.12, sz + d.z * r], d, 0.085, greens)
    }
}

// The direction post on the path in front (CNAM-II-6). Thirteen narrow boards
// on each face. The names on them cannot be read, so they stay plain.
function directions(f: Form) {
  f.at(14.1, 0, 27.1, -23, () => {
    f.use('wood', 0xe8e4d8)
    f.box(0, 0, 0, 0.14, 1.1, 0.14, 0.01)
    f.box(0, 0.98, 0, 0.21, 0.22, 0.21, 0.01)
    f.box(0, 1.18, 0, 0.36, 0.29, 0.28, 0.01)
    for (let i = 0; i < 13; i++) f.box(0, 1.47 + i * 0.0985, 0, 0.72, 0.092, 0.2, 0.008)
    f.box(0, 1.47, 0, 0.66, 1.27, 0.17)
    f.box(0, 2.75, 0, 0.16, 0.08, 0.16, 0.01)
    f.use('metal', 0x8b8a84).box(0, 2.83, 0, 0.05, 0.12, 0.05, 0.01)
  })
}

export function tourism() {
  const f = new Form(106)
  clockTower(f)
  board(f)
  entrance(f)
  coaches(f)
  bookingHall(f)
  bush(f)
  directions(f)
  return f
}
