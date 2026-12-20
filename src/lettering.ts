import * as T from 'three'

// Normalised outlines. The shop signs were individual commissions, with very
// different stroke contrast and counter shapes. Model the cut metal directly.
const line = (a: number[]) =>
  a.reduce<T.Vector2[]>((p, x, i) => (i % 2 ? p : [...p, new T.Vector2(x, a[i + 1])]), [])
const path = (a: number[]) => new T.Shape(line(a))
const box = (x: number, y: number, w: number, h: number) =>
  path([x, y, x + w, y, x + w, y + h, x, y + h])
function letter(c: string, t: number, wide: boolean, thin: boolean) {
  const v = wide ? 0.208 : t,
    h = wide ? 0.12 : thin ? 0.073 : t * 0.62
  function oval(inset: number) {
    const shape = new T.Shape()
    const r = 0.5 - inset,
      top = 1 - inset * 0.36,
      bottom = inset * 0.36
    if (thin) {
      shape.absellipse(0.5, 0.81, r, 0.19 - (0.066 * inset) / 0.174, 0, Math.PI, false, 0)
      shape.lineTo(inset, 0.19)
      shape.absellipse(0.5, 0.19, r, 0.19 - (0.066 * inset) / 0.174, Math.PI, Math.PI * 2, false, 0)
      shape.closePath()
      return shape
    }
    shape.moveTo(inset, 0.191)
    shape.lineTo(inset, 0.809)
    shape.bezierCurveTo(inset, top, 0.5 - r * 0.45, top, 0.5, top)
    shape.bezierCurveTo(0.5 + r * 0.45, top, 1 - inset, top, 1 - inset, 0.809)
    shape.lineTo(1 - inset, 0.191)
    shape.bezierCurveTo(1 - inset, bottom, 0.5 + r * 0.45, bottom, 0.5, bottom)
    shape.bezierCurveTo(0.5 - r * 0.45, bottom, inset, bottom, inset, 0.191)
    return shape
  }
  const upright = box(0, 0, v, 1)
  const ring = (x: number, y: number, rx: number, ry: number, from: number, to: number) => {
    const shape = new T.Shape()
    shape.absellipse(x, y, rx, ry, from, to, false, 0)
    shape.absellipse(x, y, rx - v, ry - h, to, from, true, 0)
    return shape
  }
  switch (c) {
    case 'A':
      if (thin) {
        // One casting, including the bar. The inner diagonals meet
        // below the flat cap and leave a triangular counter.
        const a = path([0, 0, 0.43, 1, 0.59, 1, 1, 0, 0.826, 0, 0.711, 0.28, 0.294, 0.28, 0.174, 0])
        a.holes.push(new T.Path(line([0.326, 0.353, 0.681, 0.353, 0.508, 0.776])))
        return [a]
      }
      if (wide) {
        const a = path([0, 0, 0, 1, 0.66, 1, 1, 0, 0.88, 0, 0.8, 0.19, v, 0.19, v, 0])
        a.holes.push(new T.Path(line([v, 0.32, 0.76, 0.32, 0.56, 0.9, v, 0.9])))
        return [a]
      }
      return [
        path([0, 0, 0.43, 1, 0.59, 1, 1, 0, 1 - v, 0, 0.46, 0.9, 0.08, 0]),
        box(0.24, 0.28, 0.49, h),
      ]

    case 'C':
      return [ring(0.5, 0.5, 0.5, 0.5, 0.34, Math.PI * 2 - 0.34)]
    case 'G':
      return [
        ring(0.5, 0.5, 0.5, 0.5, 0.36, Math.PI * 1.81),
        box(0.56, 0.415, 0.44, h),
        box(1 - v, 0.15, v, 0.34),
      ]
    case 'O': {
      if (!wide) {
        const outer = oval(0)
        outer.holes.push(oval(v))
        return [outer]
      }
      const shape = new T.Shape()
      shape.absellipse(0.5, 0.5, 0.5, 0.5, 0, 2 * Math.PI, false)
      const hole = new T.Path()
      hole.absellipse(0.5, 0.5, 0.5 - v, 0.5 - h, 0, Math.PI * 2, true)
      shape.holes.push(hole)
      return [shape]
    }
    case 'R':
    case 'P': {
      const a = new T.Shape()
      a.moveTo(0, 0)
      a.lineTo(0, 1)
      a.lineTo(0.65, 1)
      a.bezierCurveTo(1.12, 1, 1.12, 0.33, 0.65, 0.33)
      a.lineTo(v, 0.33)
      a.lineTo(v, 0)
      const hole = new T.Path()
      hole.moveTo(v, 0.33 + h)
      hole.lineTo(0.61, 0.33 + h)
      hole.bezierCurveTo(0.61 + 0.36 - v * 0.45, 0.33 + h, 0.61 + 0.36 - v * 0.45, 1 - h, 0.61, 1 - h)
      hole.lineTo(v, 1 - h)
      a.holes.push(hole)
      return c === 'P' ? [a] : [a, path([0.54, 0.35, 0.71, 0.35, 1, 0, 0.83, 0])]
    }
    case 'I':
      return [upright]
    case 'L':
      return [upright, box(v, 0, 1 - v, h)]
    case 'F':
    case 'E':
      return [
        upright,
        box(v, 1 - h, 1 - v, h),
        box(v, 0.46, 0.82 - v, h),
        ...(c === 'E' ? [box(v, 0, 1 - v, h)] : []),
      ]
    case 'M':
      return [
        upright,
        box(1 - v, 0, v, 1),
        path([
          v,
          1,
          0.5,
          thin ? 0.218 : 0.28,
          1 - v,
          1,
          1 - v,
          0.77,
          0.54,
          thin ? 0.006 : 0.04,
          0.46,
          thin ? 0.006 : 0.04,
          v,
          0.77,
        ]),
      ]
    case 'N':
      return [upright, box(1 - v, 0, v, 1), path([v, 1, 1 - v, 0.23, 1 - v, 0, v, 0.77])]
    case 'T':
      return [box(0.5 - v / 2, 0, v, 1 - h), box(0, 1 - h, 1, h)]
    case 'U':
      if (thin)
        return [
          box(0, 0.19, v, 0.81),
          box(1 - v, 0.19, v, 0.81),
          ring(0.5, 0.19, 0.5, 0.19, Math.PI, 2 * Math.PI),
        ]
      return [
        box(0, 0.3, v, 0.7),
        box(1 - v, 0.3, v, 0.7),
        ring(0.5, 0.3, 0.5, 0.3, Math.PI, 2 * Math.PI),
      ]
    case 'S':
      return [
        ring(0.5, 0.724, 0.49, 0.275, 0.18, Math.PI * 1.5),
        ring(0.5, 0.276, 0.49, 0.275, -Math.PI + 0.18, Math.PI * 0.5),
      ]
    case 'K':
      return [
        upright,
        path([v, 0.46, 0.8, 1, 1, 1, v, 0.29]),
        path([0.47, 0.59, 1, 0, 0.78, 0, 0.36, 0.48]),
      ]
    default:
      return []
  }
}
export function inscription(text: string, thin = false) {
  const wide = text === 'L ACROPOLE',
    t = thin ? 0.174 : 0.15
  // A47154, native 2560 × 1900. Back-project the two side bearings
  // of each glyph onto the letter plane before normalizing the word.
  const measured =
    text === 'LINA MOUTON'
      ? [
          [0, 0.179],
          [0.224, 0.264],
          [0.325, 0.557],
          [0.602, 0.871],
          [1.063, 1.411],
          [1.471, 1.71],
          [1.778, 2.017],
          [2.087, 2.332],
          [2.371, 2.628],
          [2.674, 2.933],
        ]
      : undefined
  let glyph = 0
  const outlines: T.Shape[] = []
  let offset = 0
  for (const c of text) {
    if (c === ' ') {
      offset += wide ? 0.08 : thin ? 0.473 : 0.46
      continue
    }
    // A47154. The L has a short foot, and the M takes more space than
    // the adjoining condensed capitals.
    const width = thin ? (c === 'L' ? 0.75 : c === 'M' ? 1.27 : 1) : 1
    const shapes = letter(c, thin && c === 'M' ? 0.144 : t, wide, thin)
    const interval = measured?.[glyph++]
    for (const shape of shapes) {
      const move = (a: T.Vector2[]) =>
        a.map(
          (p) =>
            new T.Vector2(
              interval
                ? interval[0] + (p.x * (interval[1] - interval[0])) / (c === 'I' ? t : 1)
                : p.x * width + offset,
              p.y,
            ),
        )
      const translated = new T.Shape(move(shape.getPoints(10)))
      translated.holes = shape.holes.map((p) => new T.Path(move(p.getPoints(10))))
      outlines.push(translated)
    }
    offset += (c === 'I' ? t : width) + (wide ? 0.39 : thin ? 0.228 : 0.26)
  }
  const g = new T.ExtrudeGeometry(outlines, {
    depth: 1,
    bevelSegments: 1,
    bevelSize: 0.006,
    bevelThickness: 0.05,
  })
  g.center()
  g.computeBoundingBox()
  const size = g.boundingBox!.getSize(new T.Vector3())
  return g.scale(1 / size.x, 1 / size.y, 1 / size.z)
}

// DELZA, A45530. Control points from the enlarged sign, corrected for the
// oblique view of the disc. Dark flat bars sit inside fine gilt borders.
// Each curve is a separate round section. No font, texture or alpha cutout.
export function delzaMark() {
  const x = (u: number) => ((u - 492) * 1.438) / 878
  const y = (v: number) => ((509 - v) * 1.359) / 904
  const dark = [
    [127, 343, 151, 339, 144, 672, 119, 668],
    [342, 345, 367, 340, 360, 699, 334, 701],
    [470, 330, 497, 328, 491, 702, 464, 699],
    [662, 344, 688, 344, 586, 684, 561, 680],
    [745, 351, 872, 683, 848, 683, 735, 388],
  ]
  // Keep the five strokes inside mitred surrounds. All surfaces are
  // relative to the enamel plane. The visible step and section behind
  // the disc are estimates, not readable dimensions on A45530.
  const strokes = dark.map((a) => line(a.map((c, i) => (i % 2 ? y(c) : x(c)))))
  const slots = strokes.map((p) =>
    p.map((v, i) => {
      const left = (a: T.Vector2, b: T.Vector2) => new T.Vector2(a.y - b.y, b.x - a.x).normalize()
      const s = left(p[(i + 3) % 4], v),
        t = left(v, p[(i + 1) % 4])
      return v.clone().addScaledVector(t.clone().add(s), 0.0038 / (1 + s.dot(t)))
    }),
  )
  function insert(frame: boolean) {
    const shapes = (frame ? slots : strokes).map((p, i) => {
      const s = new T.Shape(p)
      if (frame) s.holes.push(new T.Path(strokes[i]))
      return s
    })
    return new T.ExtrudeGeometry(shapes, {
      depth: frame ? 0.0105 : 0.01015,
      bevelEnabled: false,
    }).translate(0, 0, -0.01)
  }
  const ends: number[][] = []
  const curves = [
    [
      [131, 339],
      [195, 340],
      [264, 380],
      [305, 448],
      [313, 538],
      [290, 618],
      [229, 672],
      [162, 681],
      [120, 674],
    ],
    [
      [338, 341],
      [384, 330],
      [428, 302],
      [458, 286],
    ],
    [
      [363, 493],
      [401, 485],
      [426, 462],
    ],
    [
      [331, 708],
      [405, 711],
      [476, 732],
      [525, 740],
      [546, 725],
      [544, 704],
    ],
    [
      [466, 323],
      [506, 311],
      [512, 286],
    ],
    [
      [462, 706],
      [520, 716],
      [568, 706],
      [611, 687],
    ],
    [
      [550, 325],
      [581, 321],
      [621, 331],
      [692, 339],
    ],
    [
      [558, 687],
      [623, 703],
      [706, 724],
      [744, 722],
      [760, 704],
    ],
    [
      [638, 684],
      [746, 349],
    ],
    [
      [842, 653],
      [804, 646],
      [751, 624],
      [699, 603],
      [673, 614],
    ],
  ]
  const wires = curves.map((row, i) => {
    if ([1, 2, 3, 4, 7, 9].includes(i)) ends.push(row[row.length - 1])
    const spline = new T.CatmullRomCurve3(row.map(([u, v]) => new T.Vector3(x(u), y(v), -0.0035)))
    return new T.TubeGeometry(spline, 6 * row.length, 0.0061, 10)
  })
  return {
    front: disc(slots),
    rim: insert(true),
    bars: insert(false),
    wires,
    ends: ends.map(([u, v]) => [x(u), y(v)]),
  }
}
// The enamel is cut through at the borders of the five wide inserts.
// Bisect long edges on both adjacent triangles for per-vertex daylight.
function disc(slots: T.Vector2[][]) {
  const n = 128
  const outline = Array.from({ length: n }, (_, i) =>
    new T.Vector2(0.6925, 0).rotateAround(new T.Vector2(), (2 * Math.PI * i) / n),
  )
  const faces = T.ShapeUtils.triangulateShape(outline, slots)
  const points = outline.concat(...slots),
    midpoints = new Map<number, number>(),
    index: number[] = []
  function tile(a: number, b: number, c: number) {
    const ab = points[a].distanceToSquared(points[b]),
      bc = points[b].distanceToSquared(points[c]),
      ca = points[c].distanceToSquared(points[a])
    const m = Math.max(ab, bc, ca)
    if (m <= 0.035 ** 2) {
      index.push(a, b, c)
      return
    }
    if (m === bc) [a, b, c] = [b, c, a]
    else if (m === ca) [a, b, c] = [c, a, b]
    const key = Math.min(a, b) * 65536 + Math.max(a, b)
    let j = midpoints.get(key)
    if (j === undefined) {
      j = points.length
      points.push(points[a].clone().lerp(points[b], 0.5))
      midpoints.set(key, j)
    }
    tile(a, j, c)
    tile(j, b, c)
  }
  for (const [a, b, c] of faces) tile(a, b, c)
  const position: number[] = [],
    uv: number[] = []
  for (const p of points) {
    position.push(p.x, p.y, 0)
    uv.push(p.x, p.y)
  }
  // Return the rounded edge to the original metal surround.
  let prev = 0
  for (const [r, z] of [
    [0.694, -0.0005],
    [0.6955, -0.002],
    [0.696, -0.004],
    [0.696, -0.01],
  ]) {
    const start = position.length / 3
    for (let j = 0; j < n; j++) {
      const p = outline[j].clone().setLength(r)
      position.push(p.x, p.y, z)
      uv.push(p.x, p.y)
      const k = (j + 1) % n
      index.push(prev + j, start + j, start + k, prev + j, start + k, prev + k)
    }
    prev = start
  }
  const g = new T.BufferGeometry()
  g.setIndex(index)
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}
