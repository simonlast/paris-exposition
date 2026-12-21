import { Shape } from 'three'
import { Finish, Mass } from './mass.ts'
import { chariot, place } from './sculpture.ts'

const stone = 0xcdbfa5,
  pale = 0xd9ccb3,
  rib = 0xa3a39b,
  bronze = 0x65716a

// Retain the measured roof section from A73765X, A45530 and the IGN survey.
const section: [number, number][] = [
  [29.4, 17],
  [28.5, 22.6],
  [22, 23.7],
  [20.9, 25],
  [20, 26.7],
  [18.7, 28.7],
  [17, 30.5],
  [15, 32.3],
  [12.5, 34.25],
  [9.3, 35.9],
  [6, 37],
]
function vault(m: Mass, half: number) {
  const arc = 8
  const rows = section.map(([radius, y]) => {
    const extent = Math.min(radius * 0.43, radius - 6)
    const row: [number, number, number][] = []
    for (let corner = 0; corner < 4; corner++)
      for (let j = 0; j < arc; j++) {
        const angle = ((corner + j / (arc - 1)) * Math.PI) / 2
        row.push([
          (corner === 0 || corner === 3 ? 1 : -1) * (radius - extent) + extent * Math.cos(angle),
          y,
          (corner < 2 ? 1 : -1) * (half + radius - extent) + extent * Math.sin(angle),
        ])
      }
    return row
  })
  const count = rows[0].length
  const smooth = (i: number, k: number) => {
    const p = rows[i][k]
    const a = rows[Math.max(0, i - 1)][k],
      b = rows[Math.min(rows.length - 1, i + 1)][k]
    const corner = Math.floor(k / arc),
      angle = ((corner + (k % arc) / (arc - 1)) * Math.PI) / 2
    const drop = Math.hypot(a[0] - b[0], a[2] - b[2]) / Math.max(0.01, b[1] - a[1])
    return [p, [Math.cos(angle), drop, Math.sin(angle)]] as const
  }
  // Ribs go up in pairs about a metre apart.
  const between = (row: [number, number, number][], k: number, j: number) => {
    const a = row[k],
      b = row[k + 1],
      t = 0.5 + (j - 0.5) * Math.min(0.8, 1.1 / Math.hypot(b[0] - a[0], b[2] - a[2]))
    return [a[0] + (b[0] - a[0]) * t, a[1], a[2] + (b[2] - a[2]) * t] as [number, number, number]
  }
  let run = 0
  for (let i = 1; i < rows.length; i++) {
    const rise = Math.hypot(section[i][0] - section[i - 1][0], section[i][1] - section[i - 1][1])
    // The lowest two courses are a stone and zinc attic, the rest is glass.
    const finish = i === 1 ? Finish.stone : i === 2 ? Finish.lead : Finish.glassRoof
    const color = i === 1 ? stone : i === 2 ? 0x8d979b : rib
    let along = 0
    for (let k = 0; k < count; k++) {
      const next = (k + 1) % count
      const length = Math.hypot(rows[0][next][0] - rows[0][k][0], rows[0][next][2] - rows[0][k][2])
      const vert = (row: number, col: number, u: number, t: number) => {
        const [p, n] = smooth(row, col)
        return m.vertex(...p, ...(n as [number, number, number]), u, t, color, finish)
      }
      const a = vert(i - 1, k, along, run),
        b = vert(i - 1, next, along + length, run),
        c = vert(i, next, along + length, run + rise),
        d = vert(i, k, along, run + rise)
      m.face(a, d, c, b)
      along += length
      if (i > 2 && k % arc === 3)
        for (const j of [0, 1])
          m.beam(between(rows[i - 1], k, j), between(rows[i], k, j), 0.3, rib)
    }
    run += rise
  }
  for (const side of [-1, 1])
    for (let z = 10 - half; z < half - 5; z += 8)
      for (const pair of [-0.55, 0.55])
        for (let i = 3; i < section.length; i++)
          m.beam(
            [side * section[i - 1][0], section[i - 1][1], z + pair],
            [side * section[i][0], section[i][1], z + pair],
            0.3,
            rib,
          )
  // Raised ventilating roof along the ridge.
  m.box(0, 36.9, 0, 12.6, 1.3, 2 * half + 12.6, 0x75827f, Finish.glassRoof, Finish.lead)
  m.at(0, 0, 0, 90, () => m.roof(0, 38.2, 0, 2 * half + 12.6, 0.9, 12.6, 0, 0x7e8a8a, Finish.lead))
  for (const side of [-1, 1])
    for (let z = -half; z <= half; z += 4) m.beam([side * 6.3, 38.2, z], [side * 6.3, 39, z], 0.16, rib)
}

function facade(m: Mass, length: number, porch: boolean) {
  // Local +z is outward and x runs along the front.
  m.box(0, 0, -2.8, length, 3.1, 7.2, stone)
  m.box(0, 3.1, -4.6, length, 12.2, 1.2, 0x8d806b, Finish.stone)
  const bays = Math.round(length / 4.7),
    bay = length / bays
  for (let i = 0; i < bays; i++) {
    const x = (i + 0.5) * bay - length / 2
    if (porch && Math.abs(x) < 20) continue
    m.box(x, 4.2, -3.95, 2.5, 8.6, 0.16, 0x2a2f33, Finish.window)
    // The mosaic frieze runs in the shade behind the columns.
    m.box(x, 13.1, -3.95, bay - 0.4, 1.7, 0.14, i % 2 ? 0x8a7050 : 0x6f7672)
    m.column(x + bay / 2, 3.1, -0.2, 0.62, 12, pale, 10)
  }
  m.box(0, 15.1, -2.3, length, 1.5, 6, pale)
  m.box(0, 16.6, -2, length + 1.4, 0.55, 7, stone)
  // Balustrade with vases over the columns.
  m.box(0, 17.1, 0.4, length, 0.24, 0.6, stone)
  m.box(0, 18, 0.4, length, 0.22, 0.6, pale)
  for (let i = 0; i <= bays; i++) {
    const x = i * bay - length / 2
    m.box(x, 17.1, 0.4, 0.8, 1.2, 0.76, pale)
    if (i % 2 === 0)
      m.turned(
        x,
        0.4,
        [
          [0.2, 18.3],
          [0.5, 18.9],
          [0.28, 19.4],
          [0.1, 20],
        ],
        7,
        stone,
      )
    if (i < bays)
      for (let j = 1; j < 6; j++) m.box(x + (j * bay) / 6, 17.3, 0.4, 0.26, 0.72, 0.26, stone)
  }
  if (!porch) return
  // Three arches between coupled columns, raised above the long wings.
  const wall = new Shape()
  wall.moveTo(-21, 0)
  wall.lineTo(21, 0)
  wall.lineTo(21, 20.4)
  wall.lineTo(-21, 20.4)
  for (const x of [-11.6, 0, 11.6]) {
    const hole = new Shape()
    hole.moveTo(x - 3.5, 1.8)
    hole.lineTo(x - 3.5, 11)
    hole.absarc(x, 11, 3.5, Math.PI, 0, true)
    hole.lineTo(x + 3.5, 1.8)
    wall.holes.push(hole)
    m.box(x, 1.8, -0.86, 7, 13, 0.2, 0x2a2f33, Finish.window)
  }
  m.slab(wall, 1.6, 4.2, 0xa8997e)
  m.box(0, 0, -4, 42, 20.4, 6, 0x8d806b)
  for (const x of [-18.6, -17, -6.6, -5, 5, 6.6, 17, 18.6]) {
    m.box(x, 0, 4.5, 1.9, 2.6, 2, stone)
    m.column(x, 2.6, 4.5, 0.66, 14.6, pale, 12)
  }
  for (const x of [-17.8, -5.8, 5.8, 17.8]) {
    m.box(x, 17.2, 4.1, 4.2, 1.5, 3, pale)
    m.figure(x, 20.6, 3.4, 4, stone)
    m.figure(x, 1.6, 6.8, 3.6, stone)
  }
  m.box(0, 18.7, 1.8, 43, 0.6, 6.8, pale)
  m.box(0, 20.4, 0.6, 42, 0.5, 5.6, stone)
  for (let i = 0; i < 8; i++)
    m.box(0, 0.22 * i, 9.5 - i * 0.62, 38 - i * 0.5, 0.22, 1.4 + 0.1 * i, 0xcfc0a4)
}

// Récipon's bronze chariots break out over the two corners of the main front.
function quadriga(m: Mass, x: number, y: number, z: number, bearing: number) {
  m.at(x, y, z, bearing, () => {
    m.box(0, 0, -1, 7.4, 1.4, 7.4, pale)
    m.box(0, 1.4, -1, 6.4, 1.4, 6.4, stone)
    m.at(0, 2.8, -0.6, 0, () => place(m, chariot(), bronze, Finish.iron), 1.22)
  })
}

export function grandPalais(m: Mass) {
  m.at(-99, 0, -271, 0, () => {
    m.box(0, 0, 0, 79, 16.4, 204, stone)
    vaultPair(m)
    for (const side of [-1, 1]) {
      m.at(side * 43.4, 0, 0, side < 0 ? 90 : -90, () => facade(m, 206, true))
      // The curved returns facing the river and the Champs-Élysées.
      m.at(0, 0, side * 106.8, side < 0 ? 180 : 0, () => facade(m, 80, false))
      for (const end of [-1, 1]) {
        m.box(side * 41.5, 0, end * 104, 10, 19.4, 10, pale)
        m.box(side * 41.5, 19.4, end * 104, 11.2, 0.8, 11.2, stone)
        const bearing = side > 0 ? -90 - end * -45 : 90 - end * 45
        if (side > 0) quadriga(m, side * 41.5, 20.2, end * 104, bearing)
        else {
          m.box(side * 41.5, 20.2, end * 104, 3.4, 2.2, 3.4, pale)
          m.figure(side * 41.5, 22.4, end * 104, 5, stone)
        }
      }
    }
  })
  // Palais d'Antin, the west wing.
  m.at(-172, 0, -277, 0, () => {
    m.box(0, 0, 0, 58, 16, 75, stone, Finish.facade)
    m.box(0, 16, 0, 59, 1.2, 76, pale)
    const pitch = new Shape()
    pitch.moveTo(-29, 17)
    pitch.lineTo(-6, 31)
    pitch.lineTo(6, 31)
    pitch.lineTo(29, 17)
    pitch.closePath()
    m.slab(pitch, 0, 75, 0x7e8a8a, Finish.lead)
    m.box(0, 31, 0, 11, 0.3, 74, rib, Finish.glassRoof, Finish.glassRoof)
    m.at(-29.5, 0, 0, 90, () => facade(m, 75, false))
  })
}
function vaultPair(m: Mass) {
  m.at(6.5, 0, 0.75, 0, () => vault(m, 76.25))
  m.at(-12.5, 0, 1, 90, () => vault(m, 27))
  // The low dome over the crossing, its lantern and the flagstaff.
  const shell = Array.from({ length: 12 }, (_, i): [number, number] => {
    const t = (i / 11) * 1.45
    return [24.5 * Math.cos(t), 33 + 13 * Math.sin(t)]
  })
  m.turned(
    6.5,
    1,
    [
      [24.5, 24],
      [24.6, 33],
    ],
    48,
    0x8d979b,
    Finish.lead,
  )
  m.turned(6.5, 1, shell, 48, rib, Finish.glassRoof)
  m.at(6.5, 0, 1, 0, () => {
    for (let k = 0; k < 16; k++)
      m.at(0, 0, 0, k * 22.5, () => {
        for (const pair of [-1, 1])
          for (let i = 1; i < shell.length; i++) {
            const a = shell[i - 1],
              b = shell[i]
            m.beam(
              [pair * Math.min(0.55, a[0] * 0.05), a[1] + 0.08, a[0] + 0.06],
              [pair * Math.min(0.55, b[0] * 0.05), b[1] + 0.08, b[0] + 0.06],
              0.3,
              rib,
            )
          }
      })
    m.turned(
      0,
      0,
      [
        // Outline traced from A73765X: a flared drum, a bulb, a waist and a ball.
        [4.6, 45],
        [4.7, 45.7],
        [3.7, 46.2],
        [3.3, 49.6],
        [3.7, 50.1],
        [3.1, 50.7],
        [3, 52],
        [2.1, 53.3],
        [1.2, 54],
        [1.35, 54.6],
        [0.9, 55.3],
        [0.7, 57.2],
        [1.2, 57.6],
        [0.5, 58.1],
        [0.95, 58.7],
        [1.05, 59.3],
        [0.6, 60],
        [0.14, 60.3],
        [0.1, 66],
      ],
      16,
      0x718078,
      Finish.lead,
    )
  })
}
