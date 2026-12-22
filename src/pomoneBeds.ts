import { setSmoothNormals } from './geometry/mold.ts'
import { pomoneHedge, pomoneBorder, pomonePots, pomoneReturn, soilDepth } from './pomoneSeats.ts'
import { staticBatches } from './renderer/staticBatches.ts'
import * as T from 'three'
import { packNormals } from './geometry/packing.ts'
import { pomoneArcade, maitriseArcade, pomoneSteps } from './model.ts'

const { x, first, scale, datum } = pomoneArcade
const pitch = pomoneArcade.pitch / scale,
  recess = pomoneArcade.recess / scale
const { width, center, north, south } = pomoneSteps

function ornament(pos: number[], colors: number[], idx: number[]) {
  const g = new T.BufferGeometry()
  g.setIndex(idx)
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  setSmoothNormals(g)
  packNormals(g)
  return g
}

// Paired turns, measured in the 790 × 287 projected bay chart.
// Follow the flared upper arch down into the adjacent lower curl.
// The route under the opaque tie must be interpolated.
function scroll(
  vertex: (x: number, y: number, z: number, tint: number, gain?: number) => number,
  idx: number[],
  guide: number[][],
  length: number,
  course: number,
  level: number,
  part: 'rising' | 'falling' | 'pier' | 'hook',
) {
  const line = new T.CatmullRomCurve3(
    guide.map(([u, v]) => new T.Vector3((u * pitch) / 790, 5.9 - (v * 1.65) / 287, 0)),
  )
  const path = line.getSpacedPoints(length)
  function at(t: number, offset: number, d: number, tint: number, gain = 1, rim = false) {
    const p = line.getPointAt(t)
    const tangent = line.getTangentAt(t)
    // A47099 and both June exposures. The narrow stroke over the
    // right of the tie belongs to the returning bead. The wreath passes behind.
    const crossing = part === 'rising' ? p.x < 0.59 || p.x > 2.55 : part !== 'falling' && p.x < 0.235
    const over =
      crossing && d > 0.335
        ? (part === 'rising' ? 1 : 1 - T.MathUtils.smoothstep(p.x, 0.014, 0.235)) *
          T.MathUtils.smoothstep(p.y, 4.626, 4.736) *
          (1 - T.MathUtils.smoothstep(p.y, 4.985, 5.156))
        : 0
    return vertex(
      p.x - tangent.y * offset,
      p.y + tangent.x * offset,
      d + (rim ? 0.058 : 0.074) * over,
      tint,
      gain,
    )
  }
  // Bevel into the fascia. The centre arris separates two tracks.
  for (let i = 0; i < path.length; i++) {
    const t = i / length
    const w = Math.min(1, 0.59 + Math.min(t, 1 - t) * 13)
    const k = at(t, -0.086 * w, 0.335, 0x574949)
    at(t, -0.02 * w, level + 0.006, 0x473935)
    at(t, 0, level + 0.026, 0xbba686)
    at(t, 0.02 * w, level + 0.006, 0x473935)
    at(t, 0.086 * w, 0.335, 0x574949)
    if (i > 0) for (let j = k; j < k + 4; j++) idx.push(j - 5, j, j + 1, j - 5, j + 1, j - 4)
  }
  // The two bead tracks share stations on the main scrolls. On the
  // tight pier hooks distribute by each offset to preserve clearance.
  const body = part === 'rising' || part === 'falling'
  const distance = line.getLength()
  for (const side of [-1, 1]) {
    const samples = body
      ? []
      : path.map((p, i) => {
          const d = line.getTangentAt(i / length)
          return p.clone().add(new T.Vector3(-d.y, d.x, 0).multiplyScalar(0.047 * side))
        })
    const dist = [0]
    for (let i = 1; i < samples.length; i++)
      dist.push(dist[i - 1] + samples[i].distanceTo(samples[i - 1]))
    const n = body ? Math.round(distance / 0.077) : Math.round((course * dist[length]) / distance)
    function fraction(u: number) {
      if (body) return u
      const pixel = u * dist[length]
      let j = 1
      while (j < length && dist[j] < pixel) j++
      return (j - 1 + (pixel - dist[j - 1]) / (dist[j] - dist[j - 1])) / length
    }
    for (let i = 0; i < n; i++) {
      const t = (d: number) => fraction((i + 0.5 + d) / n)
      const tint = (i * 19 + course) % 7 < 3 ? 0xa9947b : 0xb6a58a
      const r = side * 0.047
      const span = body ? 0.033 : part === 'hook' ? 0.029 : 0.038
      // A45587S and A45588S show rounded bosses flanking the central rib.
      // Seat each rim below the bed of the ribbon to avoid a floating edge.
      const k = at(t(0), r, level + 0.023, tint, 0.93)
      const sides = 6
      for (let j = 0; j < sides; j++) {
        const a = ((j + 0.5) * 2 * Math.PI) / sides
        at(t(0.465 * Math.cos(a)), r + span * Math.sin(a), level - 0.014, tint, 0.66, true)
      }
      for (let j = 0; j < sides; j++) idx.push(k, k + j + 1, k + ((j + 1) % sides) + 1)

      // A47099 shows small reticulated leaves below the lowest turns.
      // Approximate the scalloped silhouette with folds rooted in the fascia.
      const p = line.getPointAt(t(0))
      const lower =
        part === 'pier' ||
        (part === 'rising' && p.x < 1.31) ||
        (part === 'falling' && p.x > pitch - 1.42)
      if (lower && p.y < 4.68 && side === (part === 'rising' ? 1 : -1)) {
        const j = at(t(0), 0.064 * side, 0.335, tint, 0.54)
        at(t(-0.51 * side), 0.098 * side, 0.343, tint, 0.83)
        at(t(-0.46 * side), 0.139 * side, 0.358, tint, 0.79)
        at(t(0), 0.163 * side, 0.347, tint, 0.6)
        at(t(0.46 * side), 0.139 * side, 0.358, tint, 0.94)
        at(t(0.51 * side), 0.098 * side, 0.343, tint, 0.72)
        for (let q = 1; q <= 4; q++) idx.push(j, j + q + 1, j + q)
      }
    }
  }
}
// A45587S, rectified between piers at z=109.032, 114.934 and 120.836.
// A47099 resolves the exposed lengths of the tie on either side of the
// large wreath, interrupted by the narrow return and two pier hooks.
// Individual bead counts, projection and colours are inferred.
function wreaths() {
  const pos: number[] = [],
    colors: number[] = [],
    idx: number[] = []
  const color = new T.Color()
  function vertex(x: number, y: number, z: number, tint: number, intensity = 1) {
    pos.push(x, y, z)
    color.setHex(tint).multiplyScalar(intensity)
    colors.push(color.r, color.g, color.b)
    return pos.length / 3 - 1
  }
  // A45587S and A45588S. The grid behind the wreaths resolves at
  // about 76 × 65 mm, including the frame's 1.3 scale. Fold each
  // upright into the backing at .336. The other lip bears the
  // horizontal strip, stopping just short of the relief's arris.
  function wire(x: number, y: number, w: number, h: number, upright: boolean) {
    const near = upright ? 0.341 : 0.345
    const back = upright ? 0.335 : 0.341
    const v = vertex(x, y, upright ? near : back, 0x786e5f)
    vertex(x + w, y, back, 0x72635a)
    vertex(x + w, y + h, upright ? back : near, 0x827660)
    vertex(x, y + h, near, 0x867967)
    idx.push(v, v + 1, v + 2, v, v + 2, v + 3)
  }
  for (let j = 0; j < 77; j++) wire(((j + 0.5) * pitch) / 77 - 0.005, 4.33, 0.01, 1.53, true)
  for (let j = 0; j < 30; j++) {
    const y = 4.362 + j * 0.05
    if (y > 4.751 && y + 0.011 < 4.984) continue
    wire(0, y, pitch, 0.011, false)
  }

  const flanks = [
    [147, 142],
    [161, 127],
    [194, 123],
    [225, 152],
    [224, 199],
    [183, 239],
    [123, 236],
    [81, 205],
    [66, 155],
    [81, 96],
    [122, 56],
    [176, 42],
    [234, 53],
    [285, 89],
    [321, 147],
    [351, 207],
    [396, 241],
    [445, 234],
    [480, 198],
    [477, 156],
    [450, 128],
    [415, 132],
    [396, 152],
  ]
  scroll(vertex, idx, flanks, 32, 65, 0.367, 'rising')
  scroll(
    vertex,
    idx,
    flanks.map(([u, v]) => [760 - u, v + 2]),
    32,
    65,
    0.352,
    'falling',
  )
  const cx = pitch * 0.5 - 0.09
  // The left edge of the middle wreath crosses in front of the darker
  // band, the right edge falls behind. Relief depth follows that weave.
  const woven = (a: number) => 0.355 + 0.089 * T.MathUtils.smoothstep(-Math.cos(a), 0.12, 0.72)
  // A47099 shows a thin spine between two sets of scallops. The backing
  // grid remains visible inside them above the paired beaded curls.
  const height = (a: number) =>
    woven(a) - T.MathUtils.smoothstep(Math.sin(a), 0.04, 0.49) * (woven(a) - 0.351)
  const polar = (a: number, r: number, d: number, tint: number, gain = 1) =>
    vertex(cx + r * Math.cos(a), 5.074 + r * Math.sin(a), d, tint, gain)
  const step = Math.PI / 26
  for (let i = 0; i < 26; i++) {
    const a = 2 * step * i
    const v = polar(a, 0.548, 0.335, 0x917e62)
    polar(a, 0.57, height(a) + 0.016, 0xd8c5a2)
    polar(a, 0.592, 0.335, 0x917e62)
    const w = i === 25 ? v - 75 : v + 3
    for (let j = 0; j < 2; j++) idx.push(v + j, v + j + 1, w + j + 1, v + j, w + j + 1, w + j)
  }
  // Interleave raised and recessed lobes. Their exact count and section
  // are uncertain. Each starts inside the ridge and rounds over at its end.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 52; i++) {
      const a = i * step
      const raised = i % 2 === (side > 0 ? 1 : 0)
      const tip = raised ? 0.134 : 0.121
      const lobe = (t: number, r: number, d: number, gain: number) => {
        const b = a + side * t * step
        return polar(b, 0.57 + side * r, height(b) + d, raised ? 0xc7b89f : 0xa8977c, gain)
      }
      const v = lobe(-0.5, 0, -0.014, 0.85)
      lobe(-0.43, tip - 0.013, -0.006, 0.79)
      lobe(0, tip, raised ? 0.021 : 0.012, 1)
      lobe(0.43, tip - 0.013, -0.006, 0.79)
      lobe(0.5, 0, -0.014, 0.85)
      idx.push(v, v + 1, v + 2, v, v + 2, v + 4, v + 4, v + 2, v + 3)
    }
  }
  // A47099, near opening. The span stays horizontal. The return
  // rolls under the head, with narrow projecting ribs across the roll.
  function roll(lo: number, hi: number, rib: boolean) {
    for (let i = 0; i <= (rib ? 3 : 4); i++) {
      const a = (Math.min(i, 3) * Math.PI) / 6
      function edge(u: number, r: number) {
        const y = i === 4 ? 4.21 : 4.267 - r * Math.sin(a)
        const z = i === 4 ? -0.11 : 0.157 + r * Math.cos(a)
        return vertex(u, y, z, rib ? 0x896a50 : 0x464043)
      }
      const k = edge(lo, rib ? 0.172 : 0.175)
      edge(hi, rib ? 0.185 : 0.175)
      if (i > 0) idx.push(k - 2, k, k - 1, k - 1, k, k + 1)
    }
  }
  // Narrow the roll to the opening between the two rounded jambs.
  roll(0.53, pitch - 0.53, false)
  for (let j = 0; j < 14; j++) {
    const x = 0.64 + ((pitch - 1.28) * (j + 0.5)) / 14
    roll(x - 0.016, x + 0.016, true)
  }
  // Remove only triangles wholly buried behind the solid tie, after normals.
  const geometry = ornament(pos, colors, idx)
  const visible: number[] = []
  const buried = (i: number) =>
    pos[3 * i] > 0 &&
    pos[3 * i] < pitch &&
    pos[3 * i + 1] > 4.751 &&
    pos[3 * i + 1] < 4.984 &&
    pos[3 * i + 2] < 0.406
  for (let j = 0; j < idx.length; j += 3) {
    if (!(buried(idx[j]) && buried(idx[j + 1]) && buried(idx[j + 2])))
      visible.push(idx[j], idx[j + 1], idx[j + 2])
  }
  geometry.setIndex(visible)
  return geometry
}

// Both plates resolve an overhanging cluster at the grid head. Drooping
// side tips and a separate compact lower cluster are clear. Smaller lobes
// and the way they meet the backing grid are estimates.
function capitals() {
  const pos: number[] = [],
    colors: number[] = [],
    idx: number[] = []
  const color = new T.Color()
  function point(u: number, y: number, d: number, tint: number, gain = 1) {
    pos.push(u, y, d)
    color.setHex(tint).multiplyScalar(gain)
    colors.push(color.r, color.g, color.b)
    return pos.length / 3 - 1
  }
  // Flat fillets across the dark head.
  function fillet(x: number, y: number, z: number, width: number, height: number, tint: number) {
    // A shallow rise keeps the narrow uprights visible at glancing angles.
    const foot = width > height ? 0.314 : 0.3149
    const k = point(x, y, foot, tint, 1)
    point(x + width, y, width > height ? 0.314 : z, tint, 1)
    point(x + width, y + height, z, tint, 1)
    point(x, y + height, width > height ? z : foot, tint, 1)
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  for (let j = -4; j <= 4; j++) fillet(0.073 * j - 0.0045, 2.98, 0.3169, 0.009, 1.29, 0x947f65)
  for (let j = 0; j < 17; j++) fillet(-0.327, 3.05 + 0.073 * j, 0.33, 0.654, 0.008, 0x968367)
  // A47099, x1850–2000 and x1160–1250. Continue the engaged
  // shafts into the base and soffit. Five collars at 76–78 / 50–53 px.
  // Cadé, 6 September 1925, p.577. Central pier about 148px on
  // a 496px pitch. Allow for the rising arc and depth in A47099.
  function shaft(side: number, bottom: number, top: number, band: boolean) {
    const tint = band ? 0x73392c : 0x342f33
    for (let j = -2; j <= 2; j++) {
      const a = side * 0.53 * j
      function edge(y: number, radius: number) {
        return point(side * (0.407 + radius * Math.cos(a)), y, 0.111 - radius * Math.sin(a), tint)
      }
      const k = edge(bottom, band ? 0.214 : 0.216)
      edge(top, band ? 0.228 : 0.216)
      if (j > -2) idx.push(k - 2, k, k - 1, k - 1, k, k + 1)
    }
  }
  for (const side of [-1, 1]) {
    shaft(side, 1.003, 4.215, false)
    for (let i = 0; i < 5; i++) {
      const y = 3.273 + i * 0.196
      shaft(side, y - 0.021, y + 0.018, true)
    }
  }
  // A47099 x1720–1820 y835–1400. The lighter clusters sit against
  // the dark pier, above and below the grille. Individual folds inferred.
  function lobe(x: number, y: number, dx: number, dy: number, r: number, depth: number) {
    const side = r / Math.hypot(dx, dy)
    const apex = point(x + 0.52 * dx, y + 0.52 * dy, depth, 0xc6c1b3, 0.46)
    for (const [t, w] of [
      [0, 0],
      [0.48, -1],
      [0.81, -0.65],
      [1, 0],
      [0.78, 0.74],
      [0.36, 0.9],
    ])
      point(
        x + t * dx - w * dy * side,
        y + t * dy + w * dx * side,
        Math.max(0.349, depth - 0.103),
        0xa9a294,
        0.39,
      )
    for (let i = 0; i < 6; i++) idx.push(apex, apex + 1 + i, apex + 1 + ((i + 1) % 6))
  }
  // A47152S and A47153S. Two folded margins flank four dark openings.
  // Each end dies into a solid plaque, with the rear edges inside the backing.
  for (const side of [-1, 1]) {
    const foot = point(0.19 * side, 1.968, 0.344, 0x947858, 0.7)
    const tip = point(0.19 * side, 2.843, 0.344, 0x947858, 0.7)
    const a = point(side * 0.19, 2.043, 0.391, 0xb9a487, 0.58)
    const b = point(side * 0.19, 2.768, 0.391, 0xb9a487, 0.58)
    for (const delta of [-1, 1]) {
      const c = point(side * 0.19 + 0.036 * delta, 2.017, 0.346, 0x806b53, 0.73)
      const d = point(side * 0.19 + 0.036 * delta, 2.796, 0.346, 0x806b53, 0.73)
      if (delta < 0) idx.push(c, foot, a, c, a, b, c, b, d, d, b, tip)
      else idx.push(c, a, foot, c, b, a, c, d, b, d, tip, b)
    }
    // Cadé p.577 resolves two unequal spiral whorls. Roll the lips back
    // inside each previous tier. The trough of each flute is in shadow.
    const u = side * 0.108,
      y = 2.869 - side * 0.015
    const phase = side === 1 ? 0.325 : -0.25
    const hub = point(u, y, 0.362, 0x534432)
    for (let j = 0; j < 15; j++) {
      const a = (j * Math.PI * 2) / 15 + phase
      const l = j % 3
      const swell = [0, 0.42, 1][l]
      function rim(turn: number, r: number, d: number, tint: number, light: number) {
        point(u + Math.cos(a + turn) * r, y + Math.sin(a + turn) * r, d, tint, light)
      }
      // A deep central eye, inner scroll lip, undercut throat and outer folds.
      rim(-0.42, 0.036 + 0.009 * swell, 0.38 + 0.02 * swell, 0xcead79, 0.4 + swell * 0.28)
      rim(-0.108, 0.051 + 0.006 * swell, 0.404, 0x95815c, 0.44)
      rim(0.08, 0.063 + 0.013 * swell, 0.441 + 0.025 * swell, 0xead9b3, 0.48 + swell * 0.24)
      rim(0.29, 0.089, 0.403, 0x967852, 0.42)
      rim(0.49, 0.102 + 0.022 * swell, 0.405 + 0.029 * swell, 0xd5be96, 0.44 + swell * 0.21)
      rim(0.71, 0.12 + 0.024 * swell, 0.346, 0x95825f, 0.51)
      const p = hub + 1 + 6 * j,
        q = hub + 1 + 6 * ((j + 1) % 15)
      idx.push(hub, p, q)
      for (let k = 0; k < 5; k++) idx.push(p + k, p + k + 1, q + k, q + k, p + k + 1, q + k + 1)
    }
    lobe(0, 1.776, side * 0.202, -0.133, 0.088, 0.434)
    lobe(side * 0.014, 1.766, side * 0.175, 0.107, 0.083, 0.407)
    lobe(0, 1.865, side * 0.19, 0.17, 0.08, 0.427)
    lobe(side * 0.04, 1.975, side * 0.163, -0.079, 0.079, 0.413)
  }
  lobe(0, 1.675, 0.014, 0.203, 0.082, 0.43)
  // The middle stays filled just below the last bar on both October
  // plates (A47152S x284–289 y1409–1418). Estimate a single shallow
  // fold, seated in the plate and tucked beneath the bottom rail.
  const fold = point(-0.009, 1.943, 0.411, 0xbcb39f, 0.51)
  for (const [u, y] of [
    [-0.073, 2.036],
    [-0.085, 1.971],
    [-0.065, 1.911],
    [0.01, 1.813],
    [0.084, 1.958],
    [0.067, 2.036],
  ])
    point(u, y, 0.349, 0x998f7c, 0.43)
  for (let j = 0; j < 6; j++) idx.push(fold, fold + 1 + j, fold + 1 + ((j + 1) % 6))
  lobe(0.014, 2.829, -0.043, 0.152, 0.043, 0.419)
  // Centred under the triangular spray. Cadé and A47099 give the tiers,
  // dark valleys and grouped hanging ends. Individual folds reconstructed.
  type Tip = [number, number, number]
  function petal(a: Tip, b: Tip, c: Tip, r: number, lift: number, twist = 0) {
    const from = point(...a, 0x837054, 0.58)
    for (const [t, flare] of [
      [0.31, 0.72],
      [0.63, 1],
      [0.866, 0.66],
    ]) {
      const [u, y, d] = a.map((v, k) => v * (1 - t) ** 2 + 2 * b[k] * t * (1 - t) + c[k] * t * t)
      const du = (b[0] - a[0]) * (1 - t) + (c[0] - b[0]) * t
      const dy = (b[1] - a[1]) * (1 - t) + (c[1] - b[1]) * t
      const len = Math.hypot(du, dy)
      const l = twist * (t - 0.36)
      function edge(offset: number, h: number, tint: number, power: number) {
        const span = -r * flare * offset
        point(
          u - (dy / len) * span,
          y + (du / len) * span,
          d + flare * lift * (h + offset * l),
          tint,
          power,
        )
      }
      edge(-1, 0, 0x9a7d51, 0.52)
      edge(0.1, 1, 0xffebce, 0.85)
      edge(1, 0.11, 0xc59f70, 0.58)
    }
    const tip = point(...c, 0xe4d5b4, 0.71)
    for (let k = 0; k < 3; k++) {
      const p = from + 1 + k,
        q = from + 1 + ((k + 1) % 3)
      idx.push(
        from,
        q,
        p,
        p,
        q,
        p + 3,
        p + 3,
        q,
        q + 3,
        p + 3,
        q + 3,
        p + 6,
        p + 6,
        q + 3,
        q + 6,
        p + 6,
        q + 6,
        tip,
      )
    }
  }
  // Small angular pendants. The account of 6 September specifies
  // cubes at the ends of the hanging clusters, without individual counts.
  function bead(u: number, y: number, d: number, r: number, spin: number) {
    const base = point(u, y, d - r, 0xb69564),
      tip = point(u, y, d + r, 0xffefcd, 0.82)
    for (let j = 0; j < 4; j++) {
      const t = (j * Math.PI) / 2 + spin
      point(u + r * 1.3 * Math.cos(t), y + r * 1.3 * Math.sin(t), d, 0xe4c690, 0.69)
      const p = tip + 1 + j,
        q = tip + 1 + ((j + 1) % 4)
      idx.push(base, q, p, tip, p, q)
    }
  }
  petal([0.006, 3.74, 0.293], [-0.01, 3.51, 0.49], [0, 3.305, 0.705], 0.204, 0.129)
  petal([0, 3.71, 0.31], [-0.02, 3.61, 0.518], [0.014, 3.423, 0.707], 0.097, 0.125)
  // Turn the single central drop out between the smaller side stems.
  petal([-0.045, 3.503, 0.522], [-0.065, 3.356, 0.795], [0.064, 3.225, 0.744], 0.047, 0.069, 0.67)
  petal([0.044, 3.47, 0.575], [0.114, 3.338, 0.8], [-0.018, 3.257, 0.743], 0.054, 0.068, -0.48)
  petal([0.012, 3.364, 0.711], [-0.044, 3.312, 0.828], [0.019, 3.226, 0.79], 0.039, 0.039, 0.8)
  bead(0.024, 3.259, 0.812, 0.029, 0.82)
  bead(0.031, 3.216, 0.792, 0.029, 0.31)
  bead(0.046, 3.174, 0.776, 0.026, 0.95)
  bead(0.04, 3.14, 0.769, 0.024, 0.48)
  bead(-0.034, 3.247, 0.79, 0.027, -0.65)
  for (const s of [-1, 1]) {
    const tip = s < 0 ? 0.299 : 0.308
    const low = s < 0 ? 3.049 : 3.032
    // Broad valley and slender ribs under the crest.
    petal([s * 0.058, 3.62, 0.297], [s * 0.219, 3.46, 0.417], [s * 0.28, 3.286, 0.45], 0.114, 0.068)
    petal([s * 0.033, 3.645, 0.322], [s * 0.182, 3.61, 0.478], [s * 0.284, 3.365, 0.456], 0.068, 0.102)
    petal([s * 0.012, 3.554, 0.487], [s * 0.201, 3.57, 0.564], [s * 0.282, 3.329, 0.533], 0.051, 0.061)
    petal([s * 0.057, 3.44, 0.46], [s * 0.25, 3.373, 0.674], [s * 0.36, 3.167, 0.506], 0.057, 0.071)
    petal([s * 0.147, 3.32, 0.49], [s * 0.333, 3.261, 0.679], [s * tip, low, 0.56], 0.057, 0.088)
    petal([s * 0.034, 3.532, 0.52], [s * 0.063, 3.389, 0.76], [s * 0.162, 3.269, 0.612], 0.066, 0.057)
    petal([s * 0.056, 3.344, 0.576], [s * 0.139, 3.265, 0.76], [s * 0.088, 3.159, 0.706], 0.061, 0.069)
    for (let j = 0; j < 4; j++) {
      const v = j / 3
      petal(
        [-0.026 * s, 3.714 - 0.247 * v, 0.336 + 0.206 * v],
        [s * (0.086 + 0.126 * v), 3.612 - 0.201 * v, 0.596 + 0.146 * v],
        [s * (0.146 + 0.143 * v), 3.47 - 0.197 * v, 0.52 + 0.099 * v],
        0.026 + 0.009 * v,
        0.043,
        s * 0.47,
      )
    }
    // Tuck the inner folds into the hollow of the two flanks.
    petal([s * 0.05, 3.565, 0.486], [s * 0.219, 3.401, 0.741], [s * 0.155, 3.262, 0.704], 0.04, 0.045, s)
    petal(
      [s * 0.04, 3.421, 0.63],
      [s * 0.128, 3.335, 0.847],
      [s * 0.208, 3.254, 0.624],
      0.039,
      0.069,
      -s * 0.81,
    )
    petal(
      [s * 0.074, 3.39, 0.623],
      [s * 0.064, 3.287, 0.83],
      [s * 0.127, 3.184, 0.698],
      0.032,
      0.051,
      s * 0.7,
    )
    petal(
      [s * 0.142, 3.43, 0.461],
      [s * 0.264, 3.365, 0.678],
      [s * 0.215, 3.237, 0.667],
      0.042,
      0.057,
      s * 0.3,
    )
    // Swept outer clusters curl back toward the shelf.
    petal([s * 0.202, 3.39, 0.533], [s * 0.313, 3.31, 0.631], [s * 0.34, 3.135, 0.508], 0.048, 0.066)
    petal(
      [s * 0.272, 3.303, 0.491],
      [s * 0.397, 3.237, 0.508],
      [s * 0.33, low + 0.071, 0.462],
      0.039,
      0.049,
      -s * 0.56,
    )
    petal(
      [s * 0.209, 3.366, 0.572],
      [s * 0.335, 3.245, 0.744],
      [s * 0.26, low + 0.062, 0.608],
      0.035,
      0.066,
      s * 0.7,
    )
    petal(
      [s * 0.237, 3.311, 0.573],
      [s * 0.354, 3.186, 0.722],
      [s * tip, low + 0.042, 0.594],
      0.031,
      0.058,
      -s * 0.84,
    )
    for (let j = 0; j < 3; j++) {
      bead(
        s * (tip + (0.006 + 0.003 * s) * j),
        low + 0.116 - (0.054 + 0.002 * s) * j,
        0.675 - 0.047 * j,
        0.034 - 0.003 * j - 0.002 * s,
        s * (0.53 + 0.38 * j) + 0.21,
      )
      bead(
        s * (0.26 + 0.003 * j),
        low + 0.154 - 0.046 * j + 0.006 * s,
        0.689 - 0.026 * j,
        0.027,
        s * (0.99 - 0.41 * j) - 0.19,
      )
    }

    bead(s * 0.104, 3.235 + 0.006 * s, 0.786, 0.028, -s * 0.51)
    bead(s * 0.101, 3.189 + 0.007 * s, 0.745, 0.026, s * 0.75)
  }
  // A47099 and the frontal Cadé print. Above the grille the field
  // rises unevenly to the right edge of the underside. Shorter petals
  // curl in around the dark eyes, longer ones overlap the rail ends.
  petal([-0.046, 2.852, 0.367], [0.04, 2.897, 0.518], [-0.038, 2.946, 0.442], 0.032, 0.026, -0.84)
  petal([-0.11, 2.948, 0.382], [-0.022, 2.958, 0.489], [0.082, 2.917, 0.405], 0.026, 0.041, 0.55)
  petal([-0.01, 2.947, 0.389], [0.054, 3.021, 0.514], [0.164, 2.977, 0.456], 0.041, 0.032, 0.92)
  for (const s of [-1, 1]) {
    const y = 2.869 - s * 0.015
    petal(
      [s * 0.155, y + 0.087, 0.364],
      [s * 0.254, y + 0.053, 0.438],
      [s * 0.188, y - 0.053, 0.397],
      0.027,
      0.034,
      0.72 * s,
    )
    petal(
      [s * 0.217, y - 0.008, 0.342],
      [s * 0.267, y - 0.06, 0.46],
      [s * 0.222, y - 0.127, 0.398],
      0.029,
      0.036,
      -s * 0.52,
    )
    petal(
      [s * 0.187, y - 0.032, 0.365],
      [s * 0.194, y - 0.106, 0.472],
      [s * 0.128, y - 0.126, 0.395],
      0.023,
      0.039,
      0.52,
    )
    petal(
      [s * 0.196, y - 0.083, 0.356],
      [s * 0.21, y - 0.152, 0.435],
      [s * 0.175, y - 0.194, 0.39],
      0.026,
      0.037,
      -0.33,
    )
    petal(
      [s * 0.031, y - 0.031, 0.369],
      [s * 0.051, y - 0.13, 0.464],
      [s * 0.147, y - 0.093, 0.425],
      0.022,
      0.038,
      0.43 * s,
    )
    petal(
      [s * 0.173, y + 0.052, 0.382],
      [s * 0.183, y + 0.128, 0.451],
      [s * 0.234, 3.015, 0.409],
      0.032,
      0.041,
      -0.69 * s,
    )
    petal(
      [s * 0.033, y + 0.046, 0.371],
      [s * 0.097, y + 0.138, 0.491],
      [s * 0.167, y + 0.047, 0.414],
      0.022,
      0.036,
      0.63,
    )
    petal(
      [s * 0.016, y - 0.045, 0.355],
      [s * 0.064, y - 0.062, 0.432],
      [s * 0.081, y - 0.022, 0.421],
      0.017,
      0.025,
      -0.71,
    )
    petal(
      [s * 0.091, y + 0.055, 0.364],
      [s * 0.159, y + 0.057, 0.454],
      [s * 0.15, y + 0.01, 0.427],
      0.017,
      0.027,
      -0.75,
    )
  }
  // A47099 and A47152S resolve two nested turns over the pier.
  // They repeat with the hanging clusters, including the last return.
  scroll(
    point,
    idx,
    [
      [50, 109],
      [33, 89],
      [10, 80],
      [-15, 87],
      [-55, 118],
      [-72, 172],
      [-55, 220],
      [-7, 243],
      [28, 232],
      [44, 207],
      [44, 180],
    ],
    16,
    23,
    0.353,
    'pier',
  )
  scroll(
    point,
    idx,
    [
      [44, 133],
      [24, 124],
      [-4, 143],
      [-16, 174],
      [-8, 202],
      [12, 212],
    ],
    8,
    12,
    0.354,
    'hook',
  )
  return ornament(pos, colors, idx)
}

function gallery(scene: T.Scene, court: T.Texture) {
  // Cadé's arcade appears at both ends of the garden. Keep the
  // openings and lighting independent. Share the costly carved profiles.
  const swags = wreaths(),
    sprays = capitals()
  const total = pomoneArcade.bays + maitriseArcade.bays
  for (const site of [pomoneArcade, maitriseArcade]) {
    const { first, bays, probe, x, datum, scale } = site
    const returned = site === pomoneArcade
    const offset = returned ? 0 : pomoneArcade.bays
    const frame = new T.Group()
    frame.position.set(x, datum, first)
    frame.scale.setScalar(scale)
    frame.rotation.y = -Math.PI / 2
    frame.name = returned ? 'Gallery' : 'Gallery · south'
    const ring = new T.InstancedMesh(
      swags,
      new T.MeshStandardMaterial({ roughness: 0.57, metalness: 0.28, vertexColors: true }),
      bays + Number(returned),
    )
    // Preserve hot ridges on exposed metal, while the darker grooves
    // and underlying wire have a softer, broader highlight.
    ring.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <metalnessmap_fragment>',
        `
      #include <metalnessmap_fragment>
      float burnish=smoothstep(.23,.6,diffuseColor.r);
      metalnessFactor=.18+.23*burnish;
      roughnessFactor=.635-.147*burnish;
    `,
      )
    }
    const glass = new T.MeshStandardMaterial({ roughness: 0.224, metalness: 0.093, color: 0x4e4b46 })
    glass.customProgramCacheKey = () => 'garden-gallery'
    glass.onBeforeCompile = (s) => {
      s.uniforms.court = { value: court }
      s.uniforms.bayStart = { value: first }
      s.uniforms.wallX = { value: x }
      s.uniforms.arcade = { value: new T.Vector2(scale, datum) }
      s.uniforms.sill = { value: returned ? 0.634 : 0.8 }
      s.uniforms.eyePoint = { value: new T.Vector2(probe[0], probe[1]) }
      s.uniforms.firstPicture = { value: offset }
      s.vertexShader =
        'varying vec3 port;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
      port=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>
    `,
        )
      s.fragmentShader =
        `varying vec3 port;
    uniform sampler2D court; uniform float bayStart, wallX, sill, firstPicture; uniform vec2 arcade, eyePoint;
    vec2 fromCourt(vec3 v){
      return vec2(-v.z/2.8,v.y)*(.5/max(.01,-v.x))+.5;
    }
    ` + s.fragmentShader
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec3 ray=transformDirectionByInverseViewMatrix(reflect(-geometryViewDir,normal),viewMatrix);
    // Back-project the reflection through the actual piers and canopy lip.
    float depth=port.x-wallX;
    float span=depth/max(.008,-ray.x);
    vec3 at=port+span*ray;
    float pitch=${pomoneArcade.pitch};
    float lateral=abs(mod(at.z-bayStart+.5*pitch,pitch)-.5*pitch);
    float footprint=clamp(.021*span+.5*fwidth(at.z),.022,.51);
    float post=arcade.x*(.355+abs(ray.z)*.315*span/depth);
    float view=smoothstep(post-footprint,post+footprint,lateral);
    view*=smoothstep(-footprint,footprint,4.19*arcade.x+arcade.y-at.y);
    view*=smoothstep(-footprint,footprint,at.y-sill);
    // First locate the coarse depth at the reflected sight line. Use it
    // for one correction into the fixed probe. Limit the range to the
    // courtyard to suppress silhouette stretch across depth discontinuities.
    float i=floor((port.z-bayStart)/pitch);
    vec3 offset=port-vec3(eyePoint,bayStart+pitch*(i+.5));
    vec3 slope=ray/max(.003,-ray.x);
    vec2 coarse=fromCourt(offset+slope*(offset.x+18.));
    i+=firstPicture;
    vec2 lo=vec2(.02,i+.045),hi=vec2(.98,i+.955);
    float field=textureLod(court,clamp(coarse+vec2(0.,i),lo,hi)/vec2(1.,${total}.),3.).a;
    float range=clamp(10.*field/max(.01,1.-field),14.,30.);
    vec2 st=fromCourt(offset+slope*(offset.x+range));
    view*=1.-smoothstep(.424,.494,max(abs(st.x-.5),abs(st.y-.5)));
    vec2 uv=clamp(st+vec2(0.,i),lo,hi)/vec2(1.,${total}.);
    vec3 returned=textureLod(court,uv,clamp(log2(max(.1,length(fwidth(st)*vec2(420.,150.)))),0.,2.)).rgb;
    // Invert the square-root encoding and allow 0.18 EV of exposure.
    returned=2.27*returned*returned;
    float F=.04+.96*pow(1.-clamp(dot(geometryViewDir,normal),0.,1.),5.);
    // Sum both surfaces of a thin sheet. The probe already contains
    // shelter and indirect light, so add it after scene occlusion.
    float film=2.*F/(1.+F);
    float mask=smoothstep(.02,.05,diffuseColor.r);
    float v=(port.y-arcade.y)/arcade.x;
    float framed=mask*smoothstep(1.378,1.406,v)*(1.-smoothstep(3.008,3.031,v));
    vec3 backing=mix(vec3(.014,.012,.011),vec3(.031,.029,.024),framed)*(1.-film);
    reflectedLight.directDiffuse*=.042+.054*framed;
    vec3 reflected=mix(vec3(.017,.015,.012),returned,view)*film;
    reflectedLight.directSpecular*=.15/(1.+reflectedLight.directSpecular*1.24);
    outgoingLight=backing+reflectedLight.directDiffuse+reflectedLight.directSpecular+reflected;
    #include <opaque_fragment>
   `,
      )
    }
    const windows = new T.InstancedMesh(new T.PlaneGeometry(1, 2.618), glass, 4 * bays)
    const m = new T.Matrix4()
    for (let i = 0; i < bays; i++) {
      ring.setMatrixAt(i, m.makeTranslation(i * pitch, 0, 0))
      for (let j = 0; j < 4; j++) {
        windows.setMatrixAt(
          4 * i + j,
          m
            .makeRotationY(0.007 * Math.cos(i * 4 + j * 1.714))
            .scale(new T.Vector3(j === 0 || j === 3 ? 1.16 : 0.56, 1, 1))
            .setPosition((i + 0.5) * pitch + [-1.2, -0.3, 0.3, 1.2][j], 2.404, -recess + 0.128),
        )
        windows.setColorAt(4 * i + j, new T.Color().setScalar(j === 1 || j === 2 ? 0.148 : 0.91))
      }
    }
    const corner = (pomoneArcade.start - first) / scale + 0.326
    const turn = (x - pomoneArcade.turn) / scale
    if (returned)
      ring.setMatrixAt(bays, m.makeRotationY(-Math.PI / 2).setPosition(corner, 0, turn - pitch))
    staticBatches()(ring)
    for (const mesh of [ring, windows]) {
      mesh.userData.customFinish = true
      mesh.receiveShadow = true
      frame.add(mesh)
    }
    const flowers = new T.InstancedMesh(sprays, ring.material, bays + 1 + Number(returned))
    for (let i = 0; i <= bays; i++) flowers.setMatrixAt(i, m.makeTranslation(i * pitch, 0, 0))
    if (returned)
      flowers.setMatrixAt(bays + 1, m.makeRotationY(-Math.PI / 2).setPosition(corner, 0, turn))
    flowers.name = frame.name + ' · carved capitals'
    staticBatches()(flowers)
    flowers.userData.customFinish = true
    flowers.castShadow = flowers.receiveShadow = true
    frame.add(flowers)
    scene.add(frame)
  }
}

// A45587S resolves the colour and size of the flower heads.
// Four curved lobes approximate each open bloom. Species remain unknown.
function corolla() {
  const bud = new T.BufferGeometry()
  const points = [0, 0, 0],
    faces: number[] = [],
    tones = [0.68, 0.41, 0.075]
  function ring(a: number, r: number, y: number, tone: number) {
    points.push(r * Math.sin(a), y, r * Math.cos(a))
    tones.push(tone, tone, tone)
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      k = i * 4 + 1,
      j = i === 3 ? 1 : k + 4
    ring(a - Math.PI / 4, 0.37, 0.06, 0.68)
    ring(a - 0.45, 1.12, 0.42, 1)
    ring(a, 1.36, 0.22, 0.94)
    ring(a + 0.45, 1.12, 0.48, 1)
    faces.push(0, k, j, k, k + 1, k + 2, k, k + 2, j, j, k + 2, k + 3)
  }
  bud.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  bud.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  bud.setIndex(faces)
  setSmoothNormals(bud)
  return bud
}

// A47152S and A47153S support broken salmon clusters. The petal count
// and shape are inferred. The central cup meets the end of each stalk.
// Neighbouring lobes overlap in plan, with one edge curled higher.
function tubBlossom() {
  const points = [0, 0, 0],
    tones = [0.65, 0.41, 0.088],
    index: number[] = []
  const step = (2 * Math.PI) / 5
  function add(a: number, r: number, lift: number, tone: number) {
    points.push(r * Math.sin(a), lift, r * Math.cos(a))
    tones.push(tone, tone, tone)
    return points.length / 3 - 1
  }
  for (let i = 0; i < 5; i++) add(step * (i - 0.5), 0.225, -0.055, 0.61)
  // A low pollen disk models a centre without inventing individual stamens.
  const crown = add(0, 0, 0.149, 0.91)
  tones.splice(-3, 3, 1.18, 1.09, 0.35)
  for (let i = 0; i < 5; i++) {
    const a = i * step,
      reach = 1.138 + 0.066 * Math.sin(1.96 * i),
      curl = 0.185 * Math.cos(1.87 * i)
    const edge = [
      i + 1,
      add(a - 0.685, 0.809, 0.344, 0.87),
      add(a - 0.38, reach * 0.994, 0.465 + curl, 0.98),
      add(a - 0.05, reach * 1.079, 0.27 + curl, 0.96),
      add(a + 0.341, reach * 0.985, 0.421 + curl, 1.09),
      add(a + 0.693, 0.816, 0.571, 1),
      ((i + 1) % 5) + 1,
    ]
    index.push(crown, edge[0], edge.at(-1)!, 0, edge.at(-1)!, edge[0])
    const [root, l, a1, centre, a2, r, foot] = edge
    index.push(root, l, a1, root, a1, centre, root, centre, foot, foot, centre, a2, foot, a2, r)
  }
  return ornament(points, tones, index)
}

// A45587S is a close June view. The three urns carry loose sprays of
// dark leaves and small pale flower heads. Slight trails over the rims
// are most legible against the largest vessel.
export function gardenFinish(
  scene: T.Scene,
  atlas: T.Texture,
  stucco: T.MeshStandardMaterial,
  court: T.Texture,
) {
  terraceLight(scene, stucco)
  gallery(scene, court)
  const spray = new T.PlaneGeometry()
  const uv = spray.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.006 + 0.485 * uv.getX(i), 0.009 + 0.481 * uv.getY(i))
  const mat = new T.MeshStandardMaterial({
    map: atlas,
    alphaTest: 0.39,
    roughness: 0.83,
    side: T.DoubleSide,
  })
  const material = new T.MeshStandardMaterial({ roughness: 0.74 })
  // Preserve the mean projected width (perimeter / pi) of the old
  // four-sided stalk with one fewer side on every garden stem.
  const radius = (4 * Math.SQRT2) / (3 * Math.sqrt(3))
  const stalk = new T.CylinderGeometry(0.7 * radius, radius, 1, 3, 1, true)
  const bud = corolla()
  const bloom = tubBlossom()
  const petals = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, side: T.DoubleSide })
  const batches = new Map<T.BufferGeometry, { m: T.Matrix4[]; c: number[] }>()
  const q = new T.Object3D()
  const color = new T.Color()
  const up = new T.Vector3(0, 1, 0)
  function add(g: T.BufferGeometry, c: number) {
    if (!batches.has(g)) batches.set(g, { m: [], c: [] })
    q.updateMatrix()
    const b = batches.get(g)!
    b.m.push(q.matrix.clone())
    b.c.push(c)
  }
  // Centre of the five opaque texels at the foot of the scanned stem.
  // Use the actual card transform so lean and roll cannot unseat the plant.
  const foot = new T.Vector3((257.5 / 1024 - 0.006) / 0.485 - 0.5, (17 / 1024 - 0.009) / 0.481 - 0.5, 0)
  const offset = new T.Vector3()
  function leaves(
    x: number,
    y: number,
    z: number,
    r: number,
    a: number,
    slope: number,
    shade: number,
    anchor: 'stem' | 'centre' = 'centre',
  ) {
    q.position.set(x, y, z)
    q.rotation.set(slope, a, 0.28 * Math.sin(a * 7), 'YXZ')
    q.scale.set(r, r * 0.92, 1)
    if (anchor === 'stem')
      q.position.sub(offset.copy(foot).multiply(q.scale).applyQuaternion(q.quaternion))
    add(spray, color.setRGB(shade * 1.25, shade, shade * 0.87).getHex())
  }
  function stem(from: T.Vector3, to: T.Vector3, r: number, tint = 0x5b6334) {
    q.position.lerpVectors(from, to, 0.5)
    q.scale.set(r, from.distanceTo(to), r)
    q.quaternion.setFromUnitVectors(up, new T.Vector3().subVectors(to, from).normalize())
    add(stalk, tint)
  }
  function flower(p: T.Vector3, w: number, a: number, tint: number) {
    q.position.copy(p)
    q.rotation.set(0.59 + 0.46 * Math.sin(3 * a), a, 0.39 * Math.cos(a), 'YXZ')
    q.scale.setScalar(w)
    add(bud, tint)
  }
  for (const z of [129.06, 133.23, 139.3]) {
    const base = new T.Vector3(44.645, 1.863, z)
    for (let j = 0; j < 26; j++) {
      const a = j * 2.4 + z,
        over = j > 17,
        r = over ? 0.266 : 0.061 + j * 0.008,
        h = over ? 0.173 : 0.462 - j * 0.014 + 0.072 * Math.cos(a * 3) + 0.038 * Math.sin(a + z),
        end = base.clone().add(new T.Vector3(r * Math.cos(a), h, r * Math.sin(a)))
      stem(base, end, 0.004)
      const tip = end
        .clone()
        .add(new T.Vector3(0.108 * Math.cos(a), over ? -0.059 : 0.089, 0.109 * Math.sin(a)))
      stem(end, tip, 0.0031)
      leaves(end.x, end.y - 0.049, end.z, 0.196, a, over ? 1.113 : 0.33, 0.406)
      leaves(tip.x, tip.y - 0.063, tip.z, 0.163, a + 1.79, 0.61, 0.685)
      if (over && Math.sin(a + z * 0.14) > -0.31) {
        const droop = tip
          .clone()
          .add(new T.Vector3(0.075 * Math.cos(a), -0.114 - 0.089 * Math.sin(3 * a), 0.075 * Math.sin(a)))
        stem(tip, droop, 0.0029)
        leaves(droop.x, droop.y + 0.038, droop.z, 0.139, a + 0.31, 0.104, 0.545)
      }
      if (j < 12 || j === 15) {
        flower(tip, 0.025, a, 0xf2e3c3)
        flower(end, 0.019, a + 0.57, 0xe0d7b7)
      }
    }
  }
  // Bare grass nearest the paving. Darker bedding and a thin pale
  // flowering strip follow the upper contour of each planted bank.
  for (const side of [-1, 1]) {
    const start = center + side * (width / 2 + 0.236),
      end = (side < 0 ? north : south) - side * 0.119
    const n = Math.ceil(Math.abs(end - start) / 0.109)
    for (let j = 0; j < n; j++) {
      const z = start + ((end - start) * (j + 0.5)) / n,
        t = j * 2.399 + side
      for (let k = 0; k < 8; k++) {
        const x = 43.112 + 0.154 * k + 0.034 * Math.sin(t * 8 + k),
          y = 0.273 + 0.418 * (x - 43.69) + 0.17,
          a = t + k * 1.61
        for (let l = 0; l < 3; l++)
          leaves(
            x + 0.051 * Math.cos(a + l),
            y + 0.04 * Math.sin(t * 2.7 + l) + 0.021,
            z + 0.052 * Math.cos(a + l * 7),
            k > 4 ? 0.337 : 0.258,
            a + l * 1.833,
            1.05 + 0.32 * Math.cos(t + k),
            k >= 6 ? 0.23 : 0.58,
          )
        if (k === 5 || k === 7) {
          const top = new T.Vector3(x, y + 0.119 + 0.034 * Math.sin(a * 3.47), z)
          stem(new T.Vector3(x, y - 0.011, z), top, 0.002)
          flower(top, 0.026, a, k === 5 ? 0x998fa2 : 0x872c1e)
          if (k === 5 || j % 2 === 0) {
            const tip = top.clone().add(new T.Vector3(0.046 * Math.sin(a), 0.032, 0.046 * Math.cos(a)))
            stem(top, tip, 0.0016)
            flower(tip, 0.019, a + 1.1, k === 5 ? 0xa69bbb : 0x712920)
          }
        }
      }
    }
  }
  // Behind both folding chairs in the October front views. The
  // clipped row rises to the upper edge of the dark salon plinth.
  for (let i = 0; i < 17; i++) {
    const a = i * 2.399,
      u = -1.312 + i * 0.137,
      v = 0.201 * Math.cos(a),
      x = pomoneReturn.x - (u + v) / Math.SQRT2,
      z = pomoneReturn.z + (u - v) / Math.SQRT2,
      height = 1.21 + 0.076 * Math.sin(a) + 0.047 * Math.cos(2.53 * a)
    const root = new T.Vector3(x, 0.343, z)
    const tip = new T.Vector3(x + 0.082 * Math.sin(a), height, z + 0.079 * Math.cos(a))
    stem(root, tip, 0.009)
    for (let j = 0; j <= 6; j++) {
      const p = root.clone().lerp(tip, 0.025 + 0.975 * (j / 6) ** 1.24)
      leaves(
        p.x,
        p.y,
        p.z,
        0.613 + 0.095 * Math.cos(a + j),
        a + j * 2.399,
        j % 2 ? 0.73 : 0.21,
        0.345 + 0.108 * Math.sin(a + j),
        'stem',
      )
    }
  }
  for (let i = 0; i < 6; i++) {
    const d = 0.534 + i * 0.194
    const x = pomoneReturn.x + (1.278 - d) / Math.SQRT2
    const z = pomoneReturn.z - (1.278 + d) / Math.SQRT2
    const top = new T.Vector3(x, 0.7 - i * 0.052, z)
    stem(new T.Vector3(x, 0.344, z), top, 0.007)
    for (let j = 0; j < 4; j++)
      leaves(x, 0.355 + ((top.y - 0.355) * j) / 3, z, 0.59, 2.399 * i + j * 1.4, j * 0.23, 0.317, 'stem')
  }
  // Left in A47152S. Two offset rows of shoots share the clipped
  // silhouette. Anchor the opaque stem texel to the actual stalk.
  for (let i = 0; i < 32; i++) {
    const a = 2.399 * i
    const u = ((i - 15.5) / 32) * (pomoneHedge.length - 0.3) + 0.051 * Math.sin(2.4 * a)
    const v = (i % 2 ? -1 : 1) * (0.166 + 0.069 * Math.cos(1.51 * a))
    const root = new T.Vector3(
      pomoneHedge.x - (u + v) / Math.SQRT2,
      pomoneHedge.rim - soilDepth - 0.003,
      pomoneHedge.z + (u - v) / Math.SQRT2,
    )
    const tip = new T.Vector3(
      root.x + 0.076 * Math.sin(a),
      1.147 + 0.023 * Math.sin(a * 3.1),
      root.z + 0.06 * Math.cos(a),
    )
    stem(root, tip, 0.011, 0x51452f)
    // Low, spreading boughs and a turned tip conceal the bare stem.
    for (const [j, height] of [0.425, 0.025, 0.115, 0.32, 0.665, 0.91, 1].entries()) {
      const p = root.clone().lerp(tip, height)
      const t =
        j === 0
          ? ((v > 0 ? -3 : 1) * Math.PI) / 4 + 0.16 * Math.sin(a)
          : a + j * 2.107 + 0.37 * Math.cos(a * 2)
      const size = j < 2 || j === 6 ? 0.65 : 0.746 + 0.045 * Math.cos(t * 1.78)
      const lean = j === 0 ? 2.17 : j < 3 ? 0.92 + 0.15 * Math.sin(t) : j % 2 ? 0.62 : 0.21
      leaves(p.x, p.y, p.z, size, t, lean, 0.31 + 0.105 * Math.sin(t * 2.57) + 0.015 * j, 'stem')
    }
  }
  // The bed nearest the low chairs has a tall uneven back row
  // and a much lower strip of pale and dark flower heads at the front.
  for (let i = 0; i < 53; i++) {
    const t = 2.399 * i,
      x = 37.36 + i * 0.111
    for (let j = 0; j < 5; j++) {
      const a = t + j * 1.257,
        dx = x + 0.096 * Math.cos(a),
        z = 128.02 + 0.266 * Math.sin(a),
        height = 1.19 + 0.157 * Math.sin(t * 3.41) + 0.086 * Math.cos(a) + 0.098 * Math.sin(t * 0.39)
      leaves(dx, height - 0.367, z, 0.742, a, 0.22, 0.484)
      leaves(dx, height - 0.124, z, 0.594, a + 0.721, 0.834, 0.703)
    }
    for (let j = 0; j < 3; j++) {
      const z = 128.84 + j * 0.157,
        y = 0.537 + 0.14 * Math.sin(t * 3 + j) + 0.063 * Math.cos(t * 0.34),
        a = t + j * 1.731
      leaves(x, y - 0.147, z, 0.428, a, 0.856, 0.655)
      const p = new T.Vector3(x, y, z)
      stem(new T.Vector3(x, 0.29, z), p, 0.003)
      flower(p, 0.034, a, (i + j) % 4 === 0 ? 0x984335 : (i + j) % 3 === 0 ? 0xd0b699 : 0xf5dfbf)
    }
  }
  // Low rough planting to the left of the apron in the June plate.
  for (let j = 0; j < 67; j++) {
    const z = 129.54 + 0.149 * j,
      t = 2.399 * j
    for (let i = 0; i < 7; i++) {
      const a = t + i * 1.23
      leaves(
        35.41 + i * 0.204 + 0.069 * Math.cos(a),
        0.123 + 0.062 * Math.sin(t * 3.237 + i),
        z + 0.051 * Math.sin(a),
        0.423 + 0.084 * Math.sin(a * 2.39),
        a,
        0.53,
        0.427,
      )
    }
  }
  // Scatter short tufts on the turf beside the single chair. Use
  // a separate seed to keep the street layout independent.
  let seed = 45587
  function scatter() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < 1280; i++) {
    const f = scatter(),
      a = 2 * Math.PI * scatter(),
      x = 36.87 + (0.62 + 0.57 * f) * scatter()
    leaves(
      x,
      0.023,
      129.53 + 9.42 * f,
      0.11 + 0.078 * scatter(),
      a,
      1.13 + 0.31 * scatter(),
      0.54 + 0.58 * scatter(),
    )
  }
  // Orient each cup along the stem and partly toward the clear side.
  // Roll and cup height vary independently of the diameter.
  const tubLight = new T.Vector3(-0.67, 0.53, -0.52)
  const borderLight = new T.Vector3(-0.55, 0.63, -0.55)
  const tubTints = [0xc4715c, 0xd09677, 0xa85847]
  const borderTints = [0xc99178, 0xb66046, 0xe5c396, 0xac5c52, 0xb58f69]
  const axis = new T.Vector3()
  function openCup(
    fork: T.Vector3,
    tip: T.Vector3,
    light: T.Vector3,
    lean: number,
    a: number,
    size: number,
    tint: number,
  ) {
    axis.subVectors(tip, fork).normalize().lerp(light, lean).normalize()
    q.position.copy(tip)
    q.quaternion.setFromUnitVectors(up, axis)
    q.rotateY(a * 2.57)
    q.scale.set(size, size * (0.97 + 0.33 * Math.sin(a * 3.8)), size * (1 + 0.077 * Math.cos(a)))
    add(bloom, tint)
  }
  // Front tubs. A47152S and A47153S agree on a sparse far cluster
  // and a broader near spray in three parts. Depth, species and head
  // counts are estimates. Work across each front edge and out toward it.
  for (const [pot, p] of pomonePots.entries()) {
    const soil = p.rim - soilDepth
    // Vary the inclination independently of the radial spread, or
    // an entire sector of foliage disappears edge-on as you pass.
    for (let i = 0; i < 72; i++) {
      const a = i * 2.399 + pot,
        r = 0.068 + 0.329 * Math.sqrt(i / 72),
        direction = a * 1.72,
        slope = 0.63 + 0.36 * Math.sin(a * 1.73),
        size = 0.343 + 0.065 * Math.sin(3 * a)
      leaves(
        p.x + r * Math.cos(a),
        soil - 0.008,
        p.z + r * Math.sin(a),
        size,
        direction,
        slope,
        0.41 + 0.08 * Math.cos(2 * a),
        'stem',
      )
    }
    const point = (s: number, d: number, h: number) =>
      new T.Vector3(p.x - (s + d) * Math.SQRT1_2, soil + h, p.z + (s - d) * Math.SQRT1_2)
    function cluster(s: number, d: number, h: number, n: number, phase: number) {
      const fork = point(s * 0.87, d - 0.046, h - 0.132)
      stem(point(s * 0.78, d - 0.062, -0.008), fork, 0.0048)
      leaves(fork.x, fork.y, fork.z, 0.165, phase, 0.98, 0.41, 'stem')
      for (let j = 0; j < n; j++) {
        const a = phase + j * 2.4
        const r = Math.sqrt(j + 0.3)
        const tip = point(
          s + 0.049 * r * Math.cos(a),
          d + 0.044 * r * Math.sin(a),
          h + 0.032 * r * Math.cos(a + 0.84),
        )
        stem(fork, tip, 0.0029)
        const leaf = fork.clone().lerp(tip, 0.35)
        leaves(leaf.x, leaf.y, leaf.z, 0.121, a, 1.13, 0.56, 'stem')
        const size = (n > 3 ? 0.03 : 0.026) + 0.004 * Math.cos(a * 3)
        openCup(fork, tip, tubLight, 0.45 + 0.18 * Math.sin(a), a, size, tubTints[j % 3])
      }
    }
    if (pot === 0) {
      cluster(-0.11, 0.15, 0.43, 3, 1.3)
      cluster(0.1, 0.19, 0.415, 1, 3.7)
    } else {
      cluster(-0.235, 0.23, 0.47, 6, 0.6)
      cluster(0.114, 0.28, 0.455, 3, 2.8)
      cluster(0.255, 0.14, 0.51, 3, 4.4)
    }
  }
  // A47152S and A47153S. A higher tuft rises to the left behind
  // the chair backs. Infer the smaller shoots between the two crests.
  const b = pomoneBorder
  const point = (s: number, v: number, h: number) =>
    new T.Vector3(b.x - (s + v) * Math.SQRT1_2, b.rim + h, b.z + (s - v) * Math.SQRT1_2)
  for (let i = 0; i < 15; i++) {
    const a = i * 2.39
    const u = 0.102 * (i - 7),
      v = 0.111 * Math.sin(a + 0.47)
    const h =
      0.34 +
      0.298 * Math.exp(-((i - 2) ** 2) / 11) +
      0.117 * Math.exp(-((i - 9) ** 2) / 6) +
      0.069 * Math.cos(a)
    const base = point(u, v, -0.013)
    const fork = point(u + 0.012 * Math.cos(a), v * 1.13, h - 0.118)
    stem(base, fork, 0.006)
    for (let j = 0; j < 14; j++) {
      const az = j * 2.4 + a,
        p = point(u + 0.054 * Math.sin(az), v + 0.059 * Math.cos(az), -0.013)
      leaves(
        p.x,
        p.y,
        p.z,
        h * (0.71 + scatter() * 0.27),
        az,
        0.3 + 0.68 * scatter(),
        0.4 + 0.27 * scatter(),
        'stem',
      )
    }
    for (let j = 0; j < 5; j++) {
      const az = j * 2.4 + a + 5,
        r = 0.036 * Math.sqrt(0.34 + j),
        tip = point(u + r * Math.cos(az), v * 1.21 + r * Math.sin(az), h + 0.035 * Math.cos(az * 3))
      stem(fork, tip, 0.0027)
      const p = fork.clone().lerp(tip, 0.21)
      leaves(p.x, p.y, p.z, 0.116, az, 0.84 + 0.5 * scatter(), 0.54, 'stem')
      openCup(fork, tip, borderLight, 0.25, az, 0.021 + 0.007 * scatter(), borderTints[(i + j) % 5])
    }
  }
  const cull = staticBatches()
  for (const [g, list] of batches) {
    const mesh = new T.InstancedMesh(
      g,
      g === spray ? mat : g === bud || g === bloom ? petals : material,
      list.m.length,
    )
    for (let i = 0; i < list.m.length; i++) {
      mesh.setMatrixAt(i, list.m[i])
      mesh.setColorAt(i, color.setHex(list.c[i]))
    }
    cull(mesh)
    mesh.name = g === bloom ? 'Pomone · tub flowers' : 'Garden'
    mesh.userData.customFinish = true
    mesh.receiveShadow = true
    mesh.castShadow = g !== bud && g !== bloom
    scene.add(mesh)
  }
}
// Isotropic skylight at a horizontal receiver under a long canopy.
// Integrating the cosine-weighted directions to the exposed half-plane
// gives (1 - u/sqrt(u²+h²))/2. Nearby piers reduce the sky view a
// little more. Direct sun and its directional shadow remain separate.
function terraceLight(scene: T.Scene, stucco: T.MeshStandardMaterial) {
  const { foot, tread, count, terrace, back } = pomoneSteps
  const landing = foot + tread * count
  const pavement = stucco.clone(),
    coat = stucco.onBeforeCompile.bind(stucco)
  pavement.customProgramCacheKey = () => 'pomone-terrace'
  pavement.onBeforeCompile = (s, r) => {
    coat(s, r)
    s.vertexShader =
      'varying vec3 terracePoint;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
   terracePoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
   #include <project_vertex>
  `,
      )
    s.fragmentShader =
      'varying vec3 terracePoint;\n' +
      s.fragmentShader.replace(
        '#include <aomap_fragment>',
        `
   #include <aomap_fragment>
   float u=terracePoint.x-float(${back});
   float clear=.5-.5*u*inversesqrt(u*u+${(4.19 * scale + datum - terrace) ** 2});
   vec2 delta=vec2(terracePoint.x-float(${x}),mod(terracePoint.z-float(${first})+${pomoneArcade.pitch / 2},${pomoneArcade.pitch})-${pomoneArcade.pitch / 2})/${scale};
   float pier=.44*.16/(dot(delta,delta)+.16);
   float wall=float(${x + (recess - 0.128) * scale})-terracePoint.x;
   float gallery=.5+.5*wall*inversesqrt(wall*wall+${(4.19 * scale + datum - terrace) ** 2});
   float post=min(min(abs(terracePoint.z-129.06),abs(terracePoint.z-133.23)),abs(terracePoint.z-139.3));
   vec2 urn=vec2(terracePoint.x-44.645,post);
   float clay=.41*.26/(dot(urn,urn)+.26);
   float approach=max(0.,42.92-terracePoint.x);
   float bed=max(0.,terracePoint.z-129.41);
   float edge=.5+.5*approach*inversesqrt(approach*approach+.133);
   float shade=clear*(1.-pier)*gallery*(1.-clay);
   if(terracePoint.y<.02)shade*=edge*(.61+.39*bed*inversesqrt(bed*bed+.86));
   reflectedLight.indirectDiffuse*=shade;
   reflectedLight.indirectSpecular*=shade;
  `,
      )
  }
  const { start, end } = pomoneArcade
  const floor = new T.InstancedMesh(new T.BoxGeometry(), pavement, 4)
  function slab(i: number, a: number, b: number, z: number, span: number) {
    floor.setMatrixAt(
      i,
      new T.Matrix4().makeScale(b - a, terrace, span).setPosition((a + b) / 2, terrace / 2, z),
    )
    floor.setColorAt(i, new T.Color(0xd3c7b3))
  }
  // Extend to the feet of the mouldings, including the returned bay.
  const edge = x - 0.4 * scale
  const toe = start + (0.326 - 0.4) * scale
  slab(0, landing, edge, (north + south) / 2, south - north)
  slab(1, edge, pomoneArcade.rear, (toe + end) / 2, end - toe)
  slab(3, pomoneArcade.rear, 68.24, (toe + first) / 2, first - toe)
  // Pale apron between the grass and stairs. Its extent on the
  // camera side is estimated where the plate cuts it off.
  const apron = new T.Matrix4().set(
    6.04,
    0,
    0,
    39.99,
    0,
    0.025,
    0,
    -0.0045,
    0,
    0,
    11.56,
    135.114,
    0,
    0,
    0,
    1,
  )
  floor.setMatrixAt(2, apron)
  floor.setColorAt(2, new T.Color(0xc9beac))
  floor.userData.customFinish = true
  // This receiver is flush with the bank. Adding it to the distant
  // shadow map too produced self-shadow bands on the upper surface.
  floor.receiveShadow = true
  scene.add(floor)
}
