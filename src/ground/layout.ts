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
// The avenue north of the Porte d'Honneur fills the gap between the gate
// wings. Kerb points come from postcard 696, good to about two metres.
const forecourt: [number, number][] = [
  [-5.2, -150],
  [8, -150],
  [8, -165],
  [15.2, -173],
  [15.4, -178],
  [12.2, -200],
  [12, -240],
  [-5, -240],
  [-4.8, -209],
  [-4, -195],
  [-5, -178],
  [-5.2, -166],
]
// Broad pavement before the first western gateway. Its long kerb crosses the
// mouth of the drive (CNAM-II-10, six points within half a metre of a line).
const apron: [number, number][] = [
  [-15.6, -155],
  [-14.2, -155.4],
  [-11.9, -156.7],
  [-9.1, -158.5],
  [-4, -162],
  [-1.2, -163.9],
  [0, -165.3],
  [-0.4, -167.6],
  [-2, -171],
  [-5.4, -176.5],
  [-19.8, -176.5],
  [-19.8, -158.86],
  [-18.6, -158.2],
  [-17.6, -156.2],
]
// Paved island with a tall lamp, on the west side of the north square.
const island = { x: -9.4, z: -139.2, r: 2.5 }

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

// Avenue Victor-Emmanuel III, from the Pont des Invalides to the edge of the
// chart. The kerbs are those of plans VII and IX of the official report. In the
// north-west the ring runs off the chart, where the ground of the city goes on.
const victorAvenue: [number, number][] = [
  [-231.9, -26],
  [-233.7, -43],
  [-234.4, -58],
  [-233.2, -62.6],
  [-230.9, -65.6],
  [-230.4, -67.9],
  [-231, -72.7],
  [-231.6, -77.5],
  [-233, -90.2],
  [-233.7, -91.7],
  [-235, -93.1],
  [-237.7, -94.9],
  [-238.9, -97.3],
  [-240.2, -99.6],
  [-240.4, -240],
  [-310, -240],
  [-310, -94],
  [-280, -96.9],
  [-276.6, -96.4],
  [-272.8, -94.6],
  [-267, -90.2],
  [-260.5, -85.4],
  [-255.1, -81.6],
  [-252.4, -78.5],
  [-251.6, -76],
  [-250.6, -68.6],
  [-249.9, -61],
  [-248.2, -54.5],
  [-246.4, -48],
  [-245.9, -43],
  [-243.6, -26],
]

const sevresIsland: [number, number][] = [
  [-19.5, 252.4],
  [17.9, 252.4],
  [26.6, 256.4],
  [30.4, 261.5],
  [31.2, 267.2],
  [30.4, 272.5],
  [27, 276.5],
  [17.2, 281],
  [-18.8, 281],
  [-24.5, 278.8],
  [-29.5, 275],
  [-32.4, 267.2],
  [-30.4, 259.4],
  [-27.8, 256.6],
]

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
  [-10.8, 311.7],
  [-10, 314],
  [-10, 320],
  [10.3, 320],
  [10.3, 314],
  [10.7, 311.7],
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
export function roadway(x: number, z: number) {
  if (z < 0) {
    const neck = box(x, z, -kerbLine, kerbLine, -150, 60)
    // Open square between Britain and Belgium, then the Cours-la-Reine drive.
    const square = box(x, z, -21.5, 18, -152, -88, 5)
    // Level ground up to the British steps, between the two verges (A45534).
    const recess = box(x, z, -28.6, -18, -101.6, -90, 0.6)
    const round = Math.hypot(x - island.x, z - island.z) - island.r
    const drive = Math.abs(z + 0.1 * x + 156) / slope - 4.8
    const open = Math.max(Math.min(sweep(neck, square, 5), recess), -round)
    const town = Math.max(
      sweep(sweep(open, drive, 4), polygon(x, z, forecourt), 3),
      -polygon(x, z, apron),
    )
    return x < -200 ? Math.min(town, polygon(x, z, victorAvenue)) : town
  }
  // South of the quay the avenue is wider than the bridge. Its kerbs are read
  // from the aerial of 24 May 1925, and A47970 confirms the west one.
  const neck = box(x, z, -kerbLine, kerbLine, -60, 130)
  const mall = mallEdge(x, z)
  const avenue = Math.min(neck, mall)
  const quay = Math.abs(z + 0.1 * x - 89.5) / slope - 7.4
  // The carriageway opens round the Sèvres garden. The step of the Nymphéas
  // basin stands on the road itself, without a kerb round it (A45520S).
  const south = box(x, z, -10, 10.3, 312, 478)
  // Its kerb runs before the urns and tapers to the ends of the two halls, as
  // the aerial shows it. The basin has no kerb round it.
  const garden = polygon(x, z, sevresIsland)
  const middle = Math.max(Math.min(avenue, polygon(x, z, circus), south), -garden)
  // It forks in front of the Cour des Métiers. The island keeps its point.
  const east = lane(
    x,
    z,
    [
      [3.2, 475.2],
      [37.5, 504],
      [57, 519],
      [60, 560],
    ],
    4.7,
  )
  const west = lane(
    x,
    z,
    [
      [-3, 475.2],
      [-37.5, 506],
      [-57, 520],
      [-60, 560],
    ],
    4.7,
  )
  return Math.min(
    z < 200 ? sweep(avenue, quay, 6) : 1e3,
    z > 90 ? sideStreets(x, z) : 1e3,
    middle,
    sweep(middle, east, 4),
    sweep(middle, west, 4),
  )
}
// Stone setts on the apron of the Cour des Métiers (A45561S). The crossing
// before the main gate is laid with them from kerb to kerb (A46338S, A47920).
// No photograph shows a band at the bridgeheads, and the aerial of 24 May 1925
// has one even surface from the bridge to the pavilions.
// The two side streets are paved in small blocks (A48046S, A47114). So is the
// avenue Victor-Emmanuel III, which the air photographs show as dark.
export function setts(x: number, z: number) {
  return Math.min(
    box(x, z, -15, 15, 501, 511),
    Math.max(box(x, z, -26, 36, -166, -116), -polygon(x, z, apron)),
    z < 0 && x < -200 ? polygon(x, z, victorAvenue) : 1e3,
    z > 90 ? sideStreets(x, z) : 1e3,
  )
}

// The town end of the Quai d'Orsay is laid with setts, with the tram tracks in
// them (A45693S). It runs past the edge of the chart. GLSL, signed metres.
export const quaySettsGLSL = `
float quaySetts(vec2 p){
  return max(abs(p.y+.1*p.x-89.5)/1.005-7.4,104.-p.x);
}`

// A tramway crosses the setts to the steps of Italy: two rails with the current
// slot between. Pixels of A45523S laid on the ground give the middle line, and
// the rails come out 1.5 m apart. East of x 3 it is inferred, up to the island.
// The dark squares are relaid setts in the vertical air view of 24 May 1925.
// GLSL. x rails, y grooves, z tone of the stones.
const tramway = [
  [11.9, -136.8],
  [1.3, -134.97],
  [-2.35, -134.4],
  [-10.8, -133.45],
  [-24, -131.9],
] as const
const relaid = [
  [-11, -152.5, -3.2, -141],
  [-16, -136.4, -0.6, -128.6],
  [3.4, -138.4, 13, -131.4],
] as const
export const crossingGLSL = `
vec3 crossing(vec2 p,float px,vec4 wear,vec4 fine){
  vec2 line[${tramway.length}]=vec2[](${tramway.map(([x, z]) => `vec2(${x.toFixed(2)},${z.toFixed(2)})`).join()});
  float d=99.;
  if(p.x<line[0].x&&abs(p.y+134.)<5.)
    for(int i=1;i<${tramway.length};i++){
      vec2 along=line[i]-line[i-1],q=p-line[i-1];
      d=min(d,length(q-along*clamp(dot(q,along)/dot(along,along),0.,1.)));
    }
  float rail=min(abs(d-.75),abs(d-.05)),groove=min(abs(d-.695),d);
  // Whole stones are pale or dark, more of them pale where the wear is.
  float row=floor(p.y/.14);
  vec2 stone=vec2(floor(p.x/.23+.5*mod(row,2.)+.3*fract(sin(row*12.99)*437.58)),row);
  float share=clamp(.36+1.1*(.6*wear.b+.4*fine.g-.5),.1,.66);
  float own=fract(sin(dot(stone,vec2(39.35,11.13)))*753.55);
  float chosen=smoothstep(-.06,.06,share-fract(sin(dot(stone,vec2(12.99,78.23)))*437.58));
  float worn=mix(chosen,share,smoothstep(.05,.16,px));
  float tone=mix(.36,.64,worn)*mix(.88+.24*own,1.,smoothstep(.05,.16,px));
  vec4 square[${relaid.length}]=vec4[](${relaid.map((r) => `vec4(${r.map((v) => v.toFixed(1)).join()})`).join()});
  for(int i=0;i<${relaid.length};i++){
    vec2 inside=min(p-square[i].xy,square[i].zw-p)+.12*(fine.b-.5);
    tone*=1.-.2*smoothstep(0.,.05+px,min(inside.x,inside.y));
  }
  return vec3(clamp((.036-rail)/px+.5,0.,1.)*min(1.,.072/px),clamp((.019-groove)/px+.5,0.,1.)*min(1.,.038/px),tone);
}`

// The street came up to a long straight kerb a pace before the statue at the
// Porte de la Concorde (A47212S, A47214S), where it bulges out today. GLSL,
// metres from that kerb, positive on the road.
// `straighten` in tools/parisCity.py lays the stones on the same line.
const concordeKerb = 19.3
export const concordeGLSL = `
float concorde(vec2 p){
  vec2 q=p-vec2(338.3,-155.3);
  float along=.995*q.y+.0995*q.x;
  return min(min(.995*q.x-.0995*q.y-${concordeKerb.toFixed(1)},40.-q.x),min(along+17.5,25.7-along));
}`

// Smooth pale footways follow the kerb along the avenue (A47096S, A47957S).
// North of the river the whole square was trodden as smooth as the road, up
// to the steps, the fences and the ironwork of the gate (A46151S, A45525,
// A45534, A46138S). The island is paved as well.
// GLSL, from 0 to 1. It fades over about two metres, broken by noise, because
// loose grit is always carried over such an edge.
export const footwayGLSL = `
float footway(vec2 p,float kerbside,float noise){
  float x=abs(p.x),stray=2.6*(noise-.5);
  float south=step(98.,p.y)*step(p.y,470.)*(1.-smoothstep(1.6,5.6,kerbside+.6*stray))*(1.-smoothstep(13.5,16.5,x+.6*stray));
  float north=(1.-smoothstep(-69.,-66.,p.y))*(1.-smoothstep(14.,19.,kerbside+stray))*(1.-smoothstep(54.,64.,x+2.*stray));
  float round=step(length(p-vec2(${island.x.toFixed(1)},${island.z.toFixed(1)})),${(island.r + 0.1).toFixed(1)});
  return max(max(south,north),round);
}`

// Scored slabs in the Clichy court, between the lawn and the terrace steps
// (A45590, A45570, A45499S). West, east, north and south edges.
export const slabCourt = [29, 52, 143, 206] as const

// Flagstones between the glove pavilion and the lawn (A47096S). West, east,
// north and south edges.
export const flagCourt = [9.4, 29, 141, 160.4] as const

// Brown sand in the patio of the Porte Saint-Dominique-Constantine (A45673S).
// The spine between its two round ends, and the reach to either side.
export const sandCourt = { x: 112.1, from: 400.6, to: 425.9, reach: 3.75 } as const

// Clean pale gravel in the Polish court (A45678S). Centre, half length and half
// width, along the turned plot.
export const gravelCourt = { x: 217.9, z: -122.79, long: 5.36, wide: 4.89 } as const

// Height of the kerb and the verge behind it, measured out from the road edge.
export const kerbWidth = 0.29,
  verge = 1.6
export function vergeHeight(d: number) {
  const t = Math.min(1, Math.max(0, (d - kerbWidth) / (verge - kerbWidth)))
  return 0.112 * (1 - t * t * (3 - 2 * t))
}

export const chart = { x: -288, z: -224, width: 832, height: 1536, cell: 0.5, range: 8 }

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
    if (Math.abs(p[1]) < (p[0] < -200 && p[1] < 0 ? 44 : 70)) nodes.delete(key)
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
