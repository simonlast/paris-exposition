import * as T from 'three'
import { Masonry } from './quayStone.ts'
import { northApron, northEdge, northReturn, underTerraces } from '../../world/model.ts'

// The 1900 plan and IGN sections agree on a curved return, three sloping
// runs and two landings. Tread counts and stone profiles are estimates.
// U runs east. D increases inland, i.e. along negative local Z.
export function northeast(scene: T.Scene, mat: T.Material) {
  const { start, lip, head, back, end, edge } = northApron
  const s = new Masonry()

  // The high bank begins behind the pylon. A lower walk in front
  // of the plinth cannot support it. IGN puts the two exposed faces
  // at d=9.39 and u=28.34. Seat the 5.5 m pedestal 25 mm into its bed.
  s.block(25.57, -6.11, -12.22, 5.54, 6.09, 5.66, 0.014, 0.69)
  const turn = (t: number) => start + (head - start) * t
  const outline = new T.Shape()
  outline.moveTo(start, back)
  for (let i = 0; i <= 12; i++) {
    const u = turn(i / 12)
    outline.lineTo(u, northReturn(u))
  }
  outline.lineTo(head, back)
  s.add(
    new T.ExtrudeGeometry(outline, { depth: 7, bevelEnabled: false })
      .rotateX(-Math.PI / 2)
      .translate(0, -7, 0),
    0.72,
  )

  // The paving rises behind the opening to meet the foot of the stair.
  const level = (d: number) => -5.965 + 0.425 * T.MathUtils.smoothstep(d, 12, 19.6)
  s.patch(26, 24, (u, v) => {
    const d = back * v
    return [start + u * (end - start), level(d), -d, 0.71]
  })
  // The structural slabs below the lamp and sloping coping stop 20 mm
  // below the paving. Continue the same surface to both edges. Terminate
  // under the raised mouth sill and inside the pylon footing.
  const lamp = start - 4.3
  s.patch(4, 14, (u, v) => {
    const d = (back * v * 14) / 24
    return [lamp + 4.3 * u, level(d), -d, 0.71]
  })
  s.patch(26, 1, (u, v) => [
    start + u * (end - start),
    level(0),
    (1 - v) * northEdge(start + u * (end - start)),
    0.71,
  ])
  s.patch(4, 1, (u, v) => [lamp + 4.3 * u, level(0), 1.81 * (1 - v), 0.71])
  s.patch(4, 1, (u, v) => [lamp + 4.3 * u, level(0) - 0.04 * (1 - v), 1.81, 0.71])
  for (const x of [lamp, start])
    s.patch(1, 1, (u, v) => [x, level(0) - 0.04 * (1 - v), 1.81 * u, 0.71], x === start)

  // The river slab is skewed (`northEdge`). Its square end must not
  // leave a wedge open against the lamp bed.
  s.block(start + 0.02, -9, 0.65, 0.06, 3.03, 1.31, 0, 0.71)

  // Return and backing of plot 62. Use the same dressed limestone as the
  // opposite stairs. Reveals between courses are changes in section.
  function facing(a: number, b: number, c: number, d: number) {
    const n = Math.hypot(c - a, d - b)
    for (let i = 0; i < 11; i++) {
      const row = [0.019, 0.072, 0.072, 0.019]
      const tint = 0.64 + 0.023 * Math.cos(4.73 * i)
      s.patch(4, 3, (u, v) => {
        const j = Math.round(v * 3),
          offset = row[j]
        const y = -6.12 + 0.55 * i + [0, 0.029, 0.524, 0.55][j]
        const tone = tint * (j === 0 || j === 3 ? 0.68 : 1) * (i === 0 ? 0.72 : 1)
        return [
          a + (c - a) * u + ((d - b) * offset) / n,
          y,
          -b - (d - b) * u + ((c - a) * offset) / n,
          tone,
        ]
      })
    }
  }
  facing(head, back, end, back)
  // Nearer the river the platform runs on below the terrace of the Japanese restaurant,
  // whose fence stands over this edge.
  facing(end, back, end, underTerraces.back)

  // Continuous closed cheek at the outer edge of the flights. Keep the
  // sill, cap and step ends in contact through both changes in pitch.
  const profile = [
    [0.155, -0.38, 0.59],
    [0.29, -0.32, 0.68],
    [0.29, -0.08, 0.79],
    [0.35, -0.045, 0.81],
    [0.35, 0.085, 0.89],
    [0.235, 0.115, 0.72],
    [0.235, 0.87, 0.79],
    [0.306, 0.9, 0.81],
    [0.306, 1, 0.91],
    [0.269, 1.034, 0.95],
    [-0.269, 1.034, 0.95],
    [-0.306, 1, 0.89],
    [-0.306, 0.9, 0.8],
    [-0.235, 0.87, 0.76],
    [-0.235, -0.38, 0.68],
  ]
  function rail(
    a: number,
    b: number,
    y: number,
    h: number,
    curve: (x: number) => number,
    segments: number,
    cheek = true,
  ) {
    const height = (t: number) => y + (h - y) * t
    const along = (t: number) => a + (b - a) * t
    s.patch(segments, profile.length - 1, (u, v) => {
      const [z, dy, tone] = profile[Math.round(v * (profile.length - 1))]
      return [along(u), height(u) + dy, z - curve(along(u)), tone]
    })
    if (cheek)
      s.patch(segments, 1, (u, v) => [
        along(u),
        v === 0 ? -6.08 : height(u) - 0.17,
        0.18 - curve(along(u)),
        v === 0 ? 0.53 : 0.72,
      ])
  }
  rail(start - 0.64, start, 0, 0, () => lip, 1)
  rail(start, head, 0, 0, northReturn, 12)

  // The bottom third of the stone stair widens towards the river.
  const front = (u: number) => edge - 1.47 * Math.max(0, (u - 43.4) / 4.2) ** 2
  const runs = [
    [head, 37.8, 39.14, -1.81, 11],
    [39.14, 42.74, 44.18, -3.79, 12],
    [44.18, 47.6, 47.6, -5.525, 11],
  ]
  function tread(a: number, b: number, y: number) {
    const side = front(a) - 0.11
    s.block((a + b) / 2, -6.18, -(back + side) / 2, b - a, 6.135 + y, back - side, 0, 0.73)
    s.block(
      (a + b) / 2 + 0.014,
      y - 0.068,
      -(back + side) / 2,
      b - a + 0.028,
      0.068,
      back - side,
      0.009,
      0.92,
    )
  }
  function post(a: number, y: number) {
    s.block(a, -6.15, -front(a), 0.72, 7.24 + y, 0.72, 0.019, 0.78)
    s.block(a, 1.06 + y, -front(a), 0.85, 0.17, 0.85, 0.024, 0.9)
  }
  let top = 0
  for (const [a, b, landing, y, count] of runs) {
    const step = (b - a) / count
    // The final tread and landing are level. Make one cap to avoid
    // overlapping two coplanar noses over the same 28 mm strip.
    for (let i = 0; i < count - 1; i++)
      tread(a + i * step, a + (i + 1) * step, top + ((i + 1) * (y - top)) / count)
    tread(b - step, landing, y)
    rail(a, b, top, y, front, count)
    if (landing > b) rail(b, landing, y, y, front, 2)
    post(a, top)
    top = y
  }
  post(47.6, top)
  rail(head, end, 0, 0, () => back, 1, false)
  s.block(head, -0.25, -back, 0.66, 1.42, 0.7, 0.019, 0.82)
  s.block(end, -0.21, -back, 0.76, 1.24, 0.76, 0.013, 0.79)
  s.block(end, 1, -back, 0.86, 0.17, 0.86, 0.019, 0.94)
  const mesh = s.finish(scene, mat)
  mesh.name = 'Northeast landing'
  mesh.position.z = -56
  mesh.rotation.y = Math.atan(0.1)
}
