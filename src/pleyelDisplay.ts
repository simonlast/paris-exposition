import * as T from 'three'
import { Mold } from './geometry/mold.ts'
import type { Put } from './street'
import { shopShift } from './awning.ts'
import { deck, galleryAt } from './model.ts'
import { windowFinish } from './renderer/windowLight.ts'
import { floorSky } from './renderer/floorSky.ts'

// Maciet 309-20-39, no. 28, street face. Dimensions here are metres along
// the window, before conversion to the common compressed bay coordinates.
const { piers } = galleryAt(1, -1)
const width = (piers[2] - piers[1]) / 2
const station = piers[1] + width / 2
const unit = 5.75 / width
export const pleyelFrame = { x: -8.5, y: deck(0, station), z: station + shopShift(2), scale: 1 / unit }
const floor = 0.418
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
type Pair = [number, number]

// Ruhlmann's quarter grand. Its long hinge is next to the glass, the
// sloping key cover closed. The profile of the unseen waist is inferred.
function rosewood() {
  const mold = new Mold()
  // Independent veneers meet at the mitres. U follows the grain, in metres.
  const uv: number[] = []
  function finish(sample: (x: number, y: number, z: number, i: number) => Pair) {
    for (let i = 0; uv.length * 3 < mold.p.length * 2; i++) {
      const k = (uv.length / 2) * 3
      uv.push(...sample(mold.p[k], mold.p[k + 1], mold.p[k + 2], i))
    }
  }
  // Sweep the concave side in plan. Keep planar caps independent of its normals.
  const outline: Pair[] = [
    [-0.312, -0.111],
    [-1.395, -0.111],
    [-1.481, -0.13],
    [-1.54, -0.174],
  ]
  const arc = new T.CatmullRomCurve3(
    [
      [-1.54, -0.174],
      [-1.576, -0.32],
      [-1.57, -0.526],
      [-1.522, -0.741],
      [-1.39, -0.918],
      [-1.166, -1.013],
      [-0.932, -1.047],
      [-0.68, -1.112],
      [-0.542, -1.254],
      [-0.49, -1.498],
    ].map(([x, z]) => V(x, 0, z)),
  )
  const n = 64
  for (let i = 1; i <= n; i++) {
    const t = i / n
    const p = arc.getPointAt(t),
      d = arc.getTangentAt(t)
    const flute = 0.022 * Math.sin(8 * Math.PI * t) ** 2
    outline.push([p.x - d.z * flute, p.z + d.x * flute])
  }
  outline.push([-0.312, -1.498])
  function caseBand(y0: number, y1: number, growth: number) {
    const edges = outline.map(
      ([x, z]) => new T.Vector2(-0.94 + (x + 0.94) * growth, -0.81 + (z + 0.81) * growth),
    )
    for (const top of [true, false]) {
      const base = mold.p.length / 3
      for (const p of edges) mold.vertex(V(p.x, top ? y1 : y0, p.y))
      finish((x, _, z) => [x, z])
      for (const [i, j, k] of T.ShapeUtils.triangulateShape(edges, []))
        mold.indices.push(base + i, base + (top ? k : j), base + (top ? j : k))
    }
    const along = [0]
    for (let i = 0; i < edges.length; i++)
      along.push(along[i] + edges[i].distanceTo(edges[(i + 1) % edges.length]))
    for (let i = 0; i < edges.length;) {
      const length = i === 3 ? n : 1
      mold.span(
        length,
        (k) => {
          const p = edges[(i + k) % edges.length]
          return [V(p.x, y0, p.y), V(p.x, y1, p.y)]
        },
        true,
      )
      finish((_, y, __, k) => [y, along[i + Math.floor(k / 2)]])
      i += length
    }
  }
  caseBand(0.99, 1.288, 1)
  caseBand(1.288, 1.305, 1.009)
  // Four-sided taper with a slight bow and a separate ferrule at the foot.
  function support(x: number, z: number, base: number, head: number, w: number, d: number) {
    const levels = [
      [base, 0.17],
      [base + 0.071, 0.25],
      [base + 0.215, 0.49],
      [head - 0.091, 0.91],
      [head, 1],
    ]
    for (let i = 0; i < 4; i++) {
      mold.span(
        levels.length - 1,
        (k) => {
          const [y, r] = levels[k]
          const at = (j: number) =>
            V(x + (j === 0 || j === 3 ? -1 : 1) * w * r, y, z + (j < 2 ? 1 : -1) * d * r)
          return [at(i), at((i + 1) % 4)]
        },
        true,
      )
      finish((x, y, z) => [y, i % 2 === 0 ? x : z])
    }
  }
  for (const [x, z] of feet) support(x, z, floor + 0.034, 1.001, 0.057, 0.057)
  // The Ruhlmann portrait shows a deep, tapering side cheek on the
  // pedal support. Its lower edge disappears behind the nearest leg.
  const heel = [
    V(-0.89, 0.998, -0.77),
    V(-0.644, 0.998, -0.77),
    V(-0.644, 0.626, -0.79),
    V(-0.89, 0.998, -0.84),
    V(-0.644, 0.998, -0.84),
    V(-0.644, 0.626, -0.82),
  ]
  function cheek(i: number, j: number, k: number, l?: number) {
    const a = mold.vertex(heel[i]),
      b = mold.vertex(heel[j]),
      c = mold.vertex(heel[k])
    mold.indices.push(a, b, c)
    if (l !== undefined) mold.indices.push(a, c, mold.vertex(heel[l]))
    finish((x, y, z) => [y, x + z])
  }
  cheek(0, 2, 1)
  cheek(3, 4, 5)
  cheek(0, 3, 5, 2)
  cheek(1, 2, 5, 4)
  support(-0.644, -0.805, 0.487, 1.002, 0.048, 0.104)
  // Narrow ribs along the lyre's face.
  for (const side of [-1, 1]) {
    mold.cord(
      [
        [0.494, 0.18],
        [0.56, 0.25],
        [0.702, 0.49],
        [0.911, 0.91],
        [0.997, 1],
      ].map(([y, f]) => V(-0.644 + 0.048 * f, y, -0.805 + side * 0.064 * f)),
      0.006,
      6,
    )
    finish((x, y, z) => [y, z + x])
  }
  // Sloping cover and its low key bed, extruded across the keyboard.
  const section: Pair[] = [
    [-0.316, 0.989],
    [-0.166, 0.989],
    [-0.166, 1.046],
    [-0.296, 1.286],
    [-0.316, 1.286],
  ]
  for (let i = 0; i < section.length; i++)
    mold.span(
      1,
      (j) => {
        const [x, y] = section[(i + j) % section.length]
        return [V(x, y, -0.127), V(x, y, -1.482)]
      },
      true,
    )
  finish((x, y, z) => [z, y - x])
  for (const z of [-0.127, -1.482]) {
    const idx = section.map(([x, y]) => mold.vertex(V(x, y, z)))
    for (let i = 1; i + 1 < idx.length; i++)
      mold.indices.push(idx[0], idx[z === -0.127 ? i : i + 1], idx[z === -0.127 ? i + 1 : i])
  }
  finish((x, y) => [x, y])
  const g = mold.geometry()
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.name = 'Pleyel rosewood'
  return g
}
const feet: Pair[] = [
  [-0.36, -0.18],
  [-1.49, -0.365],
  [-0.419, -1.43],
]

// The three lines read directly from the folded card. Flat pale strokes
// share a single mesh. No text is inferred on the loose sheets.
function legend() {
  const line: Record<string, string[]> = {
    P: ['09 01 61 82 83 64 04'],
    I: ['41 49'],
    A: ['09 41 89', '26 66'],
    N: ['09 01 89 81'],
    O: ['21 61 82 88 69 29 08 02 21'],
    L: ['01 09 89'],
    E: ['81 01 09 89', '05 65'],
    Y: ['01 45 81', '45 49'],
    R: ['09 01 61 82 84 65 05', '45 89'],
    U: ['01 08 29 69 88 81'],
    H: ['01 09', '81 89', '05 85'],
    M: ['09 01 45 81 89'],
    m: ['09 04 13 33 44 49', '44 53 73 84 89'],
    o: ['23 63 84 88 69 29 08 04 23'],
    d: ['83 23 04 08 29 69 88 80'],
    l: ['40 49'],
    e: ['86 06 04 23 63 84 86', '06 08 29 69 88'],
    è: ['86 06 04 23 63 84 86', '06 08 29 69 88', '30 52'],
  }
  const out = new Mold()
  function word(text: string, x: number, y: number, h: number, dx: number) {
    for (const c of text) {
      const narrow = c === 'I' || c === 'l'
      const advance = narrow ? dx * 0.55 : dx
      const span = text === 'RUHLMANN' ? dx * 0.91 : advance
      for (const path of line[c]) {
        const points = path
          .split(' ')
          .map(
            (t) =>
              new T.Vector2(
                x + (advance - span) * 0.4 + (Number(t[0]) * span) / 10,
                y - (Number(t[1]) * h) / 10,
              ),
          )
        const ink = h * 0.068
        out.span(
          points.length - 1,
          (i) => {
            const p = points[i]
            const before = p
              .clone()
              .sub(points[i - 1] ?? p)
              .normalize()
            const after = (points[i + 1] ?? p).clone().sub(p).normalize()
            const v = before.add(after).normalize()
            return [
              V(p.x - v.y * ink, p.y + v.x * ink, 0.0005),
              V(p.x + v.y * ink, p.y - v.x * ink, 0.0005),
            ]
          },
          true,
        )
      }
      x += advance
    }
  }
  word('P', -0.147, 0.06, 0.042, 0.03)
  word('IANO', -0.12, 0.048, 0.029, 0.023)
  word('PLEYEL', -0.011, 0.06, 0.042, 0.03)
  word('modèle', -0.059, 0.008, 0.024, 0.02)
  word('RUHLMANN', -0.136, -0.019, 0.041, 0.035)
  const g = out.geometry()
  g.name = 'Pleyel card'
  return g
}

// Left-hand return. The pale folded leaves repeat in staggered bands,
// disappearing behind the hinge and continuing below the case.
function ribbon() {
  const g = new Mold()
  function leaf(a: T.Vector2, b: T.Vector2, bow: number) {
    const n = b.clone().sub(a).normalize()
    const idx = []
    for (let j = 0; j <= 6; j++) {
      const t = j / 6,
        p = a.clone().lerp(b, t)
      const at = (w: number) => g.vertex(V(0, p.y + w * n.x, -p.x + w * n.y))
      const k = 4 * t * (1 - t)
      const l = at((bow - 0.031) * k)
      const r = k ? at((bow + 0.031) * k) : l
      if (j > 0) {
        const [lo, hi] = idx[j - 1]
        if (k) g.indices.push(lo, l, r)
        if (hi !== lo) g.indices.push(lo, r, hi)
      }
      idx.push([l, r])
    }
  }
  const v = (d: number, h: number) => new T.Vector2(d, h)
  for (let s of [-1, 1]) {
    leaf(v(0, 0), v(s * 0.151, 0.059), s * 0.018)
    leaf(v(s * 0.16, 0.078), v(s * 0.306, 0.205), s * 0.019)
  }
  const shape = g.geometry()
  shape.name = 'Pleyel braid'
  return shape
}

export const stageChart = {
  x: pleyelFrame.x - 2,
  z: pleyelFrame.z + 2.1,
  y: pleyelFrame.y + floor,
  width: 2.5,
  height: 3.25,
  reach: 0.97,
  density: 128,
}

export function cabinetFinishes(
  stone: T.MeshStandardMaterial,
  bronze: T.MeshStandardMaterial,
  veneer: T.Texture,
  sky: T.Texture,
) {
  const lit = (mat: T.MeshStandardMaterial) =>
    windowFinish(
      mat,
      new T.Vector3(pleyelFrame.x + 0.01, pleyelFrame.y + 1.415, pleyelFrame.z),
      3.18,
      2.01,
    )
  const cabinet = new T.MeshStandardMaterial({ roughness: 0.31, map: veneer })
  cabinet.customProgramCacheKey = () => 'waxed-veneer'
  cabinet.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
    float grain=texture2D(map,vMapUv).r-.501;
    diffuseColor.rgb*=1.+.78*grain;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
    #include <roughnessmap_fragment>
    roughnessFactor-=grain*.16;`,
      )
  }
  const timber = lit(cabinet)

  const stage = stone.clone()
  floorSky(stage, sky, stageChart)
  return { stone: lit(stone.clone()), bronze, timber, stage: lit(stage) }
}

export function pleyelDisplay(put: Put, m: ReturnType<typeof cabinetFinishes>, cube: T.BufferGeometry) {
  const braid = ribbon()
  for (let row = -3; row <= 2; row++) {
    for (const d of row % 2 === 0 ? [0.36, 0.972] : [0.639, 1.251]) {
      put(braid, m.stone, 0x9b8e76, -1.835 + 0.003 * unit, 1.425 + row * 0.278, -d, unit, 1, 1)
    }
  }
  const brass = 0xc8b995
  const block = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: number,
    metal = false,
    rx = 0,
    rz = 0,
  ) => put(cube, metal ? m.bronze : m.stone, tint, x * unit, y, z, w * unit, h, d, rx, rz)
  put(
    cube,
    m.stage,
    0x746356,
    -0.45 * unit,
    (floor + 0.23) / 2,
    -0.818,
    2.32 * unit,
    floor - 0.23,
    1.446,
  )
  put(rosewood(), m.timber, 0x5e3525, 0, 0, 0, unit, 1, 1)
  for (const [x, z] of feet) block(x, floor + 0.018, z, 0.024, 0.036, 0.024, brass, true)
  for (const x of [-1.267, -0.993, -0.718]) block(x, 1.286, -0.108, 0.046, 0.008, 0.008, brass, true)
  for (const z of [-0.294, -0.862]) {
    block(-0.192, 1.099, z, 0.012, 0.017, 0.067, brass, true, 0, 0.497)
    block(-0.18, 1.105, z + 0.022, 0.016, 0.019, 0.016, brass, true, 0, 0.497)
  }
  block(-0.643, 0.496, -0.805, 0.055, 0.034, 0.118, brass, true)
  for (const z of [-0.839, -0.771]) {
    block(-0.59, 0.493, z, 0.075, 0.015, 0.032, brass, true)
    block(-0.534, 0.484, z, 0.05, 0.015, 0.043, brass, true, 0, -0.39)
    block(-0.508, 0.466, z, 0.023, 0.014, 0.043, brass, true, 0, -0.94)
  }
  // A leaning placard with the top fold behind the glass.
  const tilt = 0.31,
    h = 0.181,
    w = 0.377
  const c = Math.cos(tilt),
    s = Math.sin(tilt)
  const y = floor + (h * c) / 2 + 0.002 * s,
    x = -0.055,
    z = -0.197
  block(x, y, z, w, h, 0.004, 0xab9888, false, -tilt)
  block(x, y, z - h * s, w, h, 0.004, 0x736256, false, tilt)
  put(legend(), m.stone, 0xfff7e9, x * unit, y + 0.002 * s, z + 0.002 * c, unit, 1, 1, -tilt)
  // Two sheets at the front of the stage. No readable print.
  block(-0.497, floor + 0.001, -0.167, 0.121, 0.002, 0.117, 0xe8dfce)
  block(-0.061, floor + 0.001, -0.123, 0.174, 0.002, 0.049, 0xe8dfce)
}
