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
  [-724, -6],
  [-694, -13],
  [-694.5, -35.5],
  [-681.5, -47.2],
  [-662, -47.2],
  [-661.5, -55.5],
  [-590, -60],
  [-450, -73],
  [-370, -81.5],
  [-280, -92.2],
  [-244, -88],
  // Around the Grand Palais
  [-242, -192],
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
  [122.8, -230.3],
  [125.8, -227.6],
  [139.4, -230],
  [141, -236],
  [139.4, -245],
  [138.3, -259],
  [145.6, -264],
  // The gardens to the Place de la Concorde
  [175.5, -253],
  [178, -250.5],
  [287, -210],
  [336, -191],
  [402, -191],
  [402, -128],
  [355, -118],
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
  [122.2, 247],
  [122.2, 274],
  [122.2, 282],
  [157, 286],
  [157, 312],
  [120.5, 314],
  [120.6, 586],
  // West side
  [-125.4, 586],
  [-125.4, 448],
  [-142, 444],
  [-142, 419],
  [-125.4, 415],
  [-125.4, 340],
  [-154, 332],
  [-154, 282],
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
  [-780, 14],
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
  { name: 'Porte d’Honneur', x: 0, z: -188, sure: 0.5, from: 'plan VII, photographs' },
  { name: 'Porte Grand Palais', x: -44, z: -273, sure: 4, from: 'Plumet' },
  { name: 'Porte Jean Goujon', x: -190, z: -368, sure: 5, from: 'Plumet' },
  { name: 'Porte Victor-Emmanuel III, east', x: -223, z: -78, sure: 1.5, from: 'plan VII' },
  { name: 'Porte Victor-Emmanuel III, west', x: -262, z: -72.5, sure: 3, from: 'plan IX' },
  { name: 'Porte Albert Iᵉʳ', x: -594, z: -57, sure: 4, from: 'plan XI' },
  { name: 'Porte de l’Alma', x: -855, z: 188, sure: 8, from: 'plan X, Plumet' },
  { name: 'Porte Latour-Maubourg, east', x: -190, z: 106, sure: 2, from: 'plan V' },
  { name: 'Porte Latour-Maubourg, west', x: -244, z: 121, sure: 4, from: 'plan VIII' },
  { name: 'Porte d’Orsay', x: 107, z: 79.5, sure: 2, from: 'A45692S, A45693S' },
  { name: 'Porte de la Concorde', x: 345, z: -157, sure: 1.5, from: 'plan VI, photographs' },
  { name: 'Porte Université-Fabert', x: -123.2, z: 296.8, sure: 0.4, from: 'A73233X, A48046S' },
  { name: 'Porte Saint-Dominique-Fabert', x: -125.3, z: 431.6, sure: 0.4, from: 'A47249S' },
  { name: 'Porte Université-Constantine', x: 113.5, z: 292, sure: 0.4, from: 'A47114' },
  { name: 'Porte Saint-Dominique-Constantine', x: 121, z: 413.3, sure: 0.5, from: 'plan III, A45673S' },
  { name: 'Porte Grenelle-Fabert', x: -62, z: 576, sure: 0.5, from: 'plan II, Levard’s drawing' },
  { name: 'Porte Grenelle-Constantine', x: 58.3, z: 576, sure: 0.5, from: 'plan II, Levard’s drawing' },
]

// What closed the fair between its gates. The roman numbers are the detail
// plans of the official report of 1931. `sure` is the doubt in metres. Lengths
// of the fence on the esplanade are built from src/gates/fencePlan.ts, which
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
      [120, 245],
      [122.2, 274],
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
      [-691.6, -15.1],
      [-692.8, -34.8],
      [-681, -45.7],
      [-666, -45.4],
      [-659.7, -46.9],
      [-660.2, -54],
      [-608.8, -57.1],
      [-605.9, -56.5],
    ],
  },
  {
    name: 'Cours Albert Iᵉʳ, east',
    kind: 'boards',
    height: 2.4,
    sure: 4,
    from: 'plans IX and XI',
    line: [
      [-582.4, -58.2],
      [-580.3, -58.9],
      [-532.7, -62],
      [-530.7, -60.3],
      [-526.7, -60.7],
      [-524.4, -63.1],
      [-460.7, -70.4],
      [-457.9, -67.7],
      [-452.2, -68.2],
      [-450, -71.5],
      [-351.7, -82.3],
      [-280, -90.6],
      [-275.5, -85.6],
    ],
  },
  {
    name: 'Avenue Victor-Emmanuel III',
    kind: 'boards',
    height: 2.4,
    sure: 1.5,
    from: 'plan VII',
    line: [
      [-220.5, -92.2],
      [-223.6, -95],
      [-230.7, -94.3],
      [-236.8, -98.9],
      [-234.4, -100.8],
      [-236.2, -118.4],
      [-238.2, -116.8],
      [-239.5, -129.6],
      [-240, -133.8],
      [-246.4, -193.6],
      [-218.6, -195.7],
      [-215, -191.4],
      [-212.4, -189.1],
      [-209.6, -189.4],
      [-207, -190.4],
      [-204, -197.5],
      [-199.6, -197.9],
      [-196, -202],
      [-196, -207.1],
      [-187.9, -208.2],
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
    name: 'Petit Palais garden',
    kind: 'boards',
    height: 2.4,
    sure: 2,
    from: 'plan VI',
    line: [
      [61.7, -205.2],
      [122.8, -230.3],
      [125.8, -227.6],
      [139.4, -230],
      [141, -236],
      [139.4, -245],
      [138.3, -259],
    ],
  },
  {
    name: 'Champs-Élysées gardens',
    kind: 'building',
    height: 6,
    sure: 3,
    from: 'plan VI',
    line: [
      [138.3, -259],
      [145.6, -264],
      [175.5, -253],
      [178, -250.5],
      [250, -225],
      [290, -209.5],
      [317, -200],
      [333, -193.5],
      [335, -188],
    ],
  },
  {
    name: 'Concorde, between the pay desks',
    kind: 'boards',
    height: 2.4,
    sure: 2,
    from: 'plan VI',
    line: [
      [334, -176],
      [327, -160],
      [330, -145],
      [341, -137],
    ],
  },
]

export function inFair(x: number, z: number) {
  // Most questions are about the middle of the site.
  if (Math.abs(x) < 42 && z > -205 && z < 586) return true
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
export const beyond = (x: number, z: number) => (inFair(x, z) ? 0 : edge(x, z).away)
