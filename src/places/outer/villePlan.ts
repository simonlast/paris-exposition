// Measures of the Pavillon de la Ville de Paris (R38 on plan VI) by Bouvard and his colleagues.
// The plan gives every wall and opening. Heights come from A47657S, A47658S, A45409S and
// A45410S, whose cameras were solved on it. x runs along the front to the east, z out of the
// front towards the river, and 0 is the middle of the portal. Lengths are metres.
// See docs/places/ville-de-paris.md.
export type Point = readonly [x: number, z: number]
export const origin = { x: 208.9, z: -214.55, bearing: 22.1 }

export const eave = 7.2
export const attic = 8.55
// The low wall over the cut corners at the ends, and the blocks on it (A45409S).
export const low = { wall: 7.97, block: 8.2 }
export const level = { sill: 0.5, plinth: 1.35, belt: 4.85, marble: 5.45 }
// Half the outline from the portal to the back. The other half mirrors it.
export const east: Point[] = [
  [5.6, -0.9],
  [8.0, 1.7],
  [34.6, 1.7],
  [34.6, -0.5],
  [35.3, -0.5],
  [38.7, -3.9],
  [38.7, -7.9],
  [35.3, -11.3],
  [34.6, -11.3],
  [34.6, -13.3],
]
export const outline: Point[] = [...east.map(([x, z]): Point => [-x, z]).reverse(), ...east]
// An opening has eight corners: half its width, its head and the cut of the head.
export const opening = { half: 1.0, head: 5.55, cut: 0.42 }
export const front = {
  windows: [14.9, 21.05, 27.65],
  reliefs: [10.1, 32.4],
  bays: [
    [8.35, 11.7],
    [30.6, 34.6],
  ],
} as const
export const portal = { half: 5.6, front: -0.35, cornice: 11.75, top: 12.55, attic: 13.95, back: -13.3 }
export const door = { half: 1.58, sill: 0.64, head: 6.25, cut: 0.47 }
export const urns: Point[] = [
  [-4.45, 0.45],
  [4.45, 0.45],
]
export const fountain = { x: 0, z: 16.75 }
// Clipped beds: middle, length and depth. They lie square to the building.
export const beds: readonly (readonly [number, number, number, number])[] = [
  [-26.4, 14.7, 7.0, 2.4],
  [-15.4, 14.5, 7.2, 2.4],
  [-7.1, 14.5, 2.2, 3.0],
  [7.6, 14.8, 2.2, 3.0],
  [15.4, 15.0, 6.4, 2.5],
  [25.3, 15.0, 6.6, 2.5],
  [35.4, 14.8, 6.0, 2.4],
]

// Two more beside the fountain, clipped round a mass of broad leaves, with a chestnut at the inner
// corner of each. The plan has paving there. They stand where A47657S shows them.
export const near: readonly (readonly [number, number, number, number])[] = [
  [-7.0, 19.5, 6.2, 3.2],
  [7.0, 19.1, 6.0, 3.6],
]

// The garden at the east end and the portico of Saint-Pons marble behind it (R36 and R36bis),
// from the plan and the cameras of A45409S, A45410S and A45606S.
export const portico = {
  left: 43.3,
  right: 62.9,
  front: -12.0,
  back: -14.75,
  // From A45606S, which looks along the front.
  floor: 0.95,
  ledge: 1.43,
  head: 3.13,
  top: 5.1,
  doors: [
    [43.92, 44.9],
    [61.3, 62.28],
  ],
  stands: [45.51, ...[0, 1, 2, 3, 4, 5].map((k) => 47.7 + 2.16 * k), 60.69],
  steps: { from: 43.72, tread: 0.345 },
  planters: [
    [42.4, 43.72],
    [45.3, 51.98],
    [54.0, 60.9],
    [62.48, 63.6],
  ],
  block: [51.98, 53.07],
} as const
export const brick = {
  z: -14.6,
  // Its top is 1.1 m over the eye of A45409S.
  high: 3.17,
  runs: [
    [32.4, 43.3],
    [62.9, 69.8],
  ] as readonly Point[],
}
export const parterre = {
  left: 43.3,
  right: 63.6,
  back: -8.8,
  front: -3.2,
  z: -6.0,
  cages: [0, 1, 2, 3, 4].map((k) => 46.1 + 3.65 * k),
}
// At the head of the hedge: its block, and the rim over the ground.
export const pot = { x: 40.5, z: 1.12, foot: 1.15, rim: 1.8 }
// Trunks on plan VI, then height, turn and breadth of the crown.
export const trees: readonly (readonly [number, number, number, number, number])[] = [
  [-22.3, 9.2, 14.2, 0.4, 0.8],
  [-17.8, 9.2, 13.4, 2.6, 0.75],
  [-12.5, 9.2, 14.8, 4.9, 0.78],
  [-7.1, 9.0, 14.6, 1.5, 0.62],
  [8.0, 9.4, 15.0, 3.4, 0.62],
  [12.9, 9.6, 13.6, 5.6, 0.76],
  [17.8, 9.6, 14.4, 0.9, 0.78],
  [33.3, 9.4, 13.8, 2.2, 0.8],
  [39.0, 9.1, 12.6, 4.1, 0.9],
  // Seen in A47657S alone: narrow crowns that begin 5 to 6 m up and leave the front free.
  [-3.3, 20.9, 21.5, 0.9, 0.4],
  [3.75, 18.9, 22, 0.1, 0.4],
]
// The two rows of the avenue behind the pavilion, every trunk a small circle on plan VI, in metres of
// the site. A45409S and A45410S show them as one dark wall, 14 to 17 m high by the solved camera,
// with leaves down to the brick wall. The far row is read less well and keeps an even step.
const kerbside: readonly Point[] = [
  [156.4, -253.7],
  [160.5, -252.1],
  [165.3, -250.3],
  [170.2, -248.5],
  [174.5, -246.6],
  [179.3, -244.7],
  [184.2, -242.8],
  [189.0, -241.0],
  [193.9, -239.1],
  [198.8, -237.2],
  [203.5, -235.1],
  [209.1, -232.6],
  [221.5, -227.6],
  [226.9, -225.6],
  [231.6, -223.6],
  [236.4, -221.7],
  [241.0, -219.8],
  [246.0, -217.7],
  [250.6, -215.8],
  [255.6, -213.8],
  [260.5, -211.8],
  [265.5, -209.9],
  [270.2, -208.0],
  [274.9, -206.1],
  [279.9, -204.1],
  [284.3, -202.3],
  [289.1, -200.4],
  [293.3, -198.8],
  [298.5, -196.7],
  [303.3, -194.7],
]
const across: readonly Point[] = [
  [170.5, -258.4],
  [175.1, -256.7],
  [179.7, -254.8],
  [184.3, -253.0],
  [188.9, -251.2],
  [193.5, -249.4],
  [198.1, -247.6],
  [202.6, -245.7],
  [207.2, -243.7],
  [211.5, -241.6],
  [215.9, -240.0],
  [220.9, -238.2],
  [225.4, -236.3],
  [229.9, -234.5],
  [234.4, -232.4],
  [239.1, -230.6],
  [243.5, -228.7],
  [248.3, -226.8],
  [252.8, -224.9],
  [257.4, -222.9],
  [261.9, -221.1],
  [266.5, -219.2],
  [271.1, -217.3],
  [275.7, -215.4],
  [280.3, -213.6],
  [285.0, -211.8],
  [289.6, -210.1],
  [294.2, -208.1],
  [298.7, -206.5],
  [303.1, -204.6],
  [307.6, -202.8],
  [312.0, -200.9],
  [316.6, -199.1],
  [321.6, -197.0],
  [326.2, -195.0],
]
export const avenue = [...kerbside, ...across].map(([x, z], i) => {
  const r = (i * 0.618) % 1
  // Behind the garden of the birds they close up into a wall of upright tufts, dark between them.
  // Its skyline in A45409S begins at the roof, two trees in, and climbs to the right.
  const closed = x > 230 && x < 264
  // Right behind the marble portico their leaves begin over its roof, as in A45606S.
  const over = i < kerbside.length && x > 255 && x < 275
  const skyline = z > -224 ? { 231.6: 17.4, 236.4: 16.8, 241: 16.8, 246: 15, 250.6: 13 }[x] : undefined
  return {
    x,
    z,
    height: skyline ?? 14.4 + 2.8 * r,
    // This one is turned until no leaf of its lowest bough comes through the ceiling of the portico.
    angle: x === 260.5 ? 3.42 : (i * 2.4) % 6.283,
    width: 0.72 + 0.16 * ((i * 0.37) % 1) + (x === 231.6 ? -0.25 : closed ? 0.05 : 0),
    ...(closed && !over ? { tufted: true } : { within: !closed }),
    ...(over && { high: true }),
  }
})
// Three old trees on the landings of the flight into the garden of the birds, solid round trunks
// 60 cm thick on plan VI. The first hangs into A45409S and A45410S from the left, bough by bough
// as in tools/plants/hangingElm.mjs. A-144_0025 has the three as one closed canopy. The kind of the
// other two is inferred from the first.
export const elms = [
  {
    x: 247.8,
    z: -194.3,
    height: 15.96,
    angle: 0,
    width: 1,
    traced: 4 as const,
    exact: true,
    seen: true,
  },
  { x: 246, z: -189.8, height: 16.2, angle: 1.3, width: 0.86, elm: true },
  { x: 244.7, z: -186.5, height: 15.2, angle: 4.1, width: 0.9, elm: true },
]
// Edging, grass and hedge between the garden and the gravel square by the river, across the feet
// of A45409S.
export const strip = { left: 40.25, right: 66, border: -0.88, lawn: -0.63, hedge: 0.5, end: 1.22 }
// It ends against the cheeks of the middle door.
export const kerb = {
  x: 40.05,
  runs: [
    [-11.7, -7.25],
    [-4.55, -0.3],
  ] as readonly Point[],
}

// The kiosks of the wine office, R34 bis on plan VI, in the same frame. `z` counts from the middle of
// their row. Heights from plate LXXX of the report's volume XI.
const octagon = { x: 70.95, z: 6.1, r: 1.5 }
export const vin = {
  middle: -5.87,
  floor: 0.42,
  rail: 3.43,
  eave: 3.98,
  top: { side: 5.56, hall: 6.1 },
  hall: { left: 68.05, right: 71.75, half: 2.5 },
  gallery: { left: 70.4, right: 71.65 },
  octagon,
  // Corners of an eight-sided pavilion, its flat sides to the garden, the gallery and the paving.
  eight: (k: number, e: number) =>
    Array.from({ length: 8 }, (_, i): Point => {
      const a = ((i + 0.5) / 8) * 2 * Math.PI
      const r = (k * octagon.r) / Math.cos(Math.PI / 8)
      return [octagon.x + r * Math.cos(a), e * octagon.z + r * Math.sin(a)]
    }),
  // Sides by number, from the one that runs from the first corner to the second.
  inward: 1,
  steps: 3,
  outward: 5,
  names: { 3: 'VOUVRAY', 2: 'SAUMUR' } as Record<number, string>,
  chairs: [
    [68.7, -1.5, 150],
    [68.75, -0.7, 205],
    [68.6, 1.15, 165],
    [68.8, 1.9, 215],
    [69.6, 0.4, 20],
  ] as readonly (readonly [number, number, number])[],
}
// The garden rises to the pavilion: with the camera of A45409S its brick kerb stands .25 m over the beds,
// and the gravel behind the kerb lies level with the doors. The beds stay level here, so that the
// path climbs between their end and the kerb, in 3.5 m where the slope was longer.
export const slope = {
  // Between the cheeks of the middle door the path runs up to the steps.
  gap: [-7.2, -4.6],
  kerb: 0.25,
  court: 0.42,
  foot: 43.55,
  west: 33.2,
  south: 1.3,
  north: -14.5,
}
const ease = (t: number) => {
  const c = Math.min(1, Math.max(0, t))
  return c * c * (3 - 2 * c)
}
export function villeRise(u: number, v: number) {
  const { kerb: low, court, foot, west, south, north } = slope
  if (u > foot || u < west || v < north - 0.1 || v > south + 2.6) return 0
  const climb = u > kerb.x ? low * ease((foot - u) / (foot - kerb.x)) : low
  // Behind the bricks it is a step, on the lawn beside them it runs through.
  const step = v < -0.3 ? 0.05 : 1.3
  const way = v > slope.gap[0] && v < slope.gap[1]
  if (way) return climb * ease((u - west) / 2)
  const flat = climb + (court - low) * ease((kerb.x - u) / step)
  return flat * ease((u - west) / 2) * (1 - ease((v - south) / 2.6))
}
export function villeHeight(x: number, z: number) {
  const a = (origin.bearing * Math.PI) / 180
  const [dx, dz] = [x - origin.x, z - origin.z]
  return villeRise(dx * Math.cos(a) + dz * Math.sin(a), dz * Math.cos(a) - dx * Math.sin(a))
}
export function villeHit(x: number, z: number, pad: number) {
  const [u, v] = [Math.abs(x), z]
  if (u < 8 + pad && v < portal.front + pad && v > portal.back - pad) return true
  if (u < 34.6 + pad && v < 1.7 + pad && v > -13.3 - pad && (u > 8 - pad || v < -0.4 + (u - 5.6) * 1.08))
    return true
  if (
    v < 0.5 + pad &&
    v > -12.3 - pad &&
    u > 34 &&
    u - 38.7 < pad &&
    u + Math.abs(v + 5.9) * 1.0 < 40.7 + 1.4 * pad
  )
    return true
  if (urns.some(([a, b]) => Math.abs(x - a) < 1.1 + pad && Math.abs(z - b) < 0.75 + pad)) return true
  if (
    x > portico.planters[0][0] - pad &&
    x < portico.planters[3][1] + pad &&
    z < portico.front + 1.32 + pad &&
    z > portico.back - 0.3 - pad
  )
    return true
  if (
    x > vin.hall.left - pad &&
    x < vin.hall.right + 0.4 + pad &&
    Math.abs(z - vin.middle) < octagon.z + octagon.r + pad
  )
    return x > 69.3 - pad || Math.abs(z - vin.middle) < vin.hall.half + pad
  if (brick.runs.some(([a, b]) => x > a - pad && x < b + pad && Math.abs(z - brick.z) < 0.9 + pad))
    return true
  if (
    x > parterre.left - pad &&
    x < parterre.right + pad &&
    z > parterre.back - pad &&
    z < parterre.front + pad
  )
    return true
  if (x > strip.left - pad && x < strip.right + pad && z > strip.hedge - pad && z < strip.end + pad)
    return true
  if (Math.hypot(x - pot.x, z - pot.z) < 0.6 + pad) return true
  if (Math.hypot(x - fountain.x, z - fountain.z) < 2.05 + pad) return true
  return [...beds, ...near].some(
    ([a, b, w, d]) => Math.abs(x - a) < w / 2 + pad && Math.abs(z - b) < d / 2 + pad,
  )
}

// Raked gravel before the building and in the garden, 0 to 1, as GLSL for a place in world metres.
// The survey has today's lawns there. It is added to the walks of the club.
const turn = (origin.bearing * Math.PI) / 180
const [c, t] = [Math.cos(turn).toFixed(5), Math.sin(turn).toFixed(5)]
export const villeCourt = (place: string) => `
    vec2 ville=mat2(${c},-${t},${t},${c})*(${place}-vec2(${origin.x},${origin.z}));
    vec2 trod=ville+.3*sin(ville.yx*1.7)+.12*sin(ville.yx*5.3+1.);
    float villeWalk=smoothstep(-44.,-43.,trod.x)*(1.-smoothstep(41.,41.6,trod.x))*smoothstep(-1.5,-1.,ville.y)*(1.-smoothstep(38.,40.,trod.y));
    villeWalk=max(villeWalk,step(41.2,ville.x)*(1.-smoothstep(68.,69.,trod.x))*step(-11.,ville.y)*(1.-smoothstep(9.,9.6,trod.y)));`
