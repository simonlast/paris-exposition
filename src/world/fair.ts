// The ground of the exposition, as one outline in site metres. Visitors walk
// inside it, and everything beyond is scenery. Move a point here and the paths,
// the landings and the haze all follow.
//
// Traced from the detail plans of the official report of 1931 and Plumet's plan
// of 1925, which draw the fence and name the gates, with the esplanade set by
// the air photograph of 24 May 1925. See docs/places/outline.md. Some places go
// beyond the fence on purpose: the arrival in front of the Porte d'Honneur, the
// arrival at the Porte de la Concorde, and the two station trenches, which the
// fair surrounds. It also takes in the street before three gates, from where
// they were photographed.
type Point = readonly [x: number, z: number]
export const outline: readonly Point[] = [
  // Right bank, from the Place de l'Alma to the Pont des Invalides
  [-722.7, 2.8],
  [-692.9, -5.3],
  [-694.2, -27.7],
  [-681.6, -39.9],
  [-662.1, -40.6],
  [-661.9, -48.9],
  [-590.6, -55.9],
  [-450, -69],
  [-370, -77.5],
  [-280, -88.2],
  [-244, -88],
  // Around the Grand Palais
  [-236.8, -180.3],
  [-256, -196],
  [-256, -342],
  [-215, -353],
  [-135, -393],
  [-47, -380],
  [-45, -292],
  // Arrival between the two palaces
  [43, -292],
  [43, -211],
  [58, -208],
  [126.4, -221.1],
  [129.1, -218.5],
  [141.3, -220.7],
  [144.4, -226.8],
  [143.4, -235.7],
  [143.2, -249.6],
  [150.6, -254.6],
  // The gardens to the Place de la Concorde
  [179, -243.6],
  [181.3, -241.1],
  [284.6, -200.8],
  [331, -181.9],
  [414, -181.9],
  [417, -120],
  [355, -110],
  // Across the river to the white boards that closed the low quay in
  // A-144_0029, and back under the street to the boards of plan V
  [314.4, 20],
  [317, 45.5],
  [186, 58.8],
  [186, 62],
  // The street before the Porte d'Orsay, where A45693S was taken
  [168, 78],
  [122, 80],
  [120, 94],
  // East side of the esplanade
  [116, 122],
  [116, 222],
  [117, 245],
  [120.45, 247],
  [120.45, 274],
  [121.5, 282],
  [135.5, 283.8],
  [157, 283.8],
  [157, 301.4],
  [135.5, 302.4],
  [135.5, 314],
  [120.5, 314],
  [120.6, 586],
  // West side
  [-125.4, 586],
  [-125.4, 448],
  [-137.2, 444],
  [-137.2, 438.6],
  [-142, 438.6],
  [-142, 429.6],
  [-137.2, 429.4],
  [-137.2, 419],
  [-125.4, 415],
  [-125.4, 340],
  [-137.2, 336],
  [-137.2, 305.4],
  [-154, 305],
  [-154, 284],
  [-137.2, 284],
  [-125.4, 278],
  [-125.4, 226],
  [-124, 224],
  [-124, 148.4],
  // Round the toy village
  [-147, 141.7],
  [-199, 147],
  [-208, 140],
  // Left bank to the Pont de l'Alma, and back across the river
  [-245, 143],
  [-380, 150],
  [-549, 166],
  [-700, 182],
  [-848, 197.5],
  [-856, 195.5],
  [-863, 180],
  [-866, 143],
  [-777.9, 24.7],
]

// The entrances, each at the middle of its way through.
export interface Gate {
  name: string
  x: number
  z: number
  // Metres of doubt, and what the place and the look were read from.
  sure: number
  from: string
}
export const gates: readonly Gate[] = [
  { name: 'Porte d’Honneur', x: 0.6, z: -183, sure: 0.5, from: 'plan VII, photographs' },
  { name: 'Porte Grand Palais', x: -44, z: -273, sure: 4, from: 'Plumet' },
  { name: 'Porte Jean Goujon', x: -190, z: -368, sure: 5, from: 'Plumet' },
  { name: 'Porte Victor-Emmanuel III, east', x: -217.4, z: -70, sure: 1.5, from: 'plan VII' },
  { name: 'Porte Victor-Emmanuel III, west', x: -261.4, z: -64, sure: 3, from: 'plan IX' },
  { name: 'Porte Albert Iᵉʳ', x: -594.6, z: -53.1, sure: 4, from: 'plan XI' },
  { name: 'Porte de l’Alma', x: -855, z: 188, sure: 8, from: 'plan X, Plumet' },
  { name: 'Porte Latour-Maubourg, east', x: -190, z: 106, sure: 2, from: 'plan V' },
  { name: 'Porte Latour-Maubourg, west', x: -244, z: 121, sure: 4, from: 'plan VIII' },
  { name: 'Porte d’Orsay', x: 107, z: 79.5, sure: 2, from: 'A45692S, A45693S' },
  { name: 'Porte de la Concorde', x: 344.7, z: -148.8, sure: 1.5, from: 'plan VI, photographs' },
  { name: 'Porte Université-Fabert', x: -123.2, z: 296.8, sure: 0.4, from: 'A73233X, A48046S' },
  { name: 'Porte Saint-Dominique-Fabert', x: -125.3, z: 431.6, sure: 0.4, from: 'A47249S' },
  { name: 'Porte Université-Constantine', x: 113.5, z: 292, sure: 0.4, from: 'A47114' },
  { name: 'Porte Saint-Dominique-Constantine', x: 121, z: 413.3, sure: 0.5, from: 'plan III, A45673S' },
  { name: 'Porte Grenelle-Fabert', x: -62, z: 576, sure: 0.5, from: 'plan II, Levard’s drawing' },
  { name: 'Porte Grenelle-Constantine', x: 58.3, z: 576, sure: 0.5, from: 'plan II, Levard’s drawing' },
]

// What closed the fair between its gates. The roman numbers are the detail
// plans of the official report of 1931. `sure` is the doubt in metres. Lengths
// of the fence on the esplanade are built from src/places/gates/fencePlan.ts, which
// holds every corner.
export type Closure = 'boards' | 'building' | 'wall' | 'road gate'
export interface Section {
  name: string
  kind: Closure
  height: number
  sure: number
  from: string
  line: readonly Point[]
}
export const sections: readonly Section[] = [
  {
    name: 'Rue Fabert',
    kind: 'boards',
    height: 2.4,
    sure: 0.5,
    from: 'plans II to IV, A48046S',
    line: [
      [-125.4, 226],
      [-125.4, 272],
      [-125, 303.5],
      [-125.4, 327],
      [-125.5, 585],
    ],
  },
  {
    name: 'Rue de Constantine',
    kind: 'boards',
    height: 2.4,
    sure: 0.5,
    from: 'plans II to IV, A47114',
    line: [
      [95, 245.5],
      [118.1, 245],
      [120.45, 274],
      [113.5, 292],
      [120.2, 313.5],
      [120.7, 586],
    ],
  },
  {
    name: 'Rue de Grenelle, west',
    kind: 'boards',
    height: 2.4,
    sure: 0.7,
    from: 'plan II',
    line: [
      [-124.5, 586],
      [-81, 586],
      [-70.5, 579.5],
      [-70.5, 576.7],
    ],
  },
  {
    name: 'Rue de Grenelle, east',
    kind: 'boards',
    height: 2.4,
    sure: 0.7,
    from: 'plan II',
    line: [
      [66, 577.5],
      [66, 579.5],
      [76.5, 587],
      [120, 587],
    ],
  },
  {
    name: 'Station trench, west',
    kind: 'wall',
    height: 1.1,
    sure: 1,
    from: 'plan IV, air photograph',
    line: [
      [-124, 118],
      [-124, 222],
    ],
  },
  {
    name: 'Station trench, east',
    kind: 'wall',
    height: 1.1,
    sure: 1,
    from: 'plan IV, air photograph',
    line: [
      [113.5, 122],
      [113.5, 220],
    ],
  },
  {
    name: 'Quai d’Orsay, east',
    kind: 'boards',
    height: 2.6,
    sure: 2,
    from: 'plan V, A45692S',
    line: [
      [106.2, 71.7],
      [131.5, 69.3],
      [186, 61.5],
      [186, 59.2],
    ],
  },
  {
    name: 'Low quay, east',
    kind: 'boards',
    height: 2.3,
    sure: 3,
    from: 'A-144_0029',
    line: [
      [314.9, 22],
      [316, 34.8],
    ],
  },
  {
    name: 'Toy village',
    kind: 'boards',
    height: 3,
    sure: 1.5,
    from: 'plan V, A45675S',
    line: [
      [-183, 116],
      [-183, 121],
      [-202, 123],
      [-209, 131],
      [-208, 140],
      [-199, 147],
      [-147, 141],
      [-129, 146],
    ],
  },
  {
    name: 'Quai d’Orsay, Invalides to the footbridge',
    kind: 'boards',
    height: 2.4,
    sure: 4,
    from: 'plan VIII',
    line: [
      [-243.4, 126.5],
      [-243, 133],
      [-245, 137.5],
      [-302, 142],
      [-311, 141],
      [-315, 143],
      [-385, 149],
    ],
  },
  {
    name: 'Quai d’Orsay, footbridge to the Pont de l’Alma',
    kind: 'boards',
    height: 2.4,
    sure: 7,
    from: 'plans VIII and X',
    line: [
      [-385, 149],
      [-549, 165],
      [-705, 181],
      [-848, 196],
      [-855, 194],
    ],
  },
  {
    name: 'Pont de l’Alma',
    kind: 'boards',
    height: 2.4,
    sure: 7,
    from: 'plan X',
    line: [
      [-855, 194],
      [-861, 179],
      [-863, 157],
    ],
  },
  {
    name: 'Cours Albert Iᵉʳ, west',
    kind: 'boards',
    height: 2.4,
    sure: 4,
    from: 'plan XI',
    line: [
      [-690.6, -7.5],
      [-692.5, -27.1],
      [-681.1, -38.4],
      [-666.1, -38.6],
      [-659.8, -40.3],
      [-660.6, -47.4],
      [-609.3, -52.3],
      [-606.4, -51.8],
    ],
  },
  {
    name: 'Cours Albert Iᵉʳ, east',
    kind: 'boards',
    height: 2.4,
    sure: 4,
    from: 'plans IX and XI',
    line: [
      [-583, -54.3],
      [-580.9, -55.1],
      [-533.4, -59.8],
      [-531.4, -58.2],
      [-527.4, -58.8],
      [-524.4, -59.1],
      [-460.7, -66.4],
      [-457.9, -63.7],
      [-452.2, -64.2],
      [-450, -67.5],
      [-351.7, -78.3],
      [-280, -86.6],
      [-275.5, -81.6],
    ],
  },
  {
    name: 'Avenue Victor-Emmanuel III',
    kind: 'boards',
    height: 2.4,
    sure: 1.5,
    from: 'plan VII',
    line: [
      [-215.1, -83.8],
      [-218.2, -86.5],
      [-225.2, -85.8],
      [-231.2, -90.2],
      [-228.9, -92],
      [-230.7, -109.1],
      [-232.7, -107.5],
      [-234, -119.9],
      [-234.5, -123.9],
      [-241.2, -181.8],
      [-213.9, -184.1],
      [-210.3, -180],
      [-207.7, -177.8],
      [-205, -178.1],
      [-202.4, -179.1],
      [-199.5, -186],
      [-195.2, -186.4],
      [-191.7, -190.4],
      [-191.7, -195.4],
      [-183.8, -196.5],
    ],
  },
  {
    name: 'Grand Palais',
    kind: 'building',
    height: 20,
    sure: 2,
    from: 'plan XII, Plumet',
    line: [
      [-189, -225],
      [-256, -342],
      [-135, -393],
      [-47, -380],
      [-46, -208],
    ],
  },
  {
    name: 'Porte d’Honneur to the Petit Palais',
    kind: 'wall',
    height: 2.3,
    sure: 2,
    from: 'plan VII, CNAM-III-5',
    line: [
      [35.7, -195.8],
      [46.3, -195.8],
      [52.9, -195.1],
      [67.3, -197.1],
    ],
  },
  {
    name: 'Petit Palais garden',
    kind: 'boards',
    height: 2.4,
    sure: 2,
    from: 'plan VI',
    line: [
      [67.3, -197.1],
      [126.4, -221.1],
      [129.1, -218.5],
      [141.3, -220.7],
      [144.4, -226.8],
      [143.4, -235.7],
      [143.2, -249.6],
    ],
  },
  {
    name: 'Champs-Élysées gardens',
    kind: 'building',
    height: 6,
    sure: 3,
    from: 'plan VI',
    line: [
      [143.2, -249.6],
      [150.6, -254.6],
      [179, -243.6],
      [181.3, -241.1],
      [249.6, -215.8],
      [287.5, -200.3],
      [313.1, -190.9],
      [328.3, -184.4],
      [329.9, -178.9],
    ],
  },
  {
    name: 'Concorde, between the pay desks',
    kind: 'boards',
    height: 2.4,
    sure: 2,
    from: 'plan VI',
    line: [
      [328.1, -167],
      [320.3, -151.2],
      [322.3, -136.3],
      [332.5, -128.3],
    ],
  },
]

// Squares of 16 m through which no part of the outline runs are wholly in or out.
const square = 16
const squares = new Map<number, boolean | undefined>()
export function inFair(x: number, z: number) {
  const i = Math.floor(x / square),
    j = Math.floor(z / square)
  const key = (i + 4096) * 8192 + j + 4096
  let whole = squares.get(key)
  if (whole === undefined && !squares.has(key)) {
    const [u, v] = [(i + 0.5) * square, (j + 0.5) * square]
    squares.set(key, (whole = edge(u, v).away > square * Math.SQRT1_2 ? within(u, v) : undefined))
  }
  return whole ?? within(x, z)
}
function within(x: number, z: number) {
  let inside = false
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, az] = outline[i],
      [bx, bz] = outline[j]
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside
  }
  return inside
}
// The nearest point on the outline, and how far away it is.
export function edge(x: number, z: number) {
  let best = { x, z, away: Infinity }
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, az] = outline[j],
      dx = outline[i][0] - ax,
      dz = outline[i][1] - az
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    const px = ax + dx * t,
      pz = az + dz * t
    const away = Math.hypot(x - px, z - pz)
    if (away < best.away) best = { x: px, z: pz, away }
  }
  return best
}
// Metres outside the fair, and 0 within it.
export function beyond(x: number, z: number) {
  if (inFair(x, z)) return 0
  // A map asks this of thousands of points while the page opens, so nothing is made here.
  let least = Infinity
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const from = outline[j],
      to = outline[i]
    const dx = to[0] - from[0],
      dz = to[1] - from[1],
      px = x - from[0],
      pz = z - from[1]
    const t = Math.max(0, Math.min(1, (px * dx + pz * dz) / (dx * dx + dz * dz)))
    const right = px - dx * t,
      down = pz - dz * t
    least = Math.min(least, right * right + down * down)
  }
  return Math.sqrt(least)
}

/** How low an eye may go so many metres outside. The lowest way rises with the distance. */
export const riseBeyond = (out: number) => 5 + out * 0.8
