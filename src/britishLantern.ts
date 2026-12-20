import * as T from 'three'
import { layer, Mold } from './geometry/mold.ts'
import { places, rad } from './model.ts'

// A45536 fixes the three visible corner spires and glass roof. A45525
// corroborates the opposite elevation. A46152S shows the openwork passing
// light. See the crest's position against the nearer parapet in A45534.
const pale = 0xf1e5ca,
  lead = 0x746d66,
  pewter = 0x948d84,
  brass = 0xc3a56e,
  frame = 0x635345
const pi = Math.PI
const path = (n: number, at: (i: number) => T.Vector3) => Array.from({ length: n + 1 }, (_, i) => at(i))
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z)

function turned(m: Mold, x: number, z: number, n: number, section: number[][]) {
  const at = (j: number, i: number) => {
    const [y, r] = section[j],
      a = (2 * pi * i) / n
    return v(x + r * Math.sin(a), y, z + r * Math.cos(a))
  }
  for (let j = 1; j < section.length; j++) {
    m.span(n, (i) => [at(j - 1, i), at(j, i)])
  }
  const j = section.length - 1,
    c = m.vertex(v(x, section[j][0], z))
  for (let i = 0; i <= n; i++) {
    const k = m.vertex(at(j, i))
    if (i) m.indices.push(c, k - 1, k)
  }
}

function vane(m: Map<number, Mold>) {
  const metal = layer(m, brass),
    wire = layer(m, frame)
  // A45534 x1170–1275, y219–317. Small ship, seen almost edge-on
  // in A45525. The hull depth and sail camber are estimates.
  const hull = (i: number, h: number, r: number, d: number) => {
    const a = (i * pi) / 10
    return v(r * Math.sin(a), h + 0.048 * Math.sin(a) ** 4, d * Math.cos(a))
  }
  const keel = [
    [27.14, 0.19, 0.051],
    [27.16, 0.494, 0.172],
    [27.261, 0.642, 0.204],
    [27.49, 0.769, 0.219],
    [27.527, 0.796, 0.23],
    [27.557, 0.771, 0.21],
  ]
  for (let i = 1; i < keel.length; i++) {
    const ring = (j: number, k: number) => hull(k, keel[j][0], keel[j][1], keel[j][2])
    metal.span(20, (k) => [ring(i - 1, k), ring(i, k)])
  }
  for (const [h, x, z] of [keel[0], keel[keel.length - 1]]) {
    const c = metal.vertex(v(0, h, 0))
    for (let i = 0; i <= 20; i++) {
      const k = metal.vertex(hull(i, h, x, z))
      if (i) metal.indices.push(c, h > 27.4 ? k - 1 : k, h > 27.4 ? k : k - 1)
    }
  }
  wire.cord(
    path(10, (i) => hull(i, 27.541, 0.783, 0.222)),
    0.019,
  )
  metal.cord(
    path(10, (i) => hull(i + 10, 27.541, 0.783, 0.222)),
    0.019,
  )
  wire.line(
    [
      [0, 26.01, 0],
      [0, 27.29, 0],
    ],
    0.036,
    8,
  )
  wire.line(
    [
      [-0.55, 27.425, 0],
      [-1.235, 27.815, 0],
    ],
    0.026,
  )
  for (const [x, high] of [
    [-0.39, 28.61],
    [-0.111, 29.147],
    [0.548, 28.351],
  ]) {
    wire.line(
      [
        [x, 27.51, 0],
        [x, high, 0],
      ],
      0.019,
    )
    wire.line(
      [
        [x - 0.225, 27.537, 0],
        [x, high - 0.051, 0],
        [x + 0.204, 27.556, 0],
      ],
      0.009,
    )
  }
  wire.line(
    [
      [-1.179, 27.781, 0],
      [-0.756, 28.154, 0],
      [-0.39, 28.56, 0],
    ],
    0.012,
  )
  // Oblique folded sails face both ways on the vane.
  for (const [x, y, w, h, reach] of [
    [-0.115, 28.991, -0.154, 1.069, 0.137],
    [-0.39, 28.591, -0.125, 0.789, 0.099],
    [0.55, 28.335, 0.341, 0.777, 0.066],
    [-0.752, 28.154, -0.43, 0.572, 0.053],
  ]) {
    for (const side of [-1, 1]) {
      const point = (u: number, t: number) =>
        v(
          x + u * w * (0.077 + t * 0.923),
          y - t * h + u * 0.071,
          reach * Math.sin(pi * t) + side * 0.008,
        )
      metal.span(6, (i) => [point(0, i / 6), point(1, i / 6)], side * w < 0)
    }
  }
}

export function britishLantern(scene: T.Scene) {
  const m = new Map<number, Mold>()
  const sheets = layer(m, lead),
    bronze = layer(m, frame),
    glints = layer(m, brass),
    post = layer(m, pale),
    steel = layer(m, pewter)
  const panes = new Mold()
  // Keep the square concert-hall well aligned with the long gallery.
  // The opposite two sides repeat the seen profiles by symmetry.
  for (let side = 0; side < 4; side++) {
    const c = Math.cos((side * pi) / 2),
      s = Math.sin((side * pi) / 2)
    const at = (x: number, y: number, z: number) => v(x * c + z * s, y, z * c - x * s)
    const panel = (b: Mold, x: number, z: number, u: number, w: number, y: number, h: number) =>
      b.span(1, (i) => [at(i ? u : x, y, i ? w : z), at(i ? u : x, h, i ? w : z)])
    // Each gable meets the bell along the same four chords per quarter.
    // Keep its underside closed, including when viewed through the side.
    const rim = (k: number) => {
      const theta = (j: number) =>
        at(Math.sin((j * pi) / 8) * 1.956, 20.17, Math.cos((j * pi) / 8) * 1.956)
      const j = Math.floor(k)
      return theta(j).lerp(theta(j + 1), k - j)
    }
    const flashing = (n: number, a: (i: number) => T.Vector3, b: (i: number) => number) => {
      sheets.span(n, (i) => [a(i), rim(b(i))])
      bronze.span(n, (i) => [rim(b(i)), a(i)])
    }
    for (let j = -2; j < 2; j++) {
      const centre = bronze.vertex(at(0, 20.17, 0))
      bronze.indices.push(centre, bronze.vertex(rim(j + 1)), bronze.vertex(rim(j)))
    }
    const p = at(-1.804, 0, 1.804)
    const corner = (j: number, y: number) =>
      v(p.x + (j < 2 ? -0.187 : 0.187), y, p.z + ([1, 2].includes(j % 4) ? 0.187 : -0.187))
    for (let i = 0; i < 4; i++) {
      post.span(1, (k) => [corner((i + k) % 4, 11.93), corner((i + k) % 4, 21.2)])
    }
    const crown = post.vertex(p.clone().setY(21.2))
    for (let i = 0; i < 5; i++) {
      const j = post.vertex(corner(i % 4, 21.2))
      if (i) post.indices.push(crown, j - 1, j)
    }
    turned(glints, p.x, p.z, 12, [
      [21.18, 0.163],
      [21.25, 0.212],
      [21.284, 0.212],
      [21.32, 0.167],
      [21.346, 0.205],
      [21.396, 0.202],
      [21.422, 0.166],
      [21.71, 0.166],
      [22.065, 0.142],
      [22.402, 0.07],
      [22.53, 0.056],
      [22.586, 0.093],
      [22.647, 0.061],
      [23.06, 0.098],
      [23.221, 0.143],
      [23.263, 0.197],
      [23.31, 0.194],
      [23.345, 0.112],
      [23.52, 0.093],
      [23.807, 0.024],
    ])

    const wall = 1.78,
      face = 2.321,
      shoulder = 1.107
    const crest = (x: number) => 19.13 + 1.526 * (1 - Math.abs(x / shoulder)) ** 1.66
    const outside = (i: number, h: number = 0) => {
      const x = shoulder * (i / 10 - 1)
      return at(x, crest(x) + h, face)
    }
    // Three facets on each return and a raised gable over the central glass.
    const foot = [
      [-wall, wall],
      [-shoulder, wall],
      [-shoulder, face],
      [shoulder, face],
      [shoulder, wall],
      [wall, wall],
    ]
    for (let i = 0; i < 5; i++) {
      const [x, z] = foot[i],
        [u, w] = foot[i + 1]
      if (i === 2) continue
      panel(panes, x, z, u, w, 11.95, 19.16)
      const step = (d: number) => at(x + (u - x) * d, 19.13, z + (w - z) * d)
      flashing(1, step, (k) => [-2, -1.5, -1, 1, 1.5, 2][i + k])
      bronze.cord([step(0), step(1)], 0.051)
    }
    panes.span(20, (i) => [at(shoulder * (i / 10 - 1), 11.95, face), outside(i)])
    flashing(20, outside, (i) => i / 10 - 1)
    for (const y of [0, -0.114])
      bronze.cord(
        path(20, (i) => outside(i, y)),
        0.039,
      )
    for (const x of [-shoulder, shoulder]) {
      bronze.cord([at(x, 11.92, face), at(x, 19.17, face)], 0.048)
      bronze.cord([at(x, 11.92, wall), at(x, 19.17, wall)], 0.037)
    }
    for (let i = 0; i < 11; i++) {
      const y = 12.85 + i * 0.583
      bronze.cord(
        foot.map(([x, z]) => at(x, y, z)),
        0.027,
        4,
      )
    }
    for (const a of [-1, 1]) {
      const top = (t: number) => at(a * 0.588 * (1 - t * t), 18.48 + 1.307 * t, face + 0.012)
      glints.cord([at(a * 0.588, 11.935, face + 0.012), ...path(10, (j) => top(j / 10))], 0.046)
    }
    const cap = (i: number, h: number, z: number) =>
      at(0.753 * (i / 6 - 1), h + 0.126 * (1 - (i / 6 - 1) ** 2), z)
    bronze.span(12, (i) => [cap(i, 15.554, face + 0.067), cap(i, 15.759, face + 0.104)])
    sheets.span(12, (i) => [cap(i, 15.759, face + 0.104), cap(i, 15.759, face - 0.009)])
    bronze.cord(
      path(12, (i) => cap(i, 15.758, face + 0.111)),
      0.034,
    )
    // The arched lip is carried on the two through stiles.
    for (const a of [-1, 1]) {
      const x = a * 0.588
      bronze.cord([at(x, 11.935, face + 0.059), at(x, 15.783, face + 0.059)], 0.056)
      bronze.cord([at(x, 15.479, face + 0.064), at(x * 1.29, 15.747, face + 0.093)], 0.045)
      const spring = shoulder * 0.4
      bronze.cord([at(a * 0.518, 18.931, face), at(a * spring, crest(spring), face)], 0.021)
    }
    bronze.cord(
      path(12, (i) => cap(i, 15.554, face + 0.068)),
      0.031,
    )
    const pin = at(0, 0, face)
    turned(glints, pin.x, pin.z, 8, [
      [19.754, 0.051],
      [20.19, 0.066],
      [20.423, 0.147],
      [20.66, 0.122],
      [20.799, 0.015],
    ])
  }
  // A45536 and A46152S show the opposite horizontals and uprights through
  // the upper panes. The exact depth and section of these bands are uncertain.
  for (const y of [17.34, 18.03, 18.72]) {
    const r = 1.782
    // Return each ring to the four corner uprights.
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const q = r / Math.SQRT2
        bronze.cord([v(a * q, y, b * q), v(a * 1.67, y, b * 1.67)], 0.028, 4)
      }
    bronze.cord(
      path(16, (i) => v(r * Math.sin((i * pi) / 8), y, r * Math.cos((i * pi) / 8))),
      0.046,
      4,
    )
  }
  // Bell-shaped sheet roof with a rolled skirt, neck and spindle.
  const roof = [
    [20.17, 1.956],
    [20.413, 1.89],
    [21.28, 1.576],
    [21.493, 1.626],
    [21.539, 1.65],
    [21.606, 1.612],
    [21.96, 1.51],
    [22.429, 1.24],
    [23.087, 0.768],
    [23.564, 0.504],
    [23.748, 0.472],
  ]
  turned(steel, 0, 0, 16, roof)
  turned(sheets, 0, 0, 16, [
    [23.728, 0.487],
    [23.782, 0.592],
    [23.839, 0.587],
    [23.925, 0.427],
    [24.38, 0.407],
    [24.685, 0.323],
    [24.85, 0.186],
  ])
  turned(glints, 0, 0, 16, [
    [24.795, 0.211],
    [24.914, 0.303],
    [24.987, 0.305],
    [25.04, 0.241],
    [25.188, 0.232],
    [25.554, 0.117],
    [26.14, 0.054],
    [26.25, 0.042],
  ])
  bronze.cord(
    path(28, (i) => v(0.475 * Math.sin((i * pi) / 14), 26.29, 0.475 * Math.cos((i * pi) / 14))),
    0.021,
  )
  for (let i = 0; i < 4; i++) {
    const x = Math.cos((i * pi) / 2),
      z = Math.sin((i * pi) / 2)
    bronze.line(
      [
        [0, 26.104, 0],
        [x * 0.475, 26.29, z * 0.475],
        [0, 26.483, 0],
      ],
      0.014,
    )
  }
  vane(m)
  const site = places.find((p) => p.ref === '76' && p.w > 40)!
  const transform = new T.Matrix4()
    .makeRotationY(-rad * site.rot)
    .setPosition(site.x, 0, site.z)
    .multiply(new T.Matrix4().makeRotationY(pi / 2).setPosition(site.w / 2 - 1.75 - 37.65, 0, 0))
  const add = (name: string, g: T.BufferGeometry, mat: T.MeshStandardMaterial) => {
    const mesh = new T.Mesh(g, mat)
    mesh.name = 'British lantern · ' + name
    mesh.castShadow = !mat.transparent
    mesh.receiveShadow = true
    mesh.applyMatrix4(transform)
    scene.add(mesh)
  }
  const hardware = new Mold(),
    tints: number[] = []
  for (const [tone, part] of m) {
    const first = hardware.p.length / 3
    const color = new T.Color(tone)
    for (let i = 0; i < part.p.length; i += 3) tints.push(color.r, color.g, color.b)
    for (const x of part.p) hardware.p.push(x)
    for (const j of part.indices) hardware.indices.push(first + j)
  }
  const body = hardware.geometry()
  body.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  add(
    'sheet, standards and ship',
    body,
    new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.42, roughness: 0.399 }),
  )
  add(
    'glazing',
    panes.geometry(),
    new T.MeshStandardMaterial({
      color: 0xbac2c5,
      metalness: 0.45,
      roughness: 0.245,
      envMapIntensity: 1.84,
      opacity: 0.568,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
    }),
  )
}
