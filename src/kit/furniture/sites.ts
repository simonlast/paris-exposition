// Movable things on the grounds: where the photographs show them, in world
// metres. Positions come from floor rays through the fitted cameras in
// survey.ts, so depth is good to about half a metre within 25 m of the lens.
// A facing is the walking yaw of somebody sitting down: 0 looks north to the
// bridge, 90 looks east.
export type SeatKind =
  'slat' | 'folded' | 'iron' | 'arm' | 'stacked' | 'ochre' | 'cane' | 'fan' | 'blue' | 'straw'
export type Seat = [x: number, z: number, facing: number, kind?: SeatKind]

// Several chairs drawn up side by side, from the first to the last.
function row(a: [number, number], b: [number, number], n: number, facing: number, iron: number[] = []) {
  return Array.from({ length: n }, (_, i): Seat => {
    const t = n > 1 ? i / (n - 1) : 0
    const sway = Math.sin(i * 2.4 + a[0]) * 0.06
    const kind = iron.includes(i) ? 'iron' : 'slat'
    const x = a[0] + (b[0] - a[0]) * t + sway * 0.7
    return [x, a[1] + (b[1] - a[1]) * t + sway, facing + 9 * Math.sin(i * 4.1 + a[1]), kind]
  })
}

// Chairs of one stack, each pushed into the next.
const file = (a: [number, number], b: [number, number], n: number, facing: number) =>
  row(a, b, n, facing).map(([x, z, f], i): Seat => [
    a[0] + ((b[0] - a[0]) * i) / (n - 1) + 0.25 * (x - a[0] - ((b[0] - a[0]) * i) / (n - 1)),
    a[1] + ((b[1] - a[1]) * i) / (n - 1) + 0.25 * (z - a[1] - ((b[1] - a[1]) * i) / (n - 1)),
    facing + 0.3 * (f - facing),
    'stacked',
  ])

// An open chair with `n` folded ones leaning behind it.
const against = ([x, z, facing]: [number, number, number], n: number): Seat[] => [
  [x, z, facing],
  ...Array.from({ length: n }, (_, i): Seat => {
    const back = 0.3 + 0.062 * i,
      aside = 0.03 * Math.sin(i * 2.7 + x),
      a = (facing * Math.PI) / 180
    return [
      x - back * Math.sin(a) + aside * Math.cos(a),
      z + back * Math.cos(a) + aside * Math.sin(a),
      facing + 3 * Math.sin(i * 3.9 + z),
      'folded',
    ]
  }),
]

export const seats: Seat[] = [
  // CNAM-II-8. Before the west side of the pavilion of applied arts.
  [16.5, 309.0, 300, 'iron'],
  [15.64, 310.08, 285, 'iron'],
  [14.6, 311.25, 222],
  [14.85, 313.5, 224],
  [14.4, 314.2, 46],
  // A45626S. Left about on both sides of the walk to the Halte-relais, by their feet.
  [-147.62, -151.95, 222, 'ochre'],
  [-146.95, -151.9, 231, 'ochre'],
  [-146.0, -150.45, 224, 'ochre'],
  [-145.42, -149.5, 228, 'ochre'],
  [-144.9, -150.05, 218, 'ochre'],
  [-154.45, -147.25, 118, 'arm'],
  [-153.62, -147.75, 106, 'ochre'],
  [-152.76, -147.43, 118, 'ochre'],
  [-154.3, -146.35, 112, 'ochre'],
  // A45504S. On the gravel south of the museum of Süe et Mare: two files of
  // stacked chairs, and a few left about the tables.
  ...file([-13.0, 457.6], [-12.72, 456.8], 7, 338),
  ...file([-12.45, 457.4], [-11.95, 455.9], 13, 338),
  [-12.5, 464.8, 118],
  [-13.9, 462.3, 62],
  [-15.35, 455.3, 250, 'iron'],
  [-16.95, 456.6, 76],
  [-15.7, 457.1, 338, 'iron'],
  [-16.6, 444.7, 216, 'iron'],
  [-15.7, 443.9, 262, 'iron'],
  [-15.6, 441.9, 190, 'iron'],
  // A metre east of its place on the plate, clear of the roses by Pacon’s fountain.
  [-17.7, 443.6, 74],
  [-13.7, 444.9, 190],
  [-12.4, 443.4, 262],
  // A47957S. Seven along the grass where the path crosses to Lyon's door, facing
  // the path, and six opposite with their backs to the other bed.
  [-13.8, 389.45, 182],
  [-13.3, 389.4, 176],
  [-12.75, 389.5, 188],
  [-12.25, 389.35, 179],
  [-11.75, 389.4, 184, 'iron'],
  [-11.3, 389.3, 172, 'iron'],
  [-10.7, 389.25, 181],
  [-12.6, 395.6, 358],
  [-12.05, 395.45, 5],
  [-14.6, 395.7, 2, 'iron'],
  [-14.05, 395.6, 351, 'iron'],
  [-13.55, 395.7, 6, 'iron'],
  [-13.05, 395.55, 357, 'iron'],
  // A45522S. Nine on the sand between the kerb and the grass before Mulhouse, backs to the bed.
  ...row([-11.55, 376.1], [-11.35, 373.7], 5, 92),
  ...row([-11.35, 372.1], [-11.15, 370.5], 4, 88),
  // And one by itself where the way goes up to the house.
  [-12.5, 366, 268],
  // By L'Esprit Nouveau, in the garden view of the Fondation Le Corbusier: one
  // at the edge of the walk, two face to face past the shrubs at the far corner.
  [-151.05, -203.5, 205],
  [-156.9, -212.5, 160],
  [-156.5, -213.9, 336],
  // CNAM-II-4, June. Three open chairs and five before Pomone, each with folded ones
  // leaning against its back. Two iron ones past their end, two left about to the
  // north and one on Lambert's grass. How many are folded is a guess.
  ...against([17.33, 111.18, 277], 6),
  ...against([17.5, 111.7, 274], 7),
  ...against([17.62, 112.24, 279], 6),
  ...against([18.45, 113.2, 280], 5),
  ...against([18.76, 113.66, 277], 6),
  ...against([19.04, 114.07, 283], 4),
  ...against([19.33, 114.5, 279], 7),
  ...against([19.6, 114.92, 281], 5),
  [20.72, 115.3, 262, 'iron'],
  [20.95, 115.85, 285, 'iron'],
  [18.75, 108.75, 268],
  [18.95, 109.4, 281],
  [23.6, 122.75, 250, 'iron'],
  // A47096S. Between the glove pavilion and Lambert's lawn.
  [10.73, 152.64, 205],
  [11.6, 151.95, 196],
  [12.35, 151.75, 212],
  [14.06, 147.96, 108],
  [12.63, 155.66, 214],
  [13.32, 156.27, 128],
  ...row([21.65, 150.75], [24.44, 151.7], 6, 205, [3]),
  [19.23, 156.11, 122],
  [22.92, 155.98, 296],
  [24.01, 155.74, 288],
  [25.47, 155.65, 302],
  [33.38, 148.3, 210],
  [33.98, 147.9, 150],
  // A47967S. Three on the edge of the footway before the small lawn.
  ...row([9.78, 150.05], [10.02, 150.95], 3, 262),
  // A45593S has a June row along the kerb of the lawn. A47096S, from
  // September, shows the walk clear. We follow September, so its slabs show.
  // A46194S. Left about on the paving north of the western garden.
  [-11.3, 157.3, 20],
  [-11.95, 157.0, 352],
  [-12.6, 156.6, 108],
  [-14.3, 156.5, 15],
  [-15.45, 156.65, 200],
  [-16.4, 156.5, 262],
  [-17.0, 156.2, 85],
  ...row([-10.15, 163.4], [-10.05, 166.4], 5, 96),
  // A45591S, June. Drawn up on the walk beside the southern half of the western
  // lawn, and three iron ones by the bay of the kerb.
  ...row([-11.35, 180.2], [-11.3, 184.2], 7, 86, [2]),
  [-11.35, 185.1, 62, 'iron'],
  [-11.75, 170.6, 200, 'iron'],
  [-11.3, 171.6, 168, 'iron'],
  [-11.9, 172.6, 120],
  // The loose flock at the southern end of that bay. Rays through the plate's feet end up to a
  // metre inside our kerb, so they stand just outside it.
  [-12.05, 174.3, 74],
  [-12.15, 175.05, 112],
  [-11.45, 174.6, 236],
  [-12.05, 176.2, 62],
  [-11.75, 176.95, 98],
  [-11.3, 176.4, 281],
  [-11.5, 175.5, 158],
  // Wire armchairs further down the walk, past the lamp.
  [-11.2, 194.7, 250, 'arm'],
  [-11.3, 198.8, 282, 'arm'],
  [-12.0, 200.45, 215, 'arm'],
  // A45570 and A45568S. The group off the corner of the archer's lawn.
  [36.4, 164.5, 78],
  [36.85, 164.95, 172],
  [37.35, 165.55, 184],
  [37.95, 166.45, 166],
  [38.15, 165.75, 214],
  [37.6, 164.4, 8],
  [36.9, 163.85, 352],
  // A45499S. Two before the low block of the southern pylon.
  [38.72, 192.6, 268],
  [39.06, 193.9, 236],
  // A45571X. Seven along the flower bed on the far side of the gallery.
  ...([172.12, 172.73, 173.24, 173.93, 174.36, 174.89, 175.55].map((z, i) => [
    51.2 + 0.03 * Math.sin(i * 2.7),
    z,
    90 + 7 * Math.sin(i * 1.9),
  ]) as Seat[]),
  ...([167.6, 168.24, 168.91, 169.81].map((z, i) => [51.22, z, 90 + 8 * Math.sin(i * 2.3)]) as Seat[]),
  // A45532S. Two by the marble box at the foot of La Maîtrise's north column.
  // The camera of A45499S stood between them, so they are pushed a step nearer to the box.
  [38.95, 214.05, 315],
  [38.4, 214.35, 280],
  // A47206S. Along the path to La Maîtrise's great stair, on both sides.
  // They stand in loose groups on the gravel, turned as people left them.
  [15.4, 224.75, 158],
  [16.1, 224.9, 176],
  [18.0, 224.7, 205],
  [18.7, 224.95, 182],
  [19.35, 224.7, 171],
  [21.6, 224.85, 150],
  [22.3, 225.05, 189],
  [24.6, 224.7, 178],
  [25.3, 224.95, 214],
  [26.0, 224.75, 166],
  [28.6, 224.6, 140],
  [29.3, 225.0, 121],
  [15.9, 229.35, 12],
  [16.7, 229.2, 341],
  [18.9, 229.4, 24],
  [19.6, 229.15, 3],
  [21.9, 229.3, 352],
  [22.6, 229.15, 31],
  [23.3, 229.4, 8],
  [26.3, 229.2, 338],
  [27.0, 229.4, 17],
  [28.7, 229.25, 44],
  // A45572S. At the edge of the turf before the figure, turned towards the steps.
  [36.05, 198.05, 72],
  [35.58, 197.95, 66],
  // A47095 and A47094X. The row on the edge of the grass, turned a little to the
  // west, and the knot of chairs past its end. Each is set by the feet and the
  // back in the plate. They look a sixth smaller there, as the ground fell
  // towards the road and the scene's is level.
  [30.75, 245.6, 196, 'iron'],
  [31.15, 246.05, 209],
  [31.6, 246.2, 206],
  [31.98, 246.25, 211],
  [32.42, 246.45, 203],
  [32.84, 246.6, 208],
  [33.72, 245.7, 139],
  [34.4, 244.65, 134],
  [34.92, 243.85, 178, 'arm'],
  [35.08, 244.5, 163],
  [35.52, 243.9, 168, 'arm'],
  [36.6, 240.6, 172, 'arm'],
  [36.05, 243.6, 137],
  [35.55, 239.2, 12],
  [36.3, 239.1, 5],
  // A47889. A folding chair, and an iron one with arms half behind the great trunk.
  [121.35, -179.5, 40],
  [120.78, -179.3, 28, 'arm'],
  // A45525. Along the foot of the Italian front.
  [-19.76, -130.02, 86],
  [-20.37, -129.22, 98],
  [-21.22, -130.77, 78],
  [-21.25, -131.47, 104],
  [-21.07, -132.12, 60],
  [-23.72, -131.96, 88],
  [-24.02, -132.62, 92],
  [-24.13, -133.37, 40, 'folded'],
  // A47136S. On the grass strip and round the lamp by the Belgian portal.
  [21.56, -118.06, 236],
  [22.06, -117.71, 230],
  [23.23, -117.84, 228],
  [25.05, -114.22, 262],
  [24.68, -112.39, 80],
  // A45594S and A45595S. Facing the French gallery along the grass, with bent
  // iron chairs at the near end, then a second knot past the portal of Nancy.
  [34.35, 372.69, 40, 'iron'],
  [34.33, 374.79, 72],
  [33.84, 374.54, 96, 'arm'],
  [33.69, 375.64, 84],
  ...row([33.59, 378.1], [33.48, 388.0], 11, 88, [4]),
  [33.65, 404.0, 78],
  [33.9, 404.9, 108],
  [33.5, 406.1, 92],
  [33.8, 409.6, 70],
  [33.85, 417.6, 96],
  // A45557S. Three loose ones in the foreground, and two by the shrubs.
  [34.47, 368.7, 186, 'iron'],
  [33.65, 367.11, 180],
  [34.02, 369.15, 97],
  [33.83, 357.9, 92],
  [33.9, 358.5, 80],
  // A45489. Loose chairs under and before the foreign gallery. One more stood by the
  // seat on 18 June. A46163S of 31 August is clear there, and so is the walk here.
  [-41.17, 338.8, 238, 'arm'],
  [-40.62, 338.2, 262, 'arm'],
  [-45.67, 330.5, 78],
  [-42.77, 325.6, 180],
  [-37.07, 328.1, 176],
  [-36.62, 332.2, 262],
  [-36.42, 333.6, 288],
  // A47963. Folding chairs left on the terraces by the iron gateways.
  // They stand side on in loose files, all turned from the pavilion.
  ...row([-59.36, 268.1], [-59.1, 266.3], 4, 262),
  [-58.37, 268.1, 256],
  [-58.32, 267.45, 268],
  ...row([-59.5, 256.8], [-59.32, 255.8], 4, 266),
  ...row([-58.55, 256.7], [-58.42, 255.8], 4, 262),
  [-58.5, 276.9, 292],
  [-58.43, 276.5, 288],
  [-58.34, 276.1, 320, 'iron'],
  [-58.24, 275.7, 268],
  // A47058S has one beside the Collectionneur's garden door. A45514 has two more on
  // the paving below, which A45500, A47058S and A46722S show clear.
  [-27.6, 327.5, 176],
  // A45526. Armchairs along the quay behind the urn, and more against a tree.
  [155.5, -95.8, 84, 'arm'],
  [152.2, -96.05, 98, 'arm'],
  [154.1, -95.2, 72, 'arm'],
  [151, -95.6, 112, 'arm'],
  [148.4, -95.3, 30, 'folded'],
  [148.55, -95.75, 28, 'folded'],
  [148.7, -96.2, 33, 'folded'],
  [149.4, -97.6, 86, 'arm'],
  [148.9, -98.5, 104, 'arm'],
  // A45691. Loose chairs between the avenue and the café.
  [140.31, -130.6, 160, 'arm'],
  [141.2, -130.9, 188, 'arm'],
  [143.5, -130.4, 175, 'arm'],
  // The south-west corner of Roubaix, from A46200. Six look out over the path from the edge
  // of the lawn and three look back at them. One stands by the wall.
  [9.95, 363.05, 158],
  [10.6, 362.75, 168],
  [11.35, 362.5, 176],
  [11.95, 362.45, 184],
  [12.85, 362.1, 171],
  [13.65, 361.95, 190],
  [12.35, 363.75, 12],
  [13.3, 363.7, 352],
  [13.95, 363.6, 5],
  [15.5, 360.6, 214],
]

// A45691. The café terrace beyond the avenue. The plate shows two files of
// tables with slatted chairs. Their number is read along the kerb, and the
// depth of the second file is a guess. They stand before the café of Ringuet and keep
// clear of the avenue's trees.
export type Table = { x: number; z: number; turn?: number; kind?: 'crossed' | 'laid' | 'pair' }
export const tables: Table[] = Array.from({ length: 10 }, (_, i) => {
  const [x, z] = [
    [0.9, 3, 5.2, 8.2, 10.5][i % 5] + 0.12 * Math.sin(i * 5.1),
    [6, 7.9][Math.floor(i / 5)] + 0.1 * Math.sin(i * 3.3),
  ]
  // Along the south wall of the café, whose frame leans 6.7 degrees.
  return { x: 123.33 + 0.9932 * x + 0.1167 * z, z: -138.62 - 0.1167 * x + 0.9932 * z }
})
// A45504S, by the museum of Süe et Mare.
tables.push({ x: -16.1, z: 456 }, { x: -17.05, z: 443.2 }, { x: -13.2, z: 444 })
// Six in the shade of the overhang at the back of the Halte-relais, seen from the
// terrace of L'Esprit Nouveau.
const halte = (u: number, v: number) => ({
  x: -158.83 + 0.6997 * u + 0.7145 * v,
  z: -171 - 0.7145 * u + 0.6997 * v,
})
for (let i = 0; i < 6; i++) tables.push(halte(13.35 - i * 1.7, -8.86 - 0.9 * (i % 2)))
for (const [i, { x, z }] of tables.entries())
  for (let k = 0; k < (i % 3 ? 3 : 2); k++) {
    const a = i * 1.1 + k * 2.15,
      r = 0.64 + 0.12 * Math.sin(i + k * 2)
    const c = Math.sin(a),
      d = Math.cos(a)
    // No chair stands half on the kerb of the back terrace, z -171.88.
    const back = z + d * r,
      clear = Math.abs(back + 171.88) < 0.3 ? -171.56 : back
    seats.push([x + c * r, clear, (Math.atan2(-c, d) * 180) / Math.PI + 14 * Math.sin(i * 2 + k)])
  }

// The café terrace of the Halte-relais, from the stair to the far end. The feet of the
// chairs in A45625S to A45627S and in Cnum plate II-51 fall on the same two files, one
// under the edge of the balcony and one in its shade. Bearings are from the long front.
const sitter = (u: number, v: number, way: number, kind: SeatKind) => {
  const { x, z } = halte(u, v)
  seats.push([x, z, 44.4 + way, kind])
}
for (const [file, v] of [2.45, 1.08].entries())
  for (let i = 0; i < 8 - file; i++) {
    const u = 2.95 + 1.6 * i + 0.8 * file + 0.09 * Math.sin(i * 5.3 + file),
      // The first two stand before the foot of the stair, the others in line with it.
      out = (file === 0 && i < 2 ? 4.12 : v) + 0.13 * Math.sin(i * 3.7 + file)
    tables.push({ ...halte(u, out), turn: 44.4 - 90 + 5 * Math.sin(i * 2.9), kind: 'crossed' })
    // Two face each other across the table. Some have a third with its back to the lawn.
    const fan = (i * 3 + file) % 4 === 1
    sitter(u - 0.5, out + 0.05, 8 * Math.sin(i * 7.1), fan ? 'fan' : 'cane')
    sitter(u + 0.5, out - 0.06, 180 + 10 * Math.sin(i * 4.7 + 1), (i + file) % 4 === 2 ? 'fan' : 'cane')
    if (file === 0 && i % 3 === 1) sitter(u + 0.05, out + 0.62, -90 + 9 * Math.sin(i), 'cane')
    if (file === 1 && i % 2) sitter(u - 0.05, out - 0.42, 90 + 7 * Math.sin(i), 'cane')
  }
// Two laid tables at the foot of the stair, with a chair or two.
tables.push(
  { ...halte(-0.62, 4.05), turn: 52, kind: 'pair' },
  { ...halte(-1.95, 3.75), turn: 40, kind: 'laid' },
)
sitter(0.3, 4.6, 190, 'cane')
sitter(-2.3, 4.6, -75, 'cane')
// In the shade under the terrace: a cloth at the corner, then a file of wicker.
tables.push(
  { ...halte(-1.5, -1.9), turn: 30, kind: 'laid' },
  { ...halte(-2.3, -2.95), turn: 48, kind: 'laid' },
)
sitter(-2.35, -1.75, 12, 'straw')
sitter(-3.05, -3.1, 8, 'straw')
for (let i = 0; i < 4; i++)
  sitter(-3.5 + 0.1 * Math.sin(i * 4), -4.3 - 0.85 * i, 12 + 9 * Math.sin(i * 3), 'blue')
sitter(-1.6, -3.2, 172, 'blue')

// A45691. Green city benches on the far footway, facing the basin.
// The last has its end in A45591S.
export const benches = [
  { x: 149.9, z: -120.1, facing: 174 },
  { x: 141.4, z: -121, facing: 174 },
  { x: -9.1, z: 170.9, facing: 176 },
]

// Painted cases on short feet. A47967S and A47096S show dark conifers in
// pale blue cases about 45 cm square and clipped yews in smaller ones.
export type Crate = {
  x: number
  z: number
  size: number
  plant: 'conifer' | 'clipped' | 'fir'
  top: number
}
export const crates: Crate[] = [
  { x: 9.75, z: 129.5, size: 0.56, plant: 'conifer', top: 3.5 },
  { x: 9.75, z: 132.44, size: 0.58, plant: 'conifer', top: 3.85 },
  { x: 9.6, z: 137.0, size: 0.46, plant: 'clipped', top: 1.42 },
  { x: 9.85, z: 137.58, size: 0.58, plant: 'conifer', top: 3.75 },
  { x: 9.6, z: 138.15, size: 0.46, plant: 'clipped', top: 1.44 },
  { x: 9.5, z: 142.5, size: 0.46, plant: 'clipped', top: 1.38 },
  { x: 9.75, z: 143.25, size: 0.58, plant: 'conifer', top: 3.4 },
  // Right of the porch in A47096S and A45593S, thin and feathery. Its pair stands
  // on the small lawn, see `cornerBed` in lambert.ts.
  { x: 17.3, z: 144.75, size: 0.54, plant: 'fir', top: 3.27 },
]

// A45525. Clipped heads on bare stems, in small round tubs. Two stand on the
// ledge along the Italian front, four on the ends of the steps. The seat is
// the height of the step under each tub.
export const standards = [
  { x: -25.11, z: -116.19, top: 2.3, width: 0.72, seat: 0.75 },
  { x: -23.83, z: -119.93, top: 2.2, width: 0.62, seat: 0.15 },
  { x: -24.66, z: -120.7, top: 2.2, width: 0.66, seat: 0.45 },
  { x: -25.38, z: -121.13, top: 2.2, width: 0.64, seat: 0.75 },
  { x: -25.08, z: -124.85, top: 2.2, width: 0.66, seat: 0.45 },
  { x: -24.44, z: -126.02, top: 2.2, width: 0.62, seat: 0.15 },
  { x: -26.46, z: -129.62, top: 2.3, width: 0.68, seat: 0.75 },
]

// Concrete posts with two bell lamps, the kind before Italy. This one stands on
// the forecourt of plot 44, where its lines in A47096S and A47967S cross.
export const bellLamps = [{ x: 47.65, z: 140.07, turn: 30 }]

// On the lawn before the last trellis panel, in A47096S, A45570 and A47977S. The
// aerial of 24 May 1925 shows a pale dot there. The slope of the boards in A47096S
// and their narrow edges in the other two give the bearing.
export const signposts = [{ x: 30.3, z: 148.15, facing: 236 }]

// A45525. White timber stand beyond the Italian pavilion, seen across the
// avenue. A45534 looks past Britain at a darker one under the chestnuts, whose
// width and SOUVENIRS board are in A47918S and A47919S.
export const kiosks = [
  { x: -33.43, z: -135.95, facing: 62, w: 2.3, d: 1.5, h: 2.5, dark: false },
  { x: -44.1, z: -103.9, facing: 92, w: 3.5, d: 2.1, h: 3.5, dark: true },
]

// On 18 June it stood edge on to the avenue beside the pier of Vacherot's pergola (A45517S).
// Four days later it had moved two metres out, before the Mulhouse hedge (A45578S).
export const boards = [{ x: -16.9, z: 337.75, facing: 347 }]

// A45415. The first-aid chest at the end of the patio fence.
export const chests = [{ x: -63.35, z: 344.08, facing: 205 }]

// Shared with the walk, so nobody passes through a chair or a crate.
const cell = 4
const grid = new Map<string, [number, number, number][]>()
function solid(x: number, z: number, r: number) {
  const reach = r + 0.01
  for (let i = Math.floor((x - reach) / cell); i <= Math.floor((x + reach) / cell); i++)
    for (let j = Math.floor((z - reach) / cell); j <= Math.floor((z + reach) / cell); j++) {
      const key = i + ',' + j
      const list = grid.get(key)
      if (list) list.push([x, z, r])
      else grid.set(key, [[x, z, r]])
    }
}
for (const [x, z] of seats) solid(x, z, 0.36)
for (const { x, z, size } of crates) solid(x, z, size / 2 + 0.12)
for (const { x, z } of standards) solid(x, z, 0.36)
for (const { x, z } of signposts) solid(x, z, 0.5)
for (const { x, z } of bellLamps) solid(x, z, 0.35)
for (const { x, z } of [...boards, ...chests]) solid(x, z, 0.45)
for (const { x, z } of tables) solid(x, z, 0.4)
for (const { x, z, facing } of benches)
  for (const s of [-0.85, 0, 0.85])
    solid(x + s * Math.cos((facing * Math.PI) / 180), z + s * Math.sin((facing * Math.PI) / 180), 0.42)
for (const { x, z, w, d } of kiosks) solid(x, z, Math.hypot(w, d) / 2 + 0.2)

export function hitsLife(x: number, z: number) {
  const near = grid.get(Math.floor(x / cell) + ',' + Math.floor(z / cell))
  return !!near && near.some(([u, v, r]) => (x - u) ** 2 + (z - v) ** 2 < r * r)
}
