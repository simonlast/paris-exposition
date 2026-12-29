import { nearLine, stretchGLSL } from '../geometry/nearLine.ts'
import { fountain } from '../places/south/courtSites.ts'
// Carriageways, kerbs and paving on the two banks, in survey metres.
// Distances are negative on the roadway. The centre avenue continues the
// kerb line of the bridge.
export const kerbLine = 6.307
const slope = Math.hypot(1, 0.1)

function box(x: number, z: number, x0: number, x1: number, z0: number, z1: number, r = 0) {
  const dx = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2 + r,
    dz = Math.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2 + r
  return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0) - r
}
// Join two carriageways with a swept corner of the given radius.
function sweep(a: number, b: number, r: number) {
  return Math.max(r, Math.min(a, b)) - Math.hypot(Math.max(r - a, 0), Math.max(r - b, 0))
}

// Distance to a road of the given half width along a centre line.
function lane(x: number, z: number, line: [number, number][], half: number) {
  let d = Infinity
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1],
      [bx, bz] = line[i]
    const ux = bx - ax,
      uz = bz - az
    const t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)))
    d = Math.min(d, Math.hypot(x - ax - t * ux, z - az - t * uz))
  }
  return d - half
}

// Signed distance to a simple polygon.
function polygon(x: number, z: number, ring: [number, number][]) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i],
      [bx, bz] = ring[j]
    if (az > z !== bz > z && x < ax + ((z - az) * (bx - ax)) / (bz - az)) inside = !inside
  }
  return lane(x, z, [...ring, ring[0]], 0) * (inside ? -1 : 1)
}
// The right bank, traced from plans VI and VII of the official report of 1931,
// which fit the survey of today to about a metre (docs/places/positions.md).
// The avenue between the wings of the gate, its funnel, and the kerbs that
// cross the mouth of the drive (CNAM-II-10).
// Behind the gate the road opens into a bay before each palace and passes the
// street along the north side of the Petit Palais (A-144_0025, see plaza.ts).
const bay: [number, number][] = [
  [10.5, -245.7],
  [12, -249.2],
  [14.6, -251.2],
  [17.7, -252.3],
  [17.7, -286.2],
  [14.6, -287.4],
  [12, -289.4],
  [10.5, -292.7],
]
const forecourt: [number, number][] = [
  [10.5, -334.2],
  [12.4, -336.4],
  [48, -336.9],
  [48, -341],
  [12.6, -340.6],
  [10.5, -343],
  [10.5, -420],
  [-9.8, -420],
  ...bay.map(([x, z]): [number, number] => [0.7 - x, z]).reverse(),
  [-9.7, -170.5],
  [-8.6, -168],
  [-5.3, -164.5],
  [-5.3, -158.9],
  [-14.5, -151],
  [-14.5, -146],
  [14.3, -148],
  [14.3, -153.8],
  [6.1, -158.3],
  [6.1, -163.6],
  [9.4, -167.4],
  [10.2, -170],
  [10.5, -200],
  ...bay,
]
// The drive of the Cours-la-Reine, from the avenue Victor-Emmanuel III to the
// paved court before the pay desks of the Porte de la Concorde.
const drive: [number, number][] = [
  [-243.5, -146],
  [-241.6, -133.5],
  [-239.4, -129],
  [-235, -126.7],
  [-125, -138.6],
  [-36, -148.6],
  [-14.5, -151],
  [14.3, -153.8],
  [45, -157],
  [67, -158.8],
  [100, -161.7],
  [150, -166.9],
  [200, -173.6],
  [243, -179.2],
  [270, -182.3],
  [303, -186],
  [317, -186.4],
  [323.5, -184.2],
  [325.4, -179],
  [324.6, -167],
  [318, -164.6],
  [306, -166],
  [302.9, -167.4],
  [303.6, -170.6],
  [301.4, -174.6],
  [296, -176.3],
  [250, -170.6],
  [210, -165.2],
  [175, -160.6],
  [146, -157.7],
  [142.8, -155.4],
  [141.7, -150],
  [132.6, -150],
  [132, -154.4],
  [130, -156],
  [100, -152.8],
  [66, -150.4],
  [36, -147.2],
  [32, -145.3],
  [30, -142],
  [29.9, -138],
  [-30.4, -133],
  [-30.9, -135.4],
  [-33, -138],
  [-36, -139],
  [-65, -135.9],
  [-150, -126.4],
  [-200, -120.4],
  [-205, -119.6],
  [-207.7, -117.8],
  [-208.3, -114.5],
  [-212, -114],
  [-214.4, -117.4],
  [-231, -116.4],
  [-236.6, -112],
  [-245, -116],
]
// Open square between Italy, Belgium, Britain and Japan, down to the bridge.
const square: [number, number][] = [
  [-30.4, -136],
  [-30.7, -113],
  [-29, -97],
  [-27.4, -87],
  // A45534 shows this kerb pass behind the lamp's island before Britain, across a strip of road.
  [-25, -83.9],
  [-18.8, -82.6],
  [-14.6, -80.4],
  [-11.6, -77],
  [-10.1, -72],
  [-9.6, -65],
  [-6.31, -61],
  [6.31, -61],
  [9.7, -65],
  [9.9, -75],
  [10.7, -80.5],
  [13, -84.8],
  [17.5, -87.8],
  [24, -89.3],
  [29.9, -95],
  [30, -139],
  [14.3, -152],
  [-14.5, -150],
]
// Paved islands with tall lamps and masts. The first reaches 3.4 m south of its lamp in
// A45523S, and its south end is in A47919S.
const islands = [
  { x: -13.9, z: -132.4, r: 2.8 },
  { x: 13.8, z: -134.4, r: 1.75 },
  { x: -17, z: -99, r: 2 },
  { x: 13.5, z: -93.5, r: 1.05 },
]
const inland = (x: number, z: number) =>
  Math.min(...islands.map((i) => Math.hypot(x - i.x, z - i.z) - i.r))

export const mallKerbs = [-10.7, 8.9] as const
// Beside the Lambert gardens a stone walk moves both kerbs. Measured in
// A47096S on the east and A46194S on the west, which mirror each other.
function mallEdge(x: number, z: number) {
  const ramp = (a: number, b: number) => {
    const t = Math.min(1, Math.max(0, (z - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }
  const beside = ramp(130, 156) - ramp(189, 215)
  return box(x, z, mallKerbs[0] + 0.74 * beside, mallKerbs[1] + 0.36 * beside, 86, 240)
}

// Rue Fabert and rue de Constantine run past the outer fence. Kerbs come from
// the official plans of 1931. The eastern one turns in to the forecourt of the
// Porte Université-Constantine. The chart ends a metre into that road, and the
// ground beyond repeats its edge. In the west the streets close round the
// island of the toy village, whose kerb is drawn on plate I.
function sideStreets(x: number, z: number) {
  const u = 0.99415 * (x + 175) - 0.108 * (z - 132.5),
    v = 0.99415 * (z - 132.5) + 0.108 * (x + 175)
  const isle = box(u, v, -37.7, 35.6, -16.8, 17.9, u < 0 ? 17 : 6)
  const square = Math.max(box(x, z, -233, -126.7, 80, 158.5, 5), (89.5 - z - 0.1 * x) / slope)
  const fabert = Math.max(sweep(square, box(x, z, -136.6, -126.7, 112, 588.5, 5), 4), -isle)
  const constantine = box(x, z, 121.5, 160, 232, 588.5, 5)
  const forecourt = box(x, z - 0.055 * (x - 113.5), 111.9, 130, 288.6, 295.5)
  return Math.min(fabert, sweep(constantine, forecourt, 4))
}

// The refuges of the place at the Pont des Invalides, each with its lamp: two round ones
// and a long one between the tram tracks. Ends of the middle line, and radius.
export const refuges: [x: number, z: number, x2: number, z2: number, r: number][] = [
  [-255.25, -107.35, -255.25, -107.35, 2.5],
  [-252.1, -86.4, -252.1, -86.4, 2.65],
  [-250.35, -133.9, -249.5, -127.2, 0.85],
]
const refuge = (x: number, z: number) =>
  Math.min(
    ...refuges.map(([a, b, c, d, r]) => {
      const u = c - a,
        v = d - b
      const t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)))
      return Math.hypot(x - a - t * u, z - b - t * v) - r
    }),
  )
// Avenue Victor-Emmanuel III, from the Pont des Invalides to the edge of the
// chart. The kerbs are those of plans VII and IX of the official report. Those in the
// north-west are read off the air photograph A-144_0024, whose camera is solved on the
// fins of the gate to a third of a metre (tools/placeCamera.py). Trees hide the south
// side of the street and both sides of the lane, so these are inferred.
const victorAvenue: [number, number][] = [
  // Over the bridge, as far as the left bank.
  [-217.2, 79],
  [-230.4, -45.2],
  [-228.6, -50.6],
  [-227.5, -55.1],
  [-225.2, -58.0],
  [-224.7, -60.2],
  [-225.4, -64.9],
  [-226.0, -69.5],
  [-227.4, -81.8],
  [-228.1, -83.2],
  [-229.4, -84.6],
  [-232.1, -86.3],
  [-233.3, -88.6],
  [-234.5, -90.8],
  [-242.4, -118],
  [-243.4, -146],
  [-258.4, -360],
  // The far side of the avenue, the street between the two corner houses, the lane
  // before the houses of the Cours Albert I and the end of its double row of trees.
  [-271.4, -360],
  [-256.4, -148],
  [-256.5, -144.3],
  [-258, -142.2],
  [-260, -140.3],
  [-262.3, -138.9],
  [-264.5, -137.9],
  [-267.6, -137.7],
  [-271.1, -140.3],
  [-274.7, -142.5],
  [-310, -164.6],
  [-310, -155],
  [-284, -138.8],
  [-281, -136],
  [-279.6, -132.5],
  [-279.6, -126],
  [-280.6, -123],
  [-283, -121.3],
  [-287, -120.7],
  [-310, -118.2],
  [-310, -110.6],
  [-288, -112.9],
  [-280.5, -113.7],
  [-277.3, -112.6],
  [-275.6, -110.5],
  [-274.9, -108],
  [-275.6, -105.3],
  [-278, -102.7],
  [-283, -101.6],
  [-297.9, -100.6],
  [-310, -98.9],
  [-310, -87],
  [-296, -88.3],
  [-286, -89.6],
  [-280, -90.1],
  [-276, -89.2],
  [-273, -87.4],
  [-266.4, -81.7],
  [-259.9, -76.9],
  [-254.5, -73.1],
  [-251.8, -70.0],
  [-251.0, -67.5],
  [-250.0, -60.1],
  [-249.3, -52.5],
  [-245.4, -47.6],
  [-241.2, -45.2],
  [-227.9, 79],
]

// The pavement round the Sèvres garden and its halls, one smooth oval, traced
// from the air photograph of 24 May 1925. There the ends of the north edge lie
// 1.6 m south of our urns' line, so they are eased onto it. That puts the
// north-west within a metre of A47976.
const sevresIsland = eased([
  [-19, 252.4],
  [16.5, 252.4],
  [19.8, 253.8],
  [23.2, 255],
  [26.3, 256.6],
  [28.9, 259.4],
  [30.4, 262],
  [31.2, 265],
  [31.3, 267.6],
  [30.9, 270.2],
  [29.7, 272.8],
  [27.8, 275.2],
  [24.8, 277.3],
  [20.9, 279.1],
  [17, 280.8],
  [14, 281],
  [-17, 281],
  [-20.2, 280.5],
  [-22.3, 279.6],
  [-25.4, 278.8],
  [-29.3, 276.9],
  [-31.9, 274.1],
  [-33.2, 270.6],
  [-33.9, 267.1],
  [-33.7, 264.2],
  [-32.6, 260.9],
  [-30.2, 257.8],
  [-26.6, 255.6],
  [-23.2, 254.4],
])
// The carriageway round the Sèvres garden, traced from the air photograph of
// 24 May 1925. A46334S alone gives the same line in the south-west to 0.2 m.
// South of z 300 the photograph lies 1.1 m west of our avenue and basin, so the
// line is eased across.
const circus = eased([
  [-10.7, 226],
  [-10.7, 231],
  [-11.2, 234],
  [-12.2, 236.6],
  [-14, 239.5],
  [-16.3, 242],
  [-19, 243.9],
  [-22.5, 245.6],
  [-28, 247.6],
  [-33.4, 250],
  [-37.2, 253.4],
  [-40.7, 258.1],
  [-42.6, 262.7],
  [-43.4, 267.7],
  [-42.4, 272.7],
  [-40.3, 277.8],
  [-36.9, 282.8],
  [-33, 286.2],
  [-28.8, 288.2],
  [-25.3, 288.9],
  [-22.2, 290.3],
  [-20.4, 292.4],
  [-19.4, 295.1],
  [-18.2, 299.8],
  [-17.1, 303.5],
  [-15.5, 307],
  [-13, 309.6],
  [-11.4, 311.7],
  [-10.9, 314],
  [-10.9, 320],
  [9.2, 320],
  [9.2, 314],
  [10, 311.7],
  [12.5, 309.3],
  [14.5, 306.3],
  [16.2, 303],
  [17.1, 299.8],
  [17, 295.5],
  [17.7, 292.4],
  [19.5, 290.1],
  [22.2, 288.6],
  [26.8, 288.2],
  [30.7, 286.6],
  [34.9, 283.2],
  [38, 278.9],
  [40.1, 273.9],
  [41.3, 268.9],
  [41.1, 264.2],
  [39.8, 259.2],
  [36.9, 253.8],
  [33, 249.6],
  [28.4, 247.6],
  [23, 245.8],
  [19.5, 244.8],
  [16, 242.9],
  [13.2, 240.4],
  [11, 237.6],
  [9.6, 234.5],
  [8.9, 231],
  [8.9, 226],
])
// Cut the corners of a traced outline twice, into a smooth curve.
function eased(line: [number, number][]): [number, number][] {
  for (let turn = 0; turn < 2; turn++)
    line = line.flatMap(([x, z], i) => {
      const [u, w] = line[(i + 1) % line.length]
      return [
        [0.75 * x + 0.25 * u, 0.75 * z + 0.25 * w],
        [0.25 * x + 0.75 * u, 0.25 * z + 0.75 * w],
      ] as [number, number][]
    })
  return line
}

// Read from Plumet's general plan, plate 1, at 0.47 m per pixel. Expect about
// one metre of error away from the plots.
// Nothing but water lies under the Pont des Invalides here.
const onBridge = (x: number, z: number) => z >= 0 && z < 79 && x > -250 && x < -205
export function roadway(x: number, z: number) {
  if (onBridge(x, z)) return polygon(x, z, victorAvenue)
  if (z < 0) {
    const bridge = box(x, z, -kerbLine, kerbLine, -66, 60)
    const town = Math.max(
      Math.min(bridge, polygon(x, z, square), polygon(x, z, drive), polygon(x, z, forecourt)),
      -inland(x, z),
    )
    if (x > -200) return town
    const avenue = polygon(x, z, victorAvenue)
    return Math.min(town, x < -240 && z < -70 && z > -150 ? Math.max(avenue, -refuge(x, z)) : avenue)
  }
  // South of the quay the avenue is wider than the bridge. Its kerbs are read
  // from the aerial of 24 May 1925, and A47970 confirms the west one.
  const neck = box(x, z, -kerbLine, kerbLine, -60, 130)
  const mall = mallEdge(x, z)
  const avenue = Math.min(neck, mall)
  // East of the avenue the air photograph has the garden side of the quay about
  // two metres nearer the river, with the row of trees behind that kerb.
  const ease = (from: number, to: number) => {
    const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
    return t * t * (3 - 2 * t)
  }
  const across = (z + 0.1 * x - 89.5) / slope
  const quay = Math.max(-across, across + 2.2 * ease(12, 26) * (1 - ease(104, 122))) - 7.4
  // The carriageway opens round the Sèvres garden. The step of the Nymphéas
  // basin stands on the road itself, without a kerb round it (A45520S).
  // The aerial and A45582 agree on both kerbs of the avenue south of it.
  const south = box(x, z, -10.9, 9.2, 312, 478)
  // Its kerb runs before the urns and tapers to the ends of the two halls, as
  // the aerial shows it. The basin has no kerb round it.
  const garden = polygon(x, z, sevresIsland)
  const middle = Math.max(Math.min(avenue, polygon(x, z, circus), south), -garden)
  // It forks in front of the Cour des Métiers. The island keeps its point. Both
  // lanes pass below the curved walks, where they narrow, turn south beside the
  // theatre and the library and end at the gates. Read from the air photograph
  // of 24 May 1925 to about half a metre.
  const forked = (near: [number, number][], far: [number, number][], half: number) =>
    Math.min(lane(x, z, near, 4.6), lane(x, z, far, half))
  const east = forked(
    [
      [3.2, 475.2],
      [29, 498.3],
      [37, 506.6],
    ],
    [
      [34.6, 505.2],
      [48.6, 520.9],
      [54.5, 526.8],
      [57.6, 530.6],
      [58.4, 536],
      [58.4, 590],
    ],
    3.8,
  )
  const west = forked(
    [
      [-3, 475.2],
      [-29, 498.4],
      [-37.5, 506],
    ],
    [
      [-35, 505],
      [-46.4, 515.6],
      [-56.6, 525.8],
      [-60.6, 530],
      [-61.6, 536],
      [-61.6, 590],
    ],
    4,
  )
  const fork = Math.min(middle, sweep(middle, east, 4), sweep(middle, west, 4))
  // The pavement before the glass fountain is round, not pointed.
  const round = fountain.kerb - Math.hypot(x - fountain.x, z - fountain.z)
  return Math.min(
    z < 200 ? sweep(avenue, quay, 6) : 1e3,
    z > 90 ? sideStreets(x, z) : 1e3,
    Math.max(fork, round),
  )
}
// Stone setts on the two lanes of the Cour des Métiers. A45561S shows the east
// one, from kerb to kerb, with smooth pale ground between its kerb and the steps.
// The west lane, where the stones begin at the avenue, and their run on to the
// gates (one even tone from the air) are inferred. The
// crossing before the main gate is laid with them from kerb to kerb (A46338S, A47920).
// No photograph shows a band at the bridgeheads, and the aerial of 24 May 1925
// has one even surface from the bridge to the pavilions.
// The two side streets are paved in small blocks (A48046S, A47114). So is the
// avenue Victor-Emmanuel III, which the air photographs show as dark.
export function setts(x: number, z: number) {
  return Math.min(
    z > 470 && Math.abs(x) < 90 ? Math.max(roadway(x, z), 13 - Math.abs(x)) : 1e3,
    // One paved square from the main gate to the bridge. Its far end lies under dust.
    box(x, z, -62, 62, -162, -84),
    (z < 0 && x < -200) || onBridge(x, z) ? polygon(x, z, victorAvenue) : 1e3,
    z > 90 ? sideStreets(x, z) : 1e3,
  )
}

// The town end of the Quai d'Orsay is laid with setts, with the tram tracks in
// them (A45693S), from kerb to kerb. It runs past the edge of the chart. GLSL, signed metres.
export const quaySettsGLSL = `
float quaySetts(vec2 p){
  return max(abs(p.y+.1*p.x-90.75)/1.005-7.05,111.-p.x);
}`

// A tramway crosses the setts to the steps of Italy: two rails with the current
// slot between. Pixels of A45523S laid on the ground give the middle line, and
// the rails come out 1.5 m apart. East of x 3 it is inferred, up to the island.
// The dark squares are relaid setts in the vertical air view of 24 May 1925.
// GLSL. x rails, y grooves, z how much dust lies on the stones.
const tramway = [
  [12.6, -132.9],
  [2, -131.07],
  [-1.65, -130.5],
  [-10.1, -129.55],
  [-23.3, -128],
] as const
// Two more tracks bend round before the gate, as middle lines. A47920 laid on the ground
// shows three of their rails from x 8 to 19, A46338S the bend from x -8 to 3. The two
// agree to about a metre. The fourth rail, and how they run on to both sides, is inferred.
const gateTracks = [
  [
    [40, -150.6],
    [19, -150.55],
    [12, -150.75],
    [7.5, -151.3],
    [3, -152.35],
    [0, -152.85],
    [-4, -152.5],
    [-8, -151.2],
    [-14, -148.6],
    [-28, -141.6],
  ],
  [
    [40, -148.45],
    [19, -148.4],
    [10, -148.35],
    [4, -148.5],
    [0, -148.55],
    [-4, -148],
    [-8, -146.9],
    [-14, -144.6],
    [-28, -138],
  ],
] as const
const relaid = [
  [-11.8, -144, -3.4, -137.2],
  [-14, -136.6, -3.2, -120.4],
  [4.7, -130.4, 13, -123],
] as const
export const crossingGLSL = `${stretchGLSL('toStretch')}
vec3 crossing(vec2 p,float px,vec4 wear,vec4 fine){
  float d=99.;
  if(p.x<${tramway[0][0].toFixed(2)}&&abs(p.y+130.)<5.) d=${nearLine('toStretch', 'p', tramway)};
  float bend=9., slot=9.;
  if(abs(p.y+147.)<10.){
${gateTracks
  .map(
    (line) =>
      `    { float off=min(9.,${nearLine('toStretch', 'p', line)}); bend=min(bend,abs(off-.72)); slot=min(slot,abs(off-.677)); }`,
  )
  .join('\n')}
  }
  // Dirt packs along each rail, so from afar it is a dark line.
  // The rails of the bend are grooved: a worn head 6 cm wide, with the slot for the flange on
  // the inner side.
  float rail=min(max(bend-.01,0.),min(abs(d-.75),abs(d-.05))),groove=min(min(abs(d-.718),abs(d-.779)),min(d,max(slot-.006,0.)));
  // Dust lies in patches, drawn out along the rows (A45523S).
  float tone=smoothstep(.12,.82,.52*wear.b+.06*fine.g+.42*textureLod(wearMap,p*vec2(.17,.62)+.4,2.5).b);
  vec2 at=vec2(floor(p.x/.215+.5*floor(p.y/.145))*.215,floor(p.y/.145)*.145)+.5*(wear.gb-.5), inside;
${relaid
  .map(
    ([
      x,
      z,
      u,
      v,
    ]) => `  inside=min(at-vec2(${x.toFixed(1)},${z.toFixed(1)}),vec2(${u.toFixed(1)},${v.toFixed(1)})-at);
  tone*=1.-.55*smoothstep(-.1,.2+px,min(inside.x,inside.y));`,
  )
  .join('\n')}
  return vec3(clamp((.02-rail)/px+.5,0.,1.)*min(1.,.04/px),clamp((.009-groove)/px+.5,0.,1.)*min(1.,.018/px)+.4*clamp((.05-min(bend,abs(d-.75)))/px+.5,0.,1.)*min(1.,.1/px),tone);
}`

// Tram tracks of the place at the Pont des Invalides, as middle lines. First the line of
// the Cours Albert Ier, led over the bridge while the fair lasted: solid on plan IX. Then
// its old way straight on, dashed there and still in the road on 24 May 1925 (A-144_0024).
// Third the eastern track of the avenue, whose rails show in the same photograph from
// z -142 to -108. The fourth is inferred: the long refuge lies between two tracks, and two
// trams stood side by side on the bridge. Plan IX draws one more to the north-west. It would
// cross the round refuge of the photograph and is left out. So is a current slot between
// the rails, which can't be seen.
const squareTracks = [
  [
    [-296, -90.1],
    [-286, -91.3],
    [-279, -92.1],
    [-276, -92.1],
    [-271, -91.6],
    [-266, -89.9],
    [-261, -87.5],
    [-257.7, -85.1],
    [-254.3, -81.2],
    [-249.7, -76.1],
    [-244, -69.3],
    [-239.6, -60],
    [-238.7, -51],
    [-238.1, -45],
    [-224.75, 79],
  ],
  [
    [-281, -91.9],
    [-251, -95.2],
  ],
  [
    [-262.5, -352],
    [-248.7, -142],
    [-247.95, -133],
    [-247.15, -127],
    [-246.2, -119],
    [-245.1, -108],
    [-241.4, -88],
    [-237.2, -70],
    [-235.7, -53],
    [-235.05, -45],
    [-221.7, 79],
  ],
  [
    [-267.3, -352],
    [-253.3, -142],
    [-252.8, -134],
    [-251.7, -127],
    [-249.9, -119],
    [-248.2, -108],
    [-244.4, -88],
    [-240.4, -70],
    [-238.8, -53],
  ],
].map((line) =>
  // Cut the corners once, so that the rails bend gently.
  line.flatMap(([x, z], i) => {
    const [u, v] = line[i + 1] ?? []
    if (u === undefined) return [[x, z]]
    const at = (t: number) => [x + (u - x) * t, z + (v - z) * t]
    return i ? [at(0.25), at(0.75)] : [[x, z], at(0.75)]
  }),
)
// GLSL. x rail, y groove beside it.
export const squareRailsGLSL = `
vec2 squareRails(vec2 p,float px){
  float m;
  float d=99.;
${squareTracks
  .map(
    (line) => `  m=min(99.,${nearLine('toStretch', 'p', line)});
  if(abs(m-.75)<abs(d)) d=m-.75;`,
  )
  .join('\n')}
  return vec2(clamp((.032-abs(d))/px+.5,0.,1.)*min(1.,.064/px),clamp((.02-abs(d+.052))/px+.5,0.,1.)*min(1.,.04/px));
}`

// The street came up to a long straight kerb a pace before the statue at the
// Porte de la Concorde (A47212S, A47214S), where it bulges out today. GLSL,
// metres from that kerb, positive on the road.
// A lane runs in between the ring and the north pay desks (plan VI). `gateFloor`
// is the pavement on both sides of it, in metres from its edge, positive inside.
// The stones in concordeKerbs.json lie on the same lines.
const concordeKerb = 22.5
const gateLane = [-20.4, -16.5]
const gateFloors = [
  [
    [-12, gateLane[1]],
    [20.5, gateLane[1]],
    [concordeKerb, -14.5],
    [concordeKerb, 16.5],
    [12.4, 33.2],
    [11.6, 37.1],
    [-12, 37.1],
  ],
  [
    [-12, -37],
    [10, -37],
    [20.9, -24.9],
    [21.8, -22.5],
    [20.4, gateLane[0]],
    [-12, gateLane[0]],
  ],
]
const inside = (floor: number[][]) =>
  floor
    .map(([x, z], i) => {
      const [u, v] = floor[(i + 1) % floor.length]
      const long = Math.hypot(u - x, v - z)
      return `dot(q-vec2(${x.toFixed(2)},${z.toFixed(2)}),vec2(${((z - v) / long).toFixed(5)},${((u - x) / long).toFixed(5)}))`
    })
    .reduce((all, edge) => `min(${all},${edge})`)
export const concordeGLSL = `
vec2 beforeGate(vec2 p){ vec2 q=p-vec2(338.,-147.1); return vec2(.995*q.x-.0995*q.y,.995*q.y+.0995*q.x); }
float concorde(vec2 p){
  vec2 q=beforeGate(p);
  float square=min(min(q.x-${concordeKerb.toFixed(1)},40.-q.x),min(q.y+26.,25.7-q.y));
  return max(square,min(min(q.x+3.5,30.-q.x),min(q.y-(${gateLane[0].toFixed(1)}),${gateLane[1].toFixed(1)}-q.y)));
}
float gateFloor(vec2 p){
  vec2 q=beforeGate(p);
  return max(${gateFloors.map(inside).join(',')});
}`

// The city's survey has today's lawns where the gravel court of the Commissariat général lay in
// 1925 (plate VII, notice 00159175). GLSL, true on the court, in the frame of `outer.Commissariat`.
// So does the drive east of the house of Provence, gravel in A45671S from the house to the lens. The
// wedge behind the photographer, up to the street, is taken to be the same (inferred).
export const officeCourtGLSL = `
bool provenceDrive(vec2 p){
  p+=.25*sin(p.yx*3.7+1.)+.08*sin(p.yx*17.);
  return p.x>284.&&p.x<346.&&p.y<-172.&&p.y>-196.5+.345*(p.x-296.);
}
bool officeCourt(vec2 p){
  if(provenceDrive(p)) return true;
  vec2 q=p-vec2(-181.61,-164.45);
  vec2 plan=vec2(dot(q,vec2(.6984,-.7157)),dot(q,vec2(.7157,.6984)));
  // The edge wanders a little, as trodden turf does.
  plan+=.5*sin(plan.yx*1.3)+.25*sin(plan.yx*3.7+1.)+.08*sin(plan.yx*17.);
  // The second part is the ground of the Halte-relais, gravel in A45626S and plate II-51.
  return all(lessThan(abs(plan-vec2(-6.,11.)),vec2(20.,27.)))||all(lessThan(abs(plan-vec2(27.,13.)),vec2(15.,25.)));
}
`

// Smooth pale footways follow the kerb along the avenue by the Lambert gardens (A47096S) and
// round the north square (A45525, A46138S). Behind them, up to the fences and
// under the trees, the north side was trodden sand (A46151S, A46147S, A45534).
// The islands are paved as well. From the shop of the Louvre south, pale trodden sand lay
// behind the kerb, and frayed into the grass (A45506, A45578S, A45504S, A47957S): `verge`.
// GLSL, from 0 to 1. It fades over about two metres, broken by noise, because
// loose grit is always carried over such an edge.
export const footwayGLSL = `
float footway(vec2 p,float kerbside,float noise){
  float x=abs(p.x),stray=2.6*(noise-.5);
  float strip=1.-smoothstep(1.6,5.6,kerbside+.6*stray);
  float south=step(98.,p.y)*(1.-smoothstep(212.,218.,p.y+stray))*strip*(1.-smoothstep(13.5,16.5,x+.6*stray));
  float north=(1.-smoothstep(-69.,-66.,p.y))*strip*(1.-smoothstep(54.,64.,x+2.*stray));
  float round=0.;
${islands.map((i) => `  round=max(round,step(length(p-vec2(${i.x.toFixed(1)},${i.z.toFixed(1)})),${(i.r + 0.1).toFixed(2)}));`).join('\n')}
  return max(max(south,north),round);
}
float verge(vec2 p,float kerbside,float noise){
  return smoothstep(212.,218.,p.y+2.6*(noise-.5))*(1.-smoothstep(478.,486.,p.y))*(1.-smoothstep(3.,7.,kerbside+2.6*(noise-.5)));
}`

// Scored slabs in the Clichy court, between the lawn and the terrace steps
// (A45590, A45570, A45499S). West, east, north and south edges.
export const slabCourt = [29, 52, 143, 211.6] as const

// Flagstones between the glove pavilion and the lawn (A47096S). West, east,
// north and south edges.
export const flagCourt = [9.4, 29, 141, 160.4] as const

// Brown sand in the patio of the Porte Saint-Dominique-Constantine (A45673S).
// The spine between its two round ends, and the reach to either side.
export const sandCourt = { x: 112.1, from: 400.6, to: 425.9, reach: 3.75 } as const

// Clean pale gravel in the Polish court (A45678S). Centre, half length and half
// width, along the turned plot.
export const gravelCourt = { x: 204.92, z: -113.99, long: 4.93, wide: 4.89 } as const

// Trodden sand between the houses of the French village, beyond the west edge of the chart
// (A47985, A47107). Corners in the frame of plate IX, see src/places/albert/plan.ts.
export const villageCourt = {
  x: -389.9,
  z: -63.4,
  bearing: -5.54,
  from: [-62, -13],
  to: [90, 40],
} as const

// Courts of loose gravel, raked or fresh, whose chips show one by one: middle and half size, along
// the site's axes. The colonial court (A46203S, A48001S, A45449), the toy village (A47196S) and
// the court of the Club des architectes (A45586). Last comes the tone beside other gravel: in A48004S
// the colonial court looks .8 as bright in the sun as the wall of Indochina, in A46141S less than half. This gives .7. The French village takes it too (A45617, A45619S).
// At 1 the other two burn out in the sun and their stones look set in cement, so they are darker.
export const looseGravel = [
  [-634, -30, 30, 24, 0.48],
  [-180, 131, 42, 27, 0.68],
  [140, -201, 9, 7, 0.62],
] as const

// Height of the kerb and the verge behind it, measured out from the road edge.
export const kerbWidth = 0.29,
  verge = 1.6
export function vergeHeight(d: number) {
  const t = Math.min(1, Math.max(0, (d - kerbWidth) / (verge - kerbWidth)))
  return 0.112 * (1 - t * t * (3 - 2 * t))
}

// South of the river it ends at x 128, and the last column runs on (tools/groundZones.mjs).
export const chart = { x: -288, z: -352, width: 1232, height: 1856, cell: 0.5, range: 8 }
export const southEnd = 127.75

// Trace the zero contour with marching squares, then join the segments.
export function kerbPaths(step = 0.5) {
  const nodes = new Map<string, { p: [number, number]; to: string[] }>()
  const { x: x0, z: z0 } = chart
  const nx = (chart.width * chart.cell) / step,
    nz = (chart.height * chart.cell) / step
  let row = Array.from({ length: nx + 1 }, (_, i) => roadway(x0 + i * step, z0))
  function crossing(i: number, j: number, across: boolean, a: number, b: number) {
    const t = a / (a - b)
    const key = i + ',' + j + (across ? 'x' : 'z')
    if (!nodes.has(key))
      nodes.set(key, {
        p: [x0 + (i + (across ? t : 0)) * step, z0 + (j + (across ? 0 : t)) * step],
        to: [],
      })
    return key
  }
  for (let j = 0; j < nz; j++) {
    const next = Array.from({ length: nx + 1 }, (_, i) => roadway(x0 + i * step, z0 + (j + 1) * step))
    for (let i = 0; i < nx; i++) {
      const [a, b, c, d] = [row[i], row[i + 1], next[i + 1], next[i]]
      const hits: string[] = []
      if (a < 0 !== b < 0) hits.push(crossing(i, j, true, a, b))
      if (b < 0 !== c < 0) hits.push(crossing(i + 1, j, false, b, c))
      if (d < 0 !== c < 0) hits.push(crossing(i, j + 1, true, d, c))
      if (a < 0 !== d < 0) hits.push(crossing(i, j, false, a, d))
      for (let k = 0; k + 1 < hits.length; k += 2) {
        nodes.get(hits[k])!.to.push(hits[k + 1])
        nodes.get(hits[k + 1])!.to.push(hits[k])
      }
    }
    row = next
  }
  // The deck has its own kerbs up to the abutment. Those of the avenue
  // Victor-Emmanuel III run on to the balustrade of the Pont des Invalides.
  for (const [key, { p }] of nodes)
    if (
      Math.abs(p[1]) < (p[0] < -200 && p[1] < 0 ? 44 : 70) ||
      (p[1] > 0 && p[0] > southEnd) ||
      (p[0] < -200 && p[1] > 0 && p[1] < 80)
    )
      nodes.delete(key)
  // South of z 544 the kerbs of the two side streets are in streetKerbs.json.
  for (const [key, { p }] of nodes) if (p[1] > 544 && Math.abs(p[0]) > 90) nodes.delete(key)
  for (const n of nodes.values()) n.to = n.to.filter((k) => nodes.has(k))
  const used = new Set<string>()
  const paths: { points: [number, number][]; closed: boolean }[] = []
  function follow(start: string) {
    const points: [number, number][] = []
    let key: string | undefined = start
    while (key) {
      used.add(key)
      const node: { p: [number, number]; to: string[] } = nodes.get(key)!
      points.push(node.p)
      key = node.to.find((k) => !used.has(k))
    }
    return points
  }
  for (const pass of [1, 2])
    for (const [key, n] of nodes) {
      if (used.has(key) || n.to.length !== pass) continue
      const points = follow(key)
      if (points.length > 4) paths.push({ points, closed: pass === 2 })
    }
  return paths
}
