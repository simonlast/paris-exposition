import * as T from 'three'
import { closeCity } from '../kit/kit.ts'
import { pairs, sprigged } from './sprigs.ts'
import { Kind } from './weave.ts'

// The leaves of shrubs that hang within arm's reach of the visitor. A shrub up
// close has some 26 vertices to a leaf, set down by `curved` in weave.ts. Here
// they serve as the frame of a smooth blade: rounded between its corners,
// swollen beside the midrib, rippled along the rim and now and then bitten.
// A sprig of a conifer has 25 vertices there and gets forty single needles.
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
export function leavesOf(g: T.BufferGeometry, needled = false): Leaves {
  const known = found.get(g)
  if (known) return known
  const { data, seat } = g.attributes
  const first: number[] = [],
    root: number[] = []
  const kind = (i: number) => Math.floor(data.getZ(i) * 7.97 + 0.5)
  // What never sways only backs the gaps. Wood has no rank.
  const backs = (i: number) => !data.getY(i)
  for (let i = 0; i < data.count;) {
    if ((needled ? !seat.getW(i) : kind(i) !== Kind.leaf) || seat.getW(i) < 0 || backs(i)) {
      i++
      continue
    }
    first.push(i)
    for (const v of [seat.getX(i), seat.getY(i), seat.getZ(i)]) root.push(6.5534 * v)
    i += needled ? sprigged : framed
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

export type Plant = {
  shape: T.BufferGeometry
  matrix: Float32Array
  at: number
  shade: number
  needled?: boolean
}
const needles = 40
export class NearLeaves {
  mesh: T.InstancedMesh
  // Which leaf each place in the mesh holds.
  held = new Map<string, number>()
  // The places that hold needles, whose corners join up in their own way.
  sprigs = new Uint8Array(most)
  free = Array.from({ length: most }, (_, i) => most - 1 - i)
  private sheet: number[] = []
  private tuft: number[] = []
  constructor(scene: T.Scene, material: T.Material) {
    const g = new T.BufferGeometry()
    const add = (name: string, a: T.BufferAttribute) =>
      g.setAttribute(name, a.setUsage(T.DynamicDrawUsage))
    add('position', new T.Float32BufferAttribute(3 * most * size, 3))
    add('normal', new T.BufferAttribute(new Int8Array(4 * most * size), 4, true))
    add('tone', new T.BufferAttribute(new Uint8Array(4 * most * size), 4, true))
    add('data', new T.BufferAttribute(new Uint8Array(4 * most * size), 4, true))
    add('seat', new T.BufferAttribute(new Int16Array(4 * most * size), 4, true))
    g.setAttribute('dim', new T.InstancedBufferAttribute(new Uint8Array(4), 4, true))
    const index: number[] = []
    const n = across.length
    for (let i = 0; i + 1 < rows; i++)
      for (let j = 0; j + 1 < n; j++) {
        const a = i * n + j
        this.sheet.push(a, a + 1, a + n + 1, a, a + n + 1, a + n)
      }
    for (let k = 0; k < needles; k++) this.tuft.push(3 * k, 3 * k + 1, 3 * k + 2)
    for (let a = 3 * needles; a + 3 < size; a += 2) this.tuft.push(a, a + 1, a + 3, a, a + 3, a + 2)
    while (this.tuft.length < this.sheet.length) this.tuft.push(0)
    for (let k = 0; k < most; k++) for (const i of this.sheet) index.push(k * size + i)
    g.setIndex(index)
    g.index!.setUsage(T.DynamicDrawUsage)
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
  // `plants` are those near enough to have full leaves. Makes at most `atOnce` leaves that are not
  // there yet, the nearest first. The shrubs show all others themselves, so nothing is missing.
  // Returns whether some are left for the next picture.
  sort(eye: T.Vector3, plants: Plant[], atOnce = Infinity) {
    const near: { key: string; plant: Plant; first: number; d: number }[] = []
    for (const plant of plants) {
      const { first, root } = leavesOf(plant.shape, plant.needled)
      const m = plant.matrix,
        o = 16 * plant.at
      for (let i = 0; i < first.length; i++) {
        const [x, y, z] = [root[3 * i], root[3 * i + 1], root[3 * i + 2]]
        const wx = m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12],
          wy = m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13],
          wz = m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14]
        const d = Math.hypot(wx - eye.x, wy - eye.y, wz - eye.z)
        if (d < arm)
          near.push({ key: `${m[o + 12]},${m[o + 14]},${first[i]}`, plant, first: first[i], d })
      }
    }
    let reach = arm
    if (near.length > most) {
      near.sort((a, b) => a.d - b.d)
      reach = (near[most - 1].d + near[most].d) / 2
      near.length = most
    }
    let more = false
    if (near.reduce((n, { key }) => n + Number(!this.held.has(key)), 0) > atOnce) {
      near.sort((a, b) => a.d - b.d)
      let made = 0
      const first = near.findIndex(({ key }) => !this.held.has(key) && ++made > atOnce)
      reach = (near[first - 1].d + near[first].d) / 2
      near.length = first
      more = true
    }
    reached.value.set(eye.x, eye.y, eye.z, near.length ? reach : 0)
    const wanted = new Set(near.map(({ key }) => key))
    const { attributes } = this.mesh.geometry
    const changed: number[] = []
    for (const [key, place] of this.held)
      if (!wanted.has(key)) {
        // A leaf that has gone is folded into a point.
        ;(attributes.position.array as Float32Array).fill(0, 3 * size * place, 3 * size * (place + 1))
        this.free.push(place)
        this.held.delete(key)
        changed.push(place)
      }
    for (const { key, plant, first } of near) {
      if (this.held.has(key)) continue
      const place = this.free.pop()!
      this.held.set(key, place)
      if (this.sprigs[place] !== Number(!!plant.needled)) {
        this.sprigs[place] = Number(!!plant.needled)
        const { index } = this.mesh.geometry
        ;(plant.needled ? this.tuft : this.sheet).forEach(
          (i, k) => (index!.array[place * this.sheet.length + k] = place * size + i),
        )
        index!.needsUpdate = true
      }
      if (plant.needled) this.sprig(place, plant, first)
      else this.blade(place, plant, first)
      changed.push(place)
    }
    if (changed.length)
      for (const name of ['position', 'normal', 'tone', 'data', 'seat']) {
        const attribute = attributes[name] as T.BufferAttribute
        const n = size * attribute.itemSize
        for (const place of changed) attribute.addUpdateRange(n * place, n)
        attribute.needsUpdate = true
      }
    this.mesh.visible = near.length > 0
    return more
  }
  // Needles stand all round the twig, as much of them as the plain sprig has.
  sprig(place: number, { shape, matrix: m, at }: Plant, first: number) {
    const from = shape.attributes,
      to = this.mesh.geometry.attributes
    const o = 16 * at,
      base = place * size,
      seed = first * 0.37 + m[o + 12] * 7.1 + m[o + 14] * 3.3
    const e = new T.Matrix4().fromArray(m, o)
    const corner = (i: number) =>
      new T.Vector3().fromBufferAttribute(from.position as T.BufferAttribute, first + i).applyMatrix4(e)
    const feet = Array.from({ length: pairs + 1 }, (_, i) => corner(i)),
      tips = Array.from({ length: 2 * pairs }, (_, i) => corner(pairs + 1 + i))
    const face = new T.Vector3()
      .fromBufferAttribute(from.normal as T.BufferAttribute, first + 4)
      .transformDirection(e)
    const v = m[o + 12] * 3.71 + m[o + 14] * 7.13,
      vigour = v - Math.floor(v)
    const strong = [0.86 + 0.3 * vigour, 0.9 + 0.2 * vigour, 0.92 + 0.12 * vigour]
    const put = (
      k: number,
      p: T.Vector3,
      normal: T.Vector3,
      like: number,
      light: number,
      tint?: number[],
    ) => {
      p.toArray(to.position.array, 3 * (base + k))
      to.normal.array.set([127 * normal.x, 127 * normal.y, 127 * normal.z, 0], 4 * (base + k))
      const tone = [0, 1, 2].map((c) =>
        Math.min(
          255,
          255 *
            (tint ? tint[c] : from.tone.getComponent(first + like, c)) *
            Math.sqrt(strong[c] * light),
        ),
      )
      to.tone.array.set([...tone, 191], 4 * (base + k))
      to.data.array.set(
        [0, 1, 2, 3].map((c) => Math.round(255 * from.data.getComponent(first + like, c))),
        4 * (base + k),
      )
    }
    let area = 0
    for (let i = 0; i < 2 * pairs; i++) {
      const row = i >> 1
      area += 0.5 * feet[row + 1].clone().sub(feet[row]).cross(tips[i].clone().sub(feet[row])).length()
    }
    const made = Array.from({ length: needles }, (_, k) => {
      const t = ((k + 0.5) / needles) * pairs,
        row = Math.min(pairs - 1, Math.floor(t))
      const foot = feet[row].clone().lerp(feet[row + 1], t - row)
      const middle = feet[row]
        .clone()
        .add(feet[row + 1])
        .multiplyScalar(0.5)
      const out = tips[2 * row + (k % 2)].clone().sub(middle)
      const long = out.length()
      out
        .addScaledVector(face, long * (1.5 * own(seed, k) - 0.55))
        .setLength(long * (1.05 + 0.4 * own(seed, k + 50)))
      return { foot, out, like: pairs + 1 + 2 * row + (k % 2), row }
    })
    // The twig takes a small part of the area.
    const twig = 0.03 * feet[0].distanceTo(feet[pairs])
    const wide = (0.89 * area * 2) / made.reduce((s, { out }) => s + out.length(), 0)
    made.forEach(({ foot, out, like, row }, k) => {
      const across = out.clone().cross(face).normalize()
      const normal = across.clone().cross(out).normalize()
      if (normal.dot(face) < 0) normal.negate()
      const light = 0.8 + 0.45 * own(seed, k + 100)
      put(3 * k, foot.clone().addScaledVector(across, -0.5 * wide), normal, row, light)
      put(3 * k + 1, foot.clone().addScaledVector(across, 0.5 * wide), normal, row, light)
      put(3 * k + 2, foot.clone().add(out), normal, like, light)
    })
    const rungs = Math.floor((size - 3 * needles) / 2)
    for (let i = 0; i < rungs; i++) {
      const t = (i / (rungs - 1)) * pairs,
        row = Math.min(pairs - 1, Math.floor(t))
      const p = feet[row].clone().lerp(feet[row + 1], t - row)
      const across = feet[row + 1].clone().sub(feet[row]).cross(face).normalize()
      for (const hand of [0, 1])
        put(
          3 * needles + 2 * i + hand,
          p.clone().addScaledVector(across, (hand - 0.5) * twig * (1 - (0.6 * i) / rungs)),
          face,
          row,
          1,
          [0.36, 0.3, 0.2],
        )
    }
  }
  blade(place: number, { shape, matrix: m, at, shade }: Plant, first: number) {
    const from = shape.attributes,
      to = this.mesh.geometry.attributes
    const o = 16 * at
    const seed = first * 0.37 + m[o + 12] * 7.1 + m[o + 14] * 3.3
    // The frame in the world: the root, rows of rim, midrib and rim, the tip.
    const frame = (row: number, col: number) =>
      first + (row <= 0 ? 0 : row > spans ? framed - 1 : 1 + 3 * (row - 1) + col)
    const place3 = (i: number): [number, number, number] => {
      const [x, y, z] = [from.position.getX(i), from.position.getY(i), from.position.getZ(i)]
      return [0, 1, 2].map(
        (k) => m[o + k] * x + m[o + 4 + k] * y + m[o + 8 + k] * z + m[o + 12 + k],
      ) as [number, number, number]
    }
    const lines = [0, 1, 2].map((col) =>
      Array.from({ length: spans + 2 }, (_, row) => place3(frame(row, col))),
    )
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
        return [0, 1, 2].map((k) =>
          curve(get(row - 1)[k], get(row)[k], get(row + 1)[k], get(row + 2)[k], half / 2),
        )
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
        const lift =
          wide * (0.5 * q * (1 - q) + deep * q * q * Math.sin((waves * i) / rows + phase + 2.4 * col))
        grid.push([...[0, 1, 2].map((k) => mid[k] + side[k] * reach), lift])
      }
    }
    // Which way the frame faces.
    const face = [0, 1, 2].map((k) => {
      const i = frame(4, 1)
      return (
        m[o + k] * from.normal.getX(i) +
        m[o + 4 + k] * from.normal.getY(i) +
        m[o + 8 + k] * from.normal.getZ(i)
      )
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
        const tone = [0, 1, 2].map((k) =>
          Math.min(255, mean('tone', k) * Math.sqrt(strong[k] * (q === 1 ? 1.15 : 1))),
        )
        to.tone.array.set([...tone, 127.5 + 127.5 * across[j]], 4 * at)
        to.data.array.set(
          [mean('data', 0) * (1 - 0.8 * shade), mean('data', 1), 0, mean('data', 3)],
          4 * at,
        )
      }
  }
}
