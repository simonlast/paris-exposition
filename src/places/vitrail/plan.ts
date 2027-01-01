// The Pavillon du Vitrail, plot 53. Its folded walls come from Plan V of the
// official report, at 1:400, and its heights from two air photographs of 24 May
// 1925. Local metres, x east along the quay and z towards the street, with the
// floor at street level. See docs/places/vitrail.md.
type Point = [number, number]
export const site = { x: 109.28, z: 45.83, bearing: -5.711 }

// Heights above the floor.
export const levels = {
  // Foot and head of the large lights, then the row of small panes above them.
  sill: 0.6,
  head: 5.4,
  clerestory: 5.82,
  crown: 7.5,
  roof: 8.1,
  ceiling: 5.62,
  // The street wall stands 77.5 m from the river axis, 20.6 m from the middle.
  bridge: 20.75,
}
// The two arms by which visitors enter, and the folds of the hall between them.
export const arm = { inner: 11.5, outer: 15.57, end: 14.6, door: 13.15, width: 2 }
const fold = 5.5,
  joint = 0.45,
  near = 10.5
export type Panel = { a: Point; b: Point; light: boolean }
// Half of the outline, from the middle of the street side round to the middle
// of the river side, seen from above. Walls marked `light` hold a large window.
const half: [Point, boolean][] = [
  [[joint, 2.18], true],
  [[fold, 5], true],
  [[near, 2.18], false],
  [[arm.inner, 2.18], true],
  [[arm.inner, 6.1], false],
  [[arm.inner, 6.8], true],
  [[arm.inner, 10.5], false],
  [[arm.inner, arm.door], false],
  [[arm.outer, arm.door], false],
  [[arm.outer, 10.5], true],
  [[arm.outer, 6.8], false],
  [[arm.outer, 6.1], true],
  [[arm.outer, 2.18], false],
  [[16.65, 2.18], true],
  [[18.76, 0], true],
  [[16.65, -2.18], false],
  [[arm.outer, -2.18], false],
  [[arm.outer, -3.07], false],
  [[arm.inner, -3.07], false],
  [[arm.inner, -2.18], false],
  [[near, -2.18], true],
  [[fold, -5], true],
  [[joint, -2.18], false],
]
const flip = ([x, z]: Point): Point => [-x, z]
// Anticlockwise as seen from above.
export const ring: Point[] = [
  ...half.map(([p]) => p),
  ...half
    .slice()
    .reverse()
    .map(([p]) => flip(p)),
]
export const panels: Panel[] = ring.map((a, i) => {
  const n = half.length
  const light = i < n ? half[i][1] : i === 2 * n - 1 ? false : half[2 * n - 2 - i][1]
  return { a, b: ring[(i + 1) % ring.length], light }
})
// The doorway stands between stepped jambs in the end wall of each arm.
export const isDoor = (p: Panel) => p.a[1] === arm.door && p.b[1] === arm.door
export const middle = (arm.inner + arm.outer) / 2

// The windows, each hung in the middle of its wall. Which wall held which is not
// recorded, so La Pêche has one that the evening sun reaches. The size follows
// from the squares of the dark lining in A47240S, taken as 25 cm.
export type Work = {
  name: string
  wall: number
  w: number
  h: number
  foot: number
  bars: { x: number[]; y: number[] }
  // The picture of its glass, where that is not its own.
  glass?: string
  // Whether lit cloth with cards on it fills the wall below.
  cloth?: true
  notes?: Record<string, [number, number, number, number]>
}
const wall = (x: number, z: number) => ring.findIndex((p) => Math.hypot(p[0] - x, p[1] - z) < 0.01)
export const works: Work[] = [
  {
    name: 'peche',
    wall: wall(-fold, -5),
    w: 1.9,
    h: 3.39,
    foot: 1,
    // The iron bars that carry the glass, as shares of width and height from the foot.
    bars: { x: [0.292, 0.712], y: [0.062, 0.208, 0.365, 0.523, 0.681, 0.9] },
    // The painted label beside it: left, right, foot and head in
    // metres from its lower left corner.
    notes: { label: [2.0, 2.535, 0.07, 0.235] },
    cloth: true,
  },
  {
    name: 'assomption',
    wall: wall(-near, 2.18),
    w: 2.86,
    h: 3.27,
    foot: 1.05,
    // Its bars stop at each of the three lights, as they do in the plate.
    bars: { x: [], y: [] },
    cloth: true,
  },
  {
    name: 'mer',
    wall: wall(joint, 2.18),
    w: 2.4,
    h: 3.19,
    foot: 1.1,
    bars: { x: [0.195, 0.397, 0.603, 0.804], y: [0.248, 0.501, 0.754] },
  },
  {
    name: 'titania',
    wall: wall(fold, -5),
    w: 3.77,
    h: 2.31,
    foot: 1.5,
    bars: { x: [0.189, 0.382, 0.623, 0.812], y: [0.363, 0.727] },
    notes: { name: [1.3, 2.68, 2.36, 2.59] },
  },
  // Other makers' windows hung here too, by people whose rights still run or
  // whose dates are not known. Plain leaded glass keeps their places.
  ...(
    [
      [near, -2.18],
      [-joint, -2.18],
      [-fold, 5],
      [fold, 5],
      [18.76, 0],
      [-18.76, 0],
      [-arm.outer, 2.18],
      [arm.outer, 6.1],
    ] as Point[]
  ).map(([x, z], i) => ({
    name: 'quiet' + i,
    glass: 'plain',
    wall: wall(x, z),
    w: 1.6,
    h: 3.2,
    foot: 1.05,
    bars: { x: [0.5], y: [0.25, 0.5, 0.75] },
  })),
]

const turn = (site.bearing * Math.PI) / 180,
  c = Math.cos(turn),
  s = Math.sin(turn)
export function toLocal(x: number, z: number): Point {
  const u = x - site.x,
    v = z - site.z
  return [u * c + v * s, v * c - u * s]
}
export function toSite(x: number, z: number): Point {
  return [site.x + x * c - z * s, site.z + x * s + z * c]
}
// How far a point inside stands from the nearest wall.
function room(p: Point) {
  let d = Infinity
  for (const { a, b } of panels) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)))
    d = Math.min(d, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz))
  }
  return d
}
function within([x, z]: Point) {
  let odd = false
  for (const { a, b } of panels)
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) odd = !odd
  return odd
}
// True where a visitor can stand, on the footbridges and inside. Undefined away
// from the pavilion, where the ordinary ground decides.
export function inVitrail(x: number, z: number, pad = 0.42): boolean | undefined {
  if (Math.abs(x - site.x) > 24 || Math.abs(z - site.z) > 25) return
  const p = toLocal(x, z),
    [u, v] = p
  const across = Math.abs(Math.abs(u) - middle)
  if (v > arm.door - 0.7 && v < levels.bridge + 0.9)
    return across < (v < arm.end + 0.4 ? arm.width / 2 : (arm.outer - arm.inner) / 2) - pad + 0.12
      ? true
      : v < levels.bridge - 0.5
        ? false
        : undefined
  if (within(p)) return room(p) > pad
  if (Math.abs(u) < 19 && v > -5.3 && v < levels.bridge - 0.5) return false
  return
}
const number = (v: number) => `(${v.toFixed(5)})`
/** The same for a shader, asked of the eye and without `pad`. */
export const eyeInVitrail = `bool eyeInVitrail(){
  if(cameraPosition.y<=0.||cameraPosition.y>=${number(levels.roof)})return false;
  float dx=cameraPosition.x-${number(site.x)};
  float dz=cameraPosition.z-${number(site.z)};
  float u=dx*${number(c)}+dz*${number(s)};
  float v=dz*${number(c)}-dx*${number(s)};
  float across=abs(abs(u)-${number(middle)});
  if(v>${number(arm.door - 0.7)}&&v<${number(levels.bridge + 0.9)})
    return across<.12+(v<${number(arm.end + 0.4)}?${number(arm.width / 2)}:${number((arm.outer - arm.inner) / 2)});
  bool odd=false;
  ${panels
    .filter(({ a, b }) => a[1] !== b[1])
    .map(({ a, b }) => {
      const slope = (b[0] - a[0]) / (b[1] - a[1])
      const edge = `(v-${number(a[1])})*${number(slope)}+${number(a[0])}`
      return `if((${number(a[1])}>v)!=(${number(b[1])}>v)&&u<${edge})odd=!odd;`
    })
    .join('\n  ')}
  return odd;
}
`
