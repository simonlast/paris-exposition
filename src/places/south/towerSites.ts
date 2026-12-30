import type { Move, Solid } from './solid.ts'

// A joint fit of A45489, A45415, A46215S, A45594S and A45557S places the four
// towers, the two post lines and the bay pitch. See tools/plate_fit.py.
export const pitch = 6.36
// The western row stands 2.5 m farther out than the eastern. Plan III puts the
// house and garden before it 1.7 m farther west than the first fits, and
// A45489 fixes the width of the walk between them.
// The northeast one is 1.9 m north of the first fit: A46215S, A45514, A46722S
// and plan III agree.
// Centres of the towers. The northwest one stands farther out than its pair:
// A45489 and the vertical air photograph agree to half a metre.
export const tower = {
  reach: 8.55,
  west: -54.47,
  east: 52.19,
  north: { west: 295.3, east: 295.7 },
  south: 486.2,
}
// Post line, and the first post of the northern tower's gallery on each side.
// The eastern start centres the row between its towers. The western one puts
// the middle of the sculpture court on the axis of the garden opposite, which
// A45517S looks along, and its end walls where the air photograph has them.
// Posts repeat, so a camera can sit a whole bay out and still fit them: check
// the wall's end.
// The free posts of the western courts stand farther in than the wall of the
// halls: two of them in A45489 fix the line to 0.1 m.
export const courtAt = -4.47
export const line = {
  west: { post: -41.63, start: 307.2, wall: -45.47, body: -63.47 },
  east: { post: 39.14, start: 306.2, wall: 43.37, body: 60.98 },
}
// Section of the eastern porch, solved from A45557S, A45594S and A46158S together with
// the shape of the panels in the square-on plates A47109S to A47112S. The long views
// alone cannot tell a wide lens from a narrow walk: they had it a tenth too small.
// Heights in metres above the path, depths and reaches from the post line.
export const east = {
  wall: -4.23,
  // Free posts of the courts.
  court: -4.42,
  ceiling: 5.77,
  post: { bands: [1.145, 2.19, 4.2], neck: 5.23, head: 5.37, foot: 0.38, shaft: 0.35 },
  // Dado, picture, transom, frieze and cornice, and the width of a picture.
  levels: [0.1, 1.14, 4.72, 5.29, 5.65],
  picture: 3.05,
  eave: {
    beam: { foot: 5.37, top: 5.72, half: 0.165 },
    soffit: { y: 5.735, out: 0.59 },
    // Where the orange ends and the brown board begins.
    board: 0.47,
    fascia: { foot: 5.72, top: 5.925, out: 0.81, crown: { out: 0.884, back: 0.84, top: 6.055 } },
    // A lamp's socket leaves the cornice here. The glass is 0.1 m further out.
    lamp: { y: 5.965, foot: 0.865 },
    // Two plates look at it from steeply below and from far off (A46158S, A47960S). Where
    // their lines cross, it stands on blocks over the beam, clear of the edge.
    trough: { foot: 6.49, top: 6.93, out: 0.03, deep: 0.5 },
    roof: 6.14,
  },
} as const
// Pedestals before the wall of the eastern hall on 22 June (A45594S, A45595S): the posts
// they stand at, their size, and how far along the wall and out of it they stand.
export const galleryStatues = { posts: [12, 14], width: 0.575, height: 1.24, along: -0.2, out: 0.46 }
// Bays from north to south: short gallery, court, long gallery, court, short gallery.
export const runs = [
  { kind: 'hall', from: 0, to: 3 },
  { kind: 'court', from: 3, to: 6 },
  { kind: 'hall', from: 6, to: 21 },
  { kind: 'court', from: 21, to: 24 },
  { kind: 'hall', from: 24, to: 27 },
] as const

// The Dutch end wall: how far its middle lies behind the posts, its size, how far its
// face stands out from the third post, and its two carved panels from the middle, before scaling.
export const dutchEnd = { x: -13.35, scale: 0.931, face: 0.35, panels: [-5.42, 5.38], foot: 0.98 }

// The court with Joseph Bernard's dancers: the faces of its two fronts, the
// line about which it is mirrored, and the piers of each hedge from east to west.
export const bernard = {
  middle: -54.47,
  north: 441.6,
  south: 459.75,
  axis: 450.6,
  rows: [-47.84, -52, -57.2, -61.3],
}
// Bernard's three sunk panels on a front, from A46160: metres right of the door's axis,
// width, foot, top and how far they lie behind the wall. The casts are in sculptureSites.ts.
export const bernardPanels = {
  at: [
    { cast: 'bernard-left', x: -5.215, wide: 4.57 },
    { cast: 'bernard-middle', x: 0, wide: 4.8 },
    { cast: 'bernard-right', x: 5.215, wide: 4.57 },
  ],
  foot: 5.46,
  top: 7.56,
  sunk: 0.1,
}
// The first eastern court. A46158S gives the fronts, the western fence and the first
// four piers of each row; the air photograph of 24 May agrees with them to 0.15 m and
// shows that the eastern half mirrors the western.
export const firstCourt = {
  north: line.east.start + 3 * pitch + 0.35,
  south: line.east.start + 6 * pitch - 0.35,
  middle: 52.2,
  // Lines of the two fences, with a hedge on the outer side of each and a seat inside.
  rows: [332.1, 337],
  piers: [44.52, 45.8, 48.75, 50.1],
  back: 59.88,
  hedge: { out: 0.6, wide: 0.62 },
  // Small trees in chests, one at each end of the northern front.
  trees: [44.17, 59.5],
} as const
// The decorators' court, measured on the air photograph from the middle of the
// hall and the face of its southern front. Also what a visitor bumps into.
export const decorators = {
  // The two carved slabs beside the door: metres from the court's middle, foot, and how far
  // the ground of the carving lies behind the wall. The casts are in sculptureSites.ts.
  carved: { left: -5.13, right: 4.79, foot: 1.44, sunk: 0.03 },
  middle: line.east.post + 12.8,
  north: line.east.start + 21 * pitch + 0.35,
  south: 3 * pitch - 0.7,
  // Marble under the statues: x, z, width, depth.
  slabs: [
    [-4.42, 6.95, 1.6, 2.75],
    [-4.4, 10.86, 1.6, 2.8],
    [5.94, 3.07, 2.85, 3],
    [5.94, 14.45, 2.85, 3],
  ],
  // x, z, width, height, depth and foot. Two stand by the door, sized on A47983 and A47966S together.
  // The three in the garden stand where both photographs see them.
  plinths: [
    [-2.62, 0.27, 0.456, 0.69, 0.456, 0.05],
    [2.5075, 0.3, 0.475, 0.67, 0.456, 0.05],
    [5.77, 2.07, 0.42, 0.6, 0.42, 0.14],
    [6.78, 3.07, 0.42, 0.6, 0.42, 0.14],
    [5.79, 4.06, 0.42, 0.6, 0.42, 0.14],
    [5.77, 13.45, 0.42, 0.6, 0.42, 0.14],
    [6.78, 14.45, 0.42, 0.6, 0.42, 0.14],
    [5.79, 15.45, 0.42, 0.6, 0.42, 0.14],
  ],
  // The slatted hut under the trees.
  hut: { x0: 21, x1: 24, z0: 2.4, z1: 5.7 },
  // Figures on two blocks each, one set forward under the feet (A47966S). Every
  // block is x, z, width and depth in the figure's own frame, front at +z.
  figures: [
    {
      cast: 'court-garland',
      stuff: 'greystone' as const,
      x: -4.31,
      z: 11.42,
      foot: 0.12,
      height: 0.5365,
      scale: 1,
      facing: 0,
      blocks: [
        [0, -0.037, 0.4, 0.4],
        [0.0565, -0.034, 0.293, 0.7],
      ],
    },
    // Beside her the woman who leans on a tree trunk, a little turned.
    {
      cast: 'court-trunk',
      stuff: 'greystone' as const,
      x: -4.198,
      z: 7.586,
      foot: 0.12,
      height: 0.488,
      scale: 1,
      facing: 7.75,
      blocks: [
        [0.029, -0.054, 0.582, 0.392],
        [0.0775, -0.0025, 0.285, 0.545],
      ],
    },
    // The woman left of the door, on the first plinth above.
    {
      cast: 'court-door-woman',
      stuff: 'warmStone' as const,
      x: -2.62,
      z: 0.27,
      foot: 0.05,
      height: 0.69,
      scale: 1.01,
      facing: 0,
      blocks: [],
    },
    // The one right of it, in profile in A47983.
    {
      cast: 'court-door-right',
      stuff: 'warmStone' as const,
      x: 2.5075,
      z: 0.3,
      foot: 0.05,
      height: 0.67,
      scale: 1,
      facing: 0,
      blocks: [],
    },
    // In the garden, the middle one holds a cloth at both shoulders and looks to the court (A47983).
    {
      cast: 'court-garden-middle',
      stuff: 'ochreStone' as const,
      x: 6.78,
      z: 3.07,
      foot: 0.14,
      height: 0.6,
      scale: 1,
      facing: -84,
      blocks: [],
    },
    // Right of her the one with short hair, a cloth over both arms (A47983, A47966S).
    {
      cast: 'court-garden-left',
      stuff: 'ochreStone' as const,
      x: 5.77,
      z: 2.07,
      foot: 0.14,
      height: 0.6,
      scale: 1,
      facing: -42.1,
      blocks: [],
    },
    {
      cast: 'court-garden-right',
      stuff: 'ochreStone' as const,
      x: 5.79,
      z: 4.06,
      foot: 0.14,
      height: 0.6,
      scale: 1,
      facing: -86.9,
      blocks: [],
    },
  ],
  // Low wire fences along the lawns, with the bay in the western one.
  fences: [
    [
      [-7.75, 3.58],
      [-6.07, 3.62],
      [-5.82, 4.1],
      [-4.4, 4.1],
      [-4.4, 3.65],
      [-2.4, 3.65],
      [-2.36, 6],
    ],
    // The long side toward the paving is open (A47965S).
    [
      [-2.24, 11.9],
      [-2.24, 15.48],
      [-7.75, 15.48],
    ],
    [
      [2.9, 0.75],
      [2.36, 1.5],
      [2.36, 4.5],
      [2.95, 5.5],
      [3.9, 6.08],
      [8.55, 6.08],
    ],
    [
      [8.55, 11.42],
      [3.9, 11.42],
      [2.95, 12],
      [2.36, 12.9],
      [2.36, 16.2],
      [2.95, 17.3],
    ],
  ],
} as const

export const moves: Record<string, Move> = {}
for (const [end, north] of [
  ['N', tower.north],
  ['S', { west: tower.south, east: tower.south }],
] as const)
  for (const [side, x, z] of [
    ['W', tower.west, north.west],
    ['E', tower.east, north.east],
  ] as const)
    moves['6' + end + side] = { x, z, w: 17.1, d: 17.1, h: 29.5 }
// Piers of the avenue entrance, from its middle. The two of a pair stand at the
// corners of one block: A46215S and A47981S.
export const gate = { inner: 4.85, outer: 8.05 }
// The gallery's walk passes through both blocks, between a back and a front wall.
const sides = (east: 1 | -1): Solid[] =>
  [-1, 1].flatMap((s) => [
    { x: east * 9.2, z: (s * (gate.inner + gate.outer)) / 2, w: 1.6, d: 4.1 },
    { x: east * 12.75, z: (s * (gate.inner + gate.outer)) / 2, w: 1.3, d: 4.1 },
  ])
export const solids: Record<string, Solid[]> = {
  '6W': [{ x: 0, z: 0, w: 17.1, d: 17.1 }, ...sides(1)],
  '6E': [{ x: 0, z: 0, w: 17.1, d: 17.1 }, ...sides(-1)],
}
// The plan's southern plots keep their map rectangles. The northern one
// carries the obstacles for the whole continuous porch on its side.
for (const [key, side, x] of [
  ['8NW', line.west, -52.01],
  ['7NE', line.east, 53.27],
] as const) {
  const z = 315.84,
    list: Solid[] = []
  for (let i = 1; i < 27; i++) list.push({ x: side.post - x, z: side.start + i * pitch - z, r: 0.25 })
  for (const r of runs) {
    const mid = side.start + ((r.from + r.to) / 2) * pitch - z
    const deep = Math.abs(side.body - side.wall),
      centre = (side.body + side.wall) / 2 - x
    const length = (r.to - r.from) * pitch
    if (r.from === 0) list.push({ x: centre, z: mid, w: deep, d: length })
    // The other halls keep their plan rectangles. These strips fill the margin
    // between the plan and the fitted walls, front and back.
    else if (r.kind === 'hall')
      for (const wall of [side.wall, side.body])
        list.push({
          x: wall + (wall === side.wall ? 0.8 : -0.8) * Math.sign(side.body) - x,
          z: mid,
          w: 1.6,
          d: length,
        })
    if (r.kind === 'hall') continue
    for (let i = r.from; i <= r.to; i++)
      list.push({
        x: (key.endsWith('W') ? side.post + courtAt : side.post - east.court) - x,
        z: side.start + i * pitch - z,
        r: 0.25,
      })
    if (key === '7NE' && r.from === 3) {
      const { north, rows, middle, piers, back, trees } = firstCourt
      const add = (x0: number, x1: number, z0: number, z1: number) =>
        list.push({ x: (x0 + x1) / 2 - x, z: (z0 + z1) / 2 - z, w: x1 - x0, d: z1 - z0 })
      for (const i of [-1, 1]) {
        const at = (q: number) => middle + i * (q - middle)
        const across = (a: number, b: number, z0: number, z1: number) =>
          add(Math.min(at(a), at(b)), Math.max(at(a), at(b)), z0, z1)
        // Hedge and fence of each row, then its seat.
        across(piers[0] - 0.3, piers[3] + 0.3, rows[0] - 0.92, rows[0] + 0.3)
        across(piers[0] - 0.3, piers[3] + 0.3, rows[1] - 0.3, rows[1] + 0.92)
        across(45.7, 48.85, rows[0], rows[0] + 0.86)
        across(45.7, 48.85, rows[1] - 0.86, rows[1])
      }
      // The seat and fence along the porch, and the fence at the back.
      add(43.4, 44.6, 333.35, 336.5)
      add(44.2, 44.6, rows[0], rows[1])
      add(back - 0.2, back + 0.95, rows[0], rows[1])
      add(back - 0.15, back + 0.15, north, north + 18.4)
      // Seats, pot and chests along the northern front.
      for (const q of [46.52, 56.44]) add(q - 1.5, q + 1.5, north, north + 0.8)
      list.push({ x: 48.47 - x, z: north + 0.55 - z, r: 0.35 })
      for (const q of trees) add(q - 0.42, q + 0.42, north, north + 0.9)
    }
    if (key === '8NW' && r.from === 3) {
      // The two fences with the hedges about them, either side of the gate.
      for (const i of [-1, 1]) {
        const w = i > 0 ? 7 : 5.6
        list.push({ x: -54.98 + i * (1.8 + w / 2) - x, z: 337.1 - z, w, d: 6.6 })
        // Seat, pot and tub along the foot of the Dutch front.
        list.push({ x: -54.98 + i * 5.03 - x, z: 327.05 - z, w: 3.1, d: 0.85 })
        list.push({ x: -54.98 + i * 2.75 - x, z: 327.2 - z, r: 0.4 })
        list.push({ x: -54.98 + i * 7.5 - x, z: 327.5 - z, w: 0.86, d: 0.86 })
      }
      // The Dutch gable where it crosses the porch, a totem and its bench.
      list.push({ x: -45.72 - x, z: 326.5 - z, w: 1.7, d: 0.4 })
      list.push({ x: -63.47 - x, z: 339.3 - z, r: 0.3 })
      list.push({ x: -63.83 - x, z: 337.45 - z, w: 1, d: 3 })
      list.push({ x: -62.83 - x, z: 330.8 - z, r: 0.3 })
      list.push({ x: -60.75 - x, z: 339.9 - z, w: 5.8, d: 0.8 })
    } else if (key === '7NE' && r.from === 21) {
      const { middle, north, plinths } = decorators
      for (const [X, Z, w, d] of [
        [-4.9, 9.55, 5.8, 11.9],
        [5.45, 3.2, 6.2, 5.8],
        [5.45, 14.5, 6.2, 6.2],
      ])
        list.push({ x: middle + X - x, z: north + Z - z, w, d })
      for (const [X, Z, w, , d] of plinths.slice(0, 2))
        list.push({ x: middle + X - x, z: north + Z - z, w, d })
      list.push({ x: middle + 15.66 - x, z: north + 6.2 - z, r: 0.3 })
      list.push({ x: middle + 22.5 - x, z: north + 4.05 - z, w: 3, d: 3.3 })
    } else if (key === '8NW' && r.from === 21) {
      const { north, south, axis, rows } = bernard
      for (const s of [-1, 1]) {
        const at = axis + s * 3.8 - z
        for (const [a, b] of [
          [rows[1], rows[0]],
          [rows[3], rows[2]],
        ])
          list.push({ x: (a + b) / 2 - x, z: at, w: b - a + 0.5, d: 0.7 })
        // The corner of lattice, the tub and the pot.
        list.push({ x: -47.3 - x, z: axis + s * 3.05 - z, w: 1.6, d: 0.6 })
        list.push({ x: -46.95 - x, z: (s < 0 ? north + 1 : south - 1) - z, w: 1, d: 1 })
        list.push({ x: -47.5 - x, z: axis + s * 2 - z, r: 0.35 })
      }
      list.push({ x: -46.4 - x, z: axis - z, w: 1, d: 5.4 })
      for (const X of [-59.3, -50.08]) list.push({ x: X - x, z: north + 0.45 - z, w: 3.2, d: 0.9 })
      list.push({ x: -63.5 - x, z: 450 - z, w: 1.4, d: 4.8 })
      for (const wall of [north - 0.4, south + 0.4])
        for (const i of [-1, 1]) list.push({ x: -54.6 + i * 5.3 - x, z: wall - z, w: 7.4, d: 0.8 })
    } else {
      // Hedge and rail closing the back of each other court.
      list.push({
        x: side.body - Math.sign(side.body) * 0.55 - x,
        z: mid,
        w: 1.3,
        d: length - 0.8,
      })
    }
  }
  solids[key] = list
}
