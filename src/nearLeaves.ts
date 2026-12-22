import * as T from 'three'
import { closeCity } from './kit.ts'
import { Kind } from './weave.ts'

// The leaves of shrubs that hang within arm's reach of the visitor. A shrub up
// close has some 26 vertices to a leaf, set down by `curved` in weave.ts. Here
// they serve as the frame of a smooth blade: rounded between its corners,
// swollen beside the midrib, rippled along the rim and now and then bitten.
// Only the nearest few hundred are kept, in one mesh, and the shrub leaves the
// same ones out by the same rule, so that none is drawn twice or missed.
export const framed = 26
const spans = 8,
  most = 900,
  arm = 1.7
const rows = 2 * (spans + 1) + 1,
  across = [-1, -0.72, -0.36, 0, 0.36, 0.72, 1],
  size = rows * across.length
// The eye the list was made for, and how far it reaches from there.
export const reached = { value: new T.Vector4(0, -1000, 0, 0) }

type Leaves = { first: Uint32Array; root: Float32Array }
const found = new WeakMap<T.BufferGeometry, Leaves>()
// Where the leaves of a mesh begin, with their roots.
export function leavesOf(g: T.BufferGeometry): Leaves {
  const known = found.get(g)
  if (known) return known
  const { data, seat } = g.attributes
  const first: number[] = [],
    root: number[] = []
  const kind = (i: number) => Math.floor(data.getZ(i) * 7.97 + 0.5)
  // What never sways only backs the gaps.
  const backs = (i: number) => !data.getY(i)
  for (let i = 0; i < data.count; ) {
    if (kind(i) !== Kind.leaf || seat.getW(i) < 0 || backs(i)) {
      i++
      continue
    }
    first.push(i)
    for (const v of [seat.getX(i), seat.getY(i), seat.getZ(i)]) root.push(6.5534 * v)
    i += framed
  }
  const leaves = { first: Uint32Array.from(first), root: Float32Array.from(root) }
  found.set(g, leaves)
  return leaves
}

const own = (seed: number, k: number) => {
  const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453
  return v - Math.floor(v)
}
const curve = (a: number, b: number, c: number, d: number, t: number) =>
  t ? 0.5625 * (b + c) - 0.0625 * (a + d) : b

export type Plant = { shape: T.BufferGeometry; matrix: Float32Array; at: number; shade: number }
export class NearLeaves {
  mesh: T.InstancedMesh
  // Which leaf each place in the mesh holds.
  held = new Map<string, number>()
  free = Array.from({ length: most }, (_, i) => most - 1 - i)
  constructor(scene: T.Scene, material: T.Material) {
    const g = new T.BufferGeometry()
    const add = (name: string, a: T.BufferAttribute) => g.setAttribute(name, a.setUsage(T.DynamicDrawUsage))
    add('position', new T.Float32BufferAttribute(3 * most * size, 3))
    add('normal', new T.BufferAttribute(new Int8Array(4 * most * size), 4, true))
    add('tone', new T.BufferAttribute(new Uint8Array(4 * most * size), 4, true))
    add('data', new T.BufferAttribute(new Uint8Array(4 * most * size), 4, true))
    add('seat', new T.BufferAttribute(new Int16Array(4 * most * size), 4, true))
    g.setAttribute('dim', new T.InstancedBufferAttribute(new Uint8Array(4), 4, true))
    const index: number[] = []
    const n = across.length
    for (let k = 0; k < most; k++)
      for (let i = 0; i + 1 < rows; i++)
        for (let j = 0; j + 1 < n; j++) {
          const a = k * size + i * n + j
          index.push(a, a + 1, a + n + 1, a, a + n + 1, a + n)
        }
    g.setIndex(index)
    this.mesh = new T.InstancedMesh(g, material, 1)
    this.mesh.setMatrixAt(0, new T.Matrix4())
    this.mesh.setColorAt(0, new T.Color(1, 1, 1))
    this.mesh.frustumCulled = false
    this.mesh.receiveShadow = true
    this.mesh.userData.customFinish = true
    this.mesh.layers.set(closeCity)
    this.mesh.name = 'Bedding · within reach'
    this.mesh.visible = false
    scene.add(this.mesh)
  }
  // `plants` are those near enough to have full leaves.
  sort(eye: T.Vector3, plants: Plant[]) {
    const near: { key: string; plant: Plant; first: number; d: number }[] = []
    for (const plant of plants) {
      const { first, root } = leavesOf(plant.shape)
      const m = plant.matrix,
        o = 16 * plant.at
      for (let i = 0; i < first.length; i++) {
        const [x, y, z] = [root[3 * i], root[3 * i + 1], root[3 * i + 2]]
        const wx = m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12],
          wy = m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13],
          wz = m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14]
        const d = Math.hypot(wx - eye.x, wy - eye.y, wz - eye.z)
        if (d < arm) near.push({ key: `${m[o + 12]},${m[o + 14]},${first[i]}`, plant, first: first[i], d })
      }
    }
    let reach = arm
    if (near.length > most) {
      near.sort((a, b) => a.d - b.d)
      reach = (near[most - 1].d + near[most].d) / 2
      near.length = most
    }
    reached.value.set(eye.x, eye.y, eye.z, near.length ? reach : 0)
    const wanted = new Set(near.map(({ key }) => key))
    const { attributes } = this.mesh.geometry
    let changed = false
    for (const [key, place] of this.held)
      if (!wanted.has(key)) {
        // A leaf that has gone is folded into a point.
        ;(attributes.position.array as Float32Array).fill(0, 3 * size * place, 3 * size * (place + 1))
        this.free.push(place)
        this.held.delete(key)
        changed = true
      }
    for (const { key, plant, first } of near) {
      if (this.held.has(key)) continue
      const place = this.free.pop()!
      this.held.set(key, place)
      this.blade(place, plant, first)
      changed = true
    }
    if (changed)
      for (const name of ['position', 'normal', 'tone', 'data', 'seat']) attributes[name].needsUpdate = true
    this.mesh.visible = near.length > 0
  }
  blade(place: number, { shape, matrix: m, at, shade }: Plant, first: number) {
    const from = shape.attributes,
      to = this.mesh.geometry.attributes
    const o = 16 * at
    const seed = first * 0.37 + m[o + 12] * 7.1 + m[o + 14] * 3.3
    // The frame in the world: the root, rows of rim, midrib and rim, the tip.
    const frame = (row: number, col: number) => first + (row <= 0 ? 0 : row > spans ? framed - 1 : 1 + 3 * (row - 1) + col)
    const place3 = (i: number): [number, number, number] => {
      const [x, y, z] = [from.position.getX(i), from.position.getY(i), from.position.getZ(i)]
      return [0, 1, 2].map((k) => m[o + k] * x + m[o + 4 + k] * y + m[o + 8 + k] * z + m[o + 12 + k]) as [number, number, number]
    }
    const lines = [0, 1, 2].map((col) => Array.from({ length: spans + 2 }, (_, row) => place3(frame(row, col))))
    // Plants differ in vigour, by where they stand, as in the shader.
    const v = m[o + 12] * 3.71 + m[o + 14] * 7.13,
      vigour = v - Math.floor(v)
    const strong = [0.86 + 0.3 * vigour, 0.9 + 0.2 * vigour, 0.92 + 0.12 * vigour]
    const n = across.length
    const grid: number[][] = []
    const bitten = own(seed, 1) < 0.14 ? 4 + Math.floor(9 * own(seed, 2)) : -9,
      hand = own(seed, 3) < 0.5 ? 0 : 2
    const phase = 6.28 * own(seed, 4),
      waves = 9 + 7 * own(seed, 5),
      deep = 0.03 + 0.09 * own(seed, 6)
    for (let i = 0; i < rows; i++) {
      const row = i >> 1,
        half = i % 2
      const on = lines.map((line) => {
        const get = (r: number) => line[Math.min(spans + 1, Math.max(0, r))]
        return [0, 1, 2].map((k) => curve(get(row - 1)[k], get(row)[k], get(row + 1)[k], get(row + 2)[k], half / 2))
      })
      const mid = on[1]
      for (const x of across) {
        const col = x < 0 ? 0 : 2,
          q = Math.abs(x)
        const side = [0, 1, 2].map((k) => on[col][k] - mid[k])
        const wide = Math.hypot(...side)
        // The half swells beside the midrib, and its rim ripples.
        const gone = col === hand && Math.abs(i - bitten) < 2 ? (i === bitten ? 0.45 : 0.24) : 0
        const reach = q * (1 - gone * q * q)
        const lift = wide * (0.5 * q * (1 - q) + deep * q * q * Math.sin((waves * i) / rows + phase + 2.4 * col))
        grid.push([...[0, 1, 2].map((k) => mid[k] + side[k] * reach), lift])
      }
    }
    // Which way the frame faces.
    const face = [0, 1, 2].map((k) => {
      const i = frame(4, 1)
      return m[o + k] * from.normal.getX(i) + m[o + 4 + k] * from.normal.getY(i) + m[o + 8 + k] * from.normal.getZ(i)
    })
    const length = Math.hypot(...face)
    for (const p of grid) for (let k = 0; k < 3; k++) p[k] += (face[k] / length) * p[3]
    const base = place * size
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < n; j++) {
        const p = grid[i * n + j]
        const a = grid[Math.max(0, i - 1) * n + j],
          b = grid[Math.min(rows - 1, i + 1) * n + j]
        // At the root and the tip the row is a point: take its neighbour's.
        const r = Math.min(rows - 2, Math.max(1, i)) * n
        const c = grid[r + Math.max(0, j - 1)],
          d = grid[r + Math.min(n - 1, j + 1)]
        const u = [0, 1, 2].map((k) => b[k] - a[k]),
          w = [0, 1, 2].map((k) => d[k] - c[k])
        const normal = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]
        const flip = normal[0] * face[0] + normal[1] * face[1] + normal[2] * face[2] < 0 ? -1 : 1
        const l = (flip * 127) / (Math.hypot(...normal) || 1)
        const at = base + i * n + j
        to.position.array.set(p.slice(0, 3), 3 * at)
        to.normal.array.set([normal[0] * l, normal[1] * l, normal[2] * l, 0], 4 * at)
        const q = Math.abs(across[j]),
          col = across[j] < 0 ? 0 : 2
        const f = [frame(i >> 1, q > 0.5 ? col : 1), frame((i + 1) >> 1, q > 0.5 ? col : 1)]
        const mean = (attribute: string, k: number) =>
          127.5 * (from[attribute].getComponent(f[0], k) + from[attribute].getComponent(f[1], k))
        // The rim is thin and a little paler.
        const tone = [0, 1, 2].map((k) => Math.min(255, mean('tone', k) * Math.sqrt(strong[k] * (q === 1 ? 1.15 : 1))))
        to.tone.array.set([...tone, 127.5 + 127.5 * across[j]], 4 * at)
        to.data.array.set([mean('data', 0) * (1 - 0.8 * shade), mean('data', 1), 0, mean('data', 3)], 4 * at)
      }
  }
}
