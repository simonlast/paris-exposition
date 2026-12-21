import * as T from 'three'
import { atlasUV, cells, type Sprig } from './plantAtlas.ts'

// Mature trees grown offline by tools/plants/grow.mjs. Wood is a tree of
// nodes. Shoots carry the foliage at arm's length and boughs stand in for
// groups of shoots at a distance. One unit is a metre on a 12 m tree.
export type Shoot = {
  p: T.Vector3
  axis: T.Vector3
  up: T.Vector3
  size: number
  light: number
  tone: number
}
export type Tree = {
  // x, y, z, radius, light, parent
  nodes: Float32Array
  shoots: Shoot[]
  boughs: Shoot[]
  middle: number
  radius: number
  base: number
}

export async function loadTrees(url: string) {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw Error('Cannot load the trees')
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  return readTrees(await new Response(stream).arrayBuffer())
}

export function readTrees(buffer: ArrayBuffer): Tree[] {
  const words = new Float32Array(buffer)
  let i = 0
  const vector = () => new T.Vector3(words[i++], words[i++], words[i++])
  const list = (n: number): Shoot[] =>
    Array.from({ length: n }, () => ({
      p: vector(),
      axis: vector().normalize(),
      up: vector().normalize(),
      size: words[i++],
      light: words[i++],
      tone: words[i++],
    }))
  const count = words[i++]
  const trees = Array.from({ length: count }, () => {
    const [n, s, b, middle, radius, base] = words.subarray(i, (i += 6))
    const nodes = words.subarray(i, (i += 6 * n))
    return { nodes, middle, radius, base, shoots: list(s), boughs: list(b) }
  })
  if (i !== words.length) throw Error('Invalid tree file')
  return trees
}

function builder() {
  const position: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    pivot: number[] = [],
    leaf: number[] = [],
    index: number[] = []
  return {
    position,
    normal,
    uv,
    pivot,
    leaf,
    index,
    // `leaf` holds sky access, the shoot's place in a crossfade, how far
    // it swings and its colour. All four are fractions.
    finish() {
      const g = new T.BufferGeometry()
      const signed = Int8Array.from(normal, (v) => Math.round(127 * Math.max(-1, Math.min(1, v))))
      const bytes = Uint8Array.from(leaf, (v) => Math.round(255 * Math.max(0, Math.min(1, v))))
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(position), 3))
      g.setAttribute('normal', new T.BufferAttribute(signed, 4, true))
      g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2))
      if (pivot.length) g.setAttribute('pivot', new T.BufferAttribute(new Float32Array(pivot), 3))
      g.setAttribute('leaf', new T.BufferAttribute(bytes, 4, true))
      const Index = position.length / 3 > 65535 ? Uint32Array : Uint16Array
      g.setIndex(new T.BufferAttribute(new Index(index), 1))
      g.computeBoundingBox()
      g.boundingBox!.expandByScalar(0.12)
      g.boundingSphere = g.boundingBox!.getBoundingSphere(new T.Sphere())
      return g
    },
  }
}
type Builder = ReturnType<typeof builder>

const across = new T.Vector3(),
  face = new T.Vector3(),
  point = new T.Vector3(),
  bent = new T.Vector3()

// One bent card. It starts at the stem, curls away from the light and
// folds a little along its midrib, so no view shows it as a flat sheet.
function card(
  out: Builder,
  sprig: Sprig,
  root: T.Vector3,
  axis: T.Vector3,
  towards: T.Vector3,
  size: number,
  droop: number,
  fold: number,
  pivot: T.Vector3,
  data: [number, number, number, number],
  rows = 2,
) {
  across.crossVectors(axis, towards).normalize()
  face.crossVectors(across, axis).normalize()
  const start = out.position.length / 3
  const half = size / 2
  for (let j = 0; j <= rows; j++) {
    const v = j / rows
    for (const u of fold ? [-1, 0, 1] : [-1, 1]) {
      point
        .copy(root)
        .addScaledVector(axis, size * v * (1 - 0.18 * droop * v))
        .addScaledVector(across, half * u)
        .addScaledVector(face, -droop * size * v * v * 0.5 + (u ? fold * half : 0))
      bent
        .copy(face)
        .addScaledVector(axis, droop * v)
        .addScaledVector(across, -fold * u)
        .normalize()
      out.position.push(point.x, point.y, point.z)
      out.normal.push(bent.x, bent.y, bent.z, 0)
      out.uv.push(...atlasUV(sprig, u, v))
      out.pivot.push(pivot.x, pivot.y, pivot.z)
      out.leaf.push(data[0], data[1], data[2] * (0.25 + 0.75 * v), data[3])
    }
  }
  const n = fold ? 3 : 2
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n - 1; i++) {
      const a = start + j * n + i
      out.index.push(a, a + 1, a + n, a + n, a + 1, a + n + 1)
    }
}

const names = [
  { leaf: 'chestnutLeaf', twigs: ['chestnutTwig0', 'chestnutTwig1'], bough: 'chestnutBough' },
  { leaf: 'elmLeaf', twigs: ['elmTwig0', 'elmTwig1'], bough: 'elmBough' },
] as const
// Spread crossfade order so neighbouring shoots do not turn over together.
const order = (i: number) => 0.1 + 0.8 * ((i * 0.61803398875) % 1)

export type LeafDetail = 'twigs' | 'boughs' | 'shade' | 'belt'
export function foliageGeometry(tree: Tree, species: number, detail: LeafDetail) {
  const { twigs, bough } = names[species]
  const out = builder()
  const root = new T.Vector3(),
    dir = new T.Vector3(),
    side = new T.Vector3(),
    normal = new T.Vector3()
  if (detail === 'boughs' || detail === 'belt') {
    // A belt of trees across the river gets fewer, larger sheets.
    const every = detail === 'belt' ? 5 : 1
    for (const [i, s] of tree.boughs.entries()) {
      if (i % every) continue
      const size = (every > 1 ? 3 : 1.62) * s.size
      const data: [number, number, number, number] = [s.light, order(i), 0.7, s.tone]
      // Two crossing sheets, both rooted inside the crown.
      side.crossVectors(s.axis, s.up).normalize()
      for (const [k, turn] of [0.35, -1.05].entries()) {
        dir.copy(s.axis).addScaledVector(side, k ? 0.3 : -0.2).normalize()
        normal.copy(s.up).applyAxisAngle(s.axis, turn)
        root.copy(s.p).addScaledVector(dir, -0.5 * size)
        card(out, bough, root, dir, normal, size, 0.35, 0, s.p, data, 1)
      }
    }
    return out.finish()
  }
  for (const [i, s] of tree.shoots.entries()) {
    // The sun's map sees two shoots in three, a sheet each. The gaps left
    // between them become the flecks of light on the ground.
    if (detail === 'shade' && i % 3 === 2) continue
    const data: [number, number, number, number] = [s.light, order(i), 1, s.tone]
    root.copy(s.p).addScaledVector(s.axis, -0.36)
    side.crossVectors(s.axis, s.up).normalize()
    const size = 0.94 * s.size
    card(out, twigs[i % 2], root, s.axis, s.up, size, 0.4, 0, s.p, data, detail === 'shade' ? 1 : 2)
    if (detail === 'shade') continue
    normal.copy(s.up).applyAxisAngle(s.axis, 1.35)
    dir.copy(s.axis).addScaledVector(s.up, 0.25).normalize()
    card(out, twigs[1 - (i % 2)], root, dir, normal, size * 0.92, 0.3, 0, s.p, data, 1)
  }
  return out.finish()
}

// Within arm's reach every leaf is modelled. All shoots of a species share
// one spray of leaves along z, with the light from +y. A texture holds the
// place of each shoot, so a form costs kilobytes and not megabytes.
export function sprayGeometry(species: number) {
  const { leaf } = names[species]
  const out = builder()
  const none = new T.Vector3()
  const n = 11
  const span = cells[leaf].size * (species ? 0.95 : 1)
  for (let j = 0; j < n; j++) {
    const t = (j + 0.5) / n
    const a = j * 2.4
    const spread = 1.15 - 0.75 * t
    const seat = new T.Vector3(0, 0, -0.36 + (0.08 + 0.62 * t) * 0.72)
    const dir = new T.Vector3(Math.cos(a) * spread, Math.sin(a) * spread * 0.45, 0.55 + 0.5 * t).normalize()
    // Blades turn towards the light and hang a little at their tips.
    const normal = new T.Vector3(0.45 * Math.sin(a * 1.7), 1.35, 0)
    card(out, leaf, seat, dir, normal, span * (0.86 + 0.24 * Math.sin(a * 3.1) ** 2), 0.55, 0.16, none, [0.8 + 0.2 * t, 0, 1, 0], 1)
  }
  return out.finish()
}

// Frame of the spray around one shoot. A small roll varies the repeats.
export function shootFrame({ p, axis, up, size }: Shoot, i: number) {
  const side = new T.Vector3().crossVectors(up, axis).normalize()
  const top = new T.Vector3().crossVectors(axis, side)
  const roll = 0.4 * Math.sin(i * 2.4)
  side.applyAxisAngle(axis, roll)
  top.applyAxisAngle(axis, roll)
  return new T.Matrix4().makeBasis(side, top, axis).scale(new T.Vector3(size, size, size)).setPosition(p)
}

// Four texels to a shoot. Three rows of its frame, then sky access, place in
// the crossfade and tone.
export function shootTexture({ shoots }: Tree) {
  const data = new Float32Array(16 * shoots.length)
  for (const [i, s] of shoots.entries()) {
    const e = shootFrame(s, i).elements
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) data[16 * i + 4 * r + c] = e[4 * c + r]
    data.set([s.light, order(i), s.tone], 16 * i + 12)
  }
  const map = new T.DataTexture(data, 4, shoots.length, T.RGBAFormat, T.FloatType)
  map.needsUpdate = true
  return map
}

// Continuous tubes, one per limb. A fork starts inside its parent.
// `skip` keeps one ring in so many along straight distant limbs.
export function woodGeometry(tree: Tree, least: number, coarse = false, skip = coarse ? 3 : 1) {
  const { nodes } = tree
  const count = nodes.length / 6
  const at = (i: number) => new T.Vector3(nodes[6 * i], nodes[6 * i + 1], nodes[6 * i + 2])
  const children: number[][] = Array.from({ length: count }, () => [])
  for (let i = 0; i < count; i++) if (nodes[6 * i + 5] >= 0) children[nodes[6 * i + 5]].push(i)
  const out = builder()
  const starts: [number, number][] = [[-1, 0]]
  while (starts.length) {
    const [from, first] = starts.pop()!
    const chain = from < 0 ? [] : [from]
    let i = first
    for (;;) {
      chain.push(i)
      const next = children[i].filter((c) => nodes[6 * c + 3] >= least)
      if (!next.length) break
      next.sort((a, b) => nodes[6 * b + 3] - nodes[6 * a + 3])
      for (const c of next.slice(1)) starts.push([i, c])
      i = next[0]
    }
    if (chain.length < 2) continue
    const thick = nodes[6 * first + 3]
    const sides = coarse
      ? thick > 0.12 ? 7 : 3
      : thick > 0.15 ? 18 : thick > 0.07 ? 9 : thick > 0.03 ? 6 : 4
    const path = chain.filter((_, j) => j % skip === 0 || j === chain.length - 1)
    const points = path.map(at)
    const tangent = new T.Vector3(),
      right = new T.Vector3(1, 0, 0),
      turn = new T.Quaternion(),
      last = new T.Vector3(0, 1, 0)
    tangent.subVectors(points[1], points[0]).normalize()
    turn.setFromUnitVectors(last, tangent)
    right.applyQuaternion(turn)
    last.copy(tangent)
    // Whole repeats around the limb keep the bark at a constant scale.
    const repeats = Math.max(1, Math.round((2 * Math.PI * thick) / 0.95))
    const scale = repeats / (2 * Math.PI * thick)
    let along = first * 0.37
    const row = out.position.length / 3
    for (const [j, p] of points.entries()) {
      if (j) along += p.distanceTo(points[j - 1])
      tangent.subVectors(points[Math.min(j + 1, points.length - 1)], points[Math.max(0, j - 1)]).normalize()
      turn.setFromUnitVectors(last, tangent)
      right.applyQuaternion(turn)
      last.copy(tangent)
      across.crossVectors(tangent, right).normalize()
      const node = path[j]
      const fork = from >= 0 && j === 0
      const end = j === points.length - 1
      let r = fork ? Math.min(nodes[6 * node + 3] * 0.8, thick * 1.35) : nodes[6 * node + 3]
      if (end) r *= 0.4
      for (let k = 0; k <= sides; k++) {
        const a = (2 * Math.PI * (k % sides)) / sides
        // Buttressed foot and shallow flutes on the oldest wood.
        const old = T.MathUtils.smoothstep(thick, 0.12, 0.25)
        const foot = from < 0 ? Math.exp(-Math.max(0, p.y) * 2.6) : 0
        const flute =
          1 +
          old * (0.035 * Math.sin(3 * a + p.y * 0.7) + 0.022 * Math.sin(5 * a - p.y * 1.3)) +
          foot * 0.16 * Math.sin(5 * a + 1.2)
        point.copy(right).multiplyScalar(Math.cos(a)).addScaledVector(across, Math.sin(a))
        out.position.push(p.x + point.x * r * flute, p.y + point.y * r * flute, p.z + point.z * r * flute)
        out.normal.push(point.x, point.y, point.z, 0)
        out.uv.push((k / sides) * repeats, along * scale)
        const light = nodes[6 * node + 4] * (p.y < 0.35 ? 0.55 + 1.3 * Math.max(0, p.y) : 1)
        out.leaf.push(light, 0, T.MathUtils.clamp((0.05 - r) * 8, 0, 0.3), thick > 0.05 ? 1 : 0.4)
        if (j && k) {
          const q = row + j * (sides + 1) + k
          out.index.push(q - sides - 2, q - sides - 1, q - 1, q - sides - 1, q, q - 1)
        }
      }
    }
  }
  return out.finish()
}
