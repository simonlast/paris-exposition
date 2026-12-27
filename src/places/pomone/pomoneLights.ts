// The glass over the door, from A47152S and A47153S (CC0). Both plates were laid
// flat and added together by tools/pomone_glass.py, which outlines what shows:
// leads, panes, round discs and every small raised cut. A unit is one centimetre
// from the upper left corner. How far each cut stands out is an estimate.
import * as T from 'three'
import glass from './pomoneGlass.json' with { type: 'json' }

type Line = (
  x: number,
  y: number,
  z: number,
  X: number,
  Y: number,
  Z: number,
  w: number,
  d: number,
  c: number,
) => void
type Path = (points: number[], width: number, z: number, depth: number, color: number) => void

// A bent bar runs smoothly through the points read off the plate.
function bend(line: number[]) {
  if (line.length < 8) return line
  const points: T.Vector3[] = []
  for (let i = 0; i < line.length; i += 2) points.push(new T.Vector3(line[i], line[i + 1], 0))
  const curve = new T.CatmullRomCurve3(points, false, 'centripetal')
  const steps = Math.ceil(curve.getLength() / 9)
  return curve.getSpacedPoints(steps).flatMap(({ x, y }) => [x, y])
}

// Layout and survey clients share one set of chart paths. The inscription
// frames remain rectangular stock. The leading follows continuous bends.
export function transom(beam: Line, strip?: Path) {
  const edge = 0xede8df,
    bow = 0xd9d4cb,
    pewter = 0xc7c0b6
  // Heights and centres of the three layers of metal. Leaded panes sit
  // under the frame which in turn supports the applied shop name.
  function path(points: number[], width = 1.9, d = 4, c = pewter) {
    const depth = d === 7 ? 0.076 : d === 10 ? 0.023 : d === 4.25 ? 0.041 : 0.031
    const z = 7 + d * 0.01,
      w = width * 0.01
    if (strip && d !== 10) return strip(points, w, z, depth, c)
    for (let i = 2; i < points.length; i += 2)
      beam(
        points[i - 2] * 0.01 - 2.67,
        8.55 - points[i - 1] * 0.01,
        z,
        points[i] * 0.01 - 2.67,
        8.55 - points[i + 1] * 0.01,
        z,
        w,
        depth,
        c,
      )
  }
  for (const line of glass.heavy) path(bend(line), 6.6, 7, bow)
  for (const line of glass.thin) path(line, 1.9, 4.25)
  // Two wedges are cut with paired insets, beneath the right
  // shoulder of the upper arch and beside the smaller right sweep.
  for (const p of [
    [289, 183, 334, 198, 351, 161],
    [299, 179, 331, 189, 341, 165],
    [465, 254, 476, 281, 515, 266],
    [473, 245, 482, 272, 505, 261],
  ])
    path(p, 1.9, 4.12, 0x514a41)
  // The frame and lower inscription sit in front of the diagonal.
  path([0, 0, 534, 0, 534, 435, 0, 435, 0, 0], 5, 7, edge)
  path([17, 392, 516, 392, 516, 425, 17, 425, 17, 392], 2.4, 10, edge)
  path([168, 325, 366, 325, 366, 384, 168, 384, 168, 325], 2.2, 10, edge)
  path([168, 367, 366, 367], 2, 10, edge)
}

// Panes, discs, raised cuts and cracks as one mesh. `kind` tells the glass
// shader what it has: 0 for the sheet, 2 for pale raised glass.
export function cutGlass(
  pos: number[],
  normal: number[],
  colors: number[],
  index: number[],
  kind: number[],
) {
  const X = (x: number) => x / 100 - 2.67
  const Y = (y: number) => 8.55 - y / 100
  function vertex(x: number, y: number, z: number, nx: number, ny: number, tone: number, cut: number) {
    const s = 1 / Math.hypot(nx, ny, 1)
    pos.push(X(x), Y(y), z)
    normal.push(nx * s, ny * s, s)
    colors.push(tone * 1.02, tone, tone * 0.965)
    kind.push(cut)
  }
  // A flat piece with its own slight tilt, so that neighbours catch the sky
  // differently. A narrow dark margin shows where one lies over the next.
  function sheet(line: number[], z: number, tone: number, turn: number) {
    const contour: T.Vector2[] = []
    for (let i = 0; i < line.length; i += 2) contour.push(new T.Vector2(line[i], line[i + 1]))
    const k = pos.length / 3
    const nx = 0.03 * Math.sin(turn * 23.53),
      ny = 0.036 * Math.cos(turn * 74.81)
    for (const { x, y } of contour) vertex(x, y, z, nx, ny, tone, 0)
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(contour, [])) {
      const u = contour[a],
        v = contour[b],
        w = contour[c]
      const area = (v.x - u.x) * (w.y - u.y) - (w.x - u.x) * (v.y - u.y)
      if (Math.abs(area) < 1e-4) continue
      // The chart runs downwards, so a turn to the right faces the visitor.
      if (area < 0) index.push(k + a, k + b, k + c)
      else index.push(k + a, k + c, k + b)
    }
  }
  glass.panes.forEach((line, i) => {
    sheet(line, 7.034, 0.082 + 0.012 * Math.cos(2.42 * i), i)
  })
  glass.dim.forEach((line, i) => sheet(line, 7.0349, 0.04, i + 100))
  // A dark line runs round each disc. Where two overlap, the lower is cut away.
  glass.rims.forEach((line) => sheet(line, 7.0358, 0.022, 7))
  glass.discs.forEach((line, i) => sheet(line, 7.0368, 0.112 + 0.012 * Math.sin(3.1 * i), i + 200))
  // Every cut rises over a rounded shoulder to a low crown, out of a groove
  // that shows dark round it on both plates. The tracing stops at half the
  // brightness of each cut, so its foot lies a little outside the outline.
  function raise(line: number[], shallow: boolean) {
    const n = line.length / 2
    let x = 0,
      y = 0,
      twice = 0
    for (let i = 0; i < n; i++) {
      const a = line[i * 2],
        b = line[i * 2 + 1],
        c = line[((i + 1) % n) * 2],
        d = line[((i + 1) % n) * 2 + 1]
      const cross = a * d - c * b
      twice += cross
      x += (a + c) * cross
      y += (b + d) * cross
    }
    x /= 3 * twice
    y /= 3 * twice
    const height = shallow ? 0.004 : Math.min(0.011, 0.0055 + 0.0014 * Math.sqrt(Math.abs(twice) / 2))
    const tone = shallow ? 0.3 : 0.19,
      cut = shallow ? 0 : 2
    const roll = 0.16 * Math.sin(x * 7.3 + y * 3.1)
    const k = pos.length / 3
    vertex(x, y, 7.0378 + height, roll, 0.12 * Math.cos(x + y), tone, cut)
    for (let i = 0; i < n; i++) {
      const u = line[i * 2] - x,
        v = line[i * 2 + 1] - y
      const d = Math.hypot(u, v)
      const at = (out: number) => [x + u * (1 + out / d), y + v * (1 + out / d)] as const
      vertex(
        x + u * 0.7,
        y + v * 0.7,
        7.0378 + height * 0.86,
        (0.3 * u) / d + roll,
        (-0.3 * v) / d,
        tone,
        cut,
      )
      vertex(...at(0.35), 7.0386, (1.1 * u) / d, (-1.1 * v) / d, tone * 0.75, cut)
      vertex(...at(0.35), 7.0386, 0, 0, 0.02, 0)
      vertex(...at(1.15), 7.0378, 0, 0, 0.03, 0)
    }
    for (let i = 0; i < n; i++) {
      const a = k + 1 + i * 4,
        b = k + 1 + ((i + 1) % n) * 4
      index.push(k, a, b, a, a + 1, b + 1, a, b + 1, b, a + 2, a + 3, b + 3, a + 2, b + 3, b + 2)
    }
  }
  for (const line of glass.shallow) raise(line, true)
  for (const line of glass.cuts) raise(line, false)
  // Fine pale lines craze the dark panes.
  for (const line of glass.cracks)
    for (let i = 2; i < line.length; i += 2) {
      const [x, y, u, v] = line.slice(i - 2, i + 2)
      const s = 0.3 / Math.hypot(u - x, v - y)
      const a = (v - y) * s,
        b = (x - u) * s
      const k = pos.length / 3
      for (const [p, q] of [
        [x - a, y - b],
        [x + a, y + b],
        [u + a, v + b],
        [u - a, v - b],
      ])
        vertex(p, q, 7.0364, 0, 0, 0.26, 0)
      index.push(k, k + 2, k + 1, k, k + 3, k + 2)
    }
}
