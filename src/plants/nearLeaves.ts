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

// Leaves that follow each other hang near each other, so they are passed over a bunch at a time.
// `balls` holds the middle and the reach of each bunch.
const bunch = 32
type Leaves = { first: Uint32Array; root: Float32Array; balls: Float32Array }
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
  const balls: number[] = []
  for (let from = 0; from < root.length; from += 3 * bunch) {
    const some = root.slice(from, from + 3 * bunch)
    const middle = [0, 1, 2].map((k) => {
      const along = some.filter((_, i) => i % 3 === k)
      return (Math.min(...along) + Math.max(...along)) / 2
    })
    let reach = 0
    for (let i = 0; i < some.length; i += 3)
      reach = Math.max(
        reach,
        Math.hypot(some[i] - middle[0], some[i + 1] - middle[1], some[i + 2] - middle[2]),
      )
    balls.push(...middle, reach)
  }
  const leaves = {
    first: Uint32Array.from(first),
    root: Float32Array.from(root),
    balls: Float32Array.from(balls),
  }
  found.set(g, leaves)
  return leaves
}

const own = (seed: number, k: number) => {
  const v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453
  return v - Math.floor(v)
}
const curve = (a: number, b: number, c: number, d: number, t: number) =>
  t ? 0.5625 * (b + c) - 0.0625 * (a + d) : b

// A leaf in its frame: the root, rows of rim, midrib and rim, the tip.
const frame = (row: number, col: number) =>
  row <= 0 ? 0 : row > spans ? framed - 1 : 1 + 3 * (row - 1) + col
const scratch = {
  lines: new Float64Array(3 * framed),
  tones: new Float64Array(3 * framed),
  datas: new Float64Array(3 * framed),
  grid: new Float64Array(3 * size),
  on: new Float64Array(9),
  face: new Float64Array(3),
}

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
  // Which leaf each place in the mesh holds: its plant's number and where it begins there.
  held = new Map<number, number>()
  // The number of each plant, by where it stands.
  private plants = new Map<string, number>()
  // The leaves within reach, filled anew at every step. A shrub has thousands, so none of what is
  // needed for each is made anew, or the browser stops a picture to clear it away.
  private near: { key: number; plant: Plant; first: number; d: number }[] = []
  // Room for numbers to put in order. Without a rule of our own that takes a tenth of the time.
  private room = new Float64Array(4096)
  private distances(count: number) {
    if (count > this.room.length) this.room = new Float64Array(2 * count)
    return this.room.subarray(0, count)
  }
  // At which step each place was last asked for.
  private asked = new Float64Array(most)
  private step = 0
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
    const near = this.near
    let count = 0
    for (const plant of plants) {
      const { first, root, balls } = leavesOf(plant.shape, plant.needled)
      const m = plant.matrix,
        o = 16 * plant.at,
        stands = `${m[o + 12]},${m[o + 14]}`
      let number = this.plants.get(stands)
      if (number === undefined) this.plants.set(stands, (number = this.plants.size))
      // How much the plant is enlarged at most, with a little to spare for rounding.
      let large = 0
      for (let k = 0; k < 12; k += 4) large += m[o + k] ** 2 + m[o + k + 1] ** 2 + m[o + k + 2] ** 2
      large = 1.001 * Math.sqrt(large)
      for (let i = 0; i < first.length; i++) {
        if (i % bunch === 0) {
          const b = (4 * i) / bunch,
            x = balls[b],
            y = balls[b + 1],
            z = balls[b + 2]
          const dx = m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12] - eye.x,
            dy = m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13] - eye.y,
            dz = m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14] - eye.z,
            far = arm + large * balls[b + 3]
          if (dx * dx + dy * dy + dz * dz > far * far) {
            i += bunch - 1
            continue
          }
        }
        const x = root[3 * i],
          y = root[3 * i + 1],
          z = root[3 * i + 2]
        const wx = m[o] * x + m[o + 4] * y + m[o + 8] * z + m[o + 12],
          wy = m[o + 1] * x + m[o + 5] * y + m[o + 9] * z + m[o + 13],
          wz = m[o + 2] * x + m[o + 6] * y + m[o + 10] * z + m[o + 14]
        // Most leaves of a shrub are out of reach. This is far quicker than their distance.
        const dx = wx - eye.x,
          dy = wy - eye.y,
          dz = wz - eye.z
        if (dx >= arm || dx <= -arm || dy >= arm || dy <= -arm || dz >= arm || dz <= -arm) continue
        // `Math.hypot` takes many times as long.
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz)
        if (d >= arm) continue
        const one = (near[count++] ??= { key: 0, plant, first: 0, d: 0 })
        one.key = number * 2 ** 24 + first[i]
        one.plant = plant
        one.first = first[i]
        one.d = d
      }
    }
    let reach = arm,
      more = false
    // Halfway between the first distance that stays out and the last that is in.
    const upTo = (out: number) => {
      let last = 0,
        kept = 0
      for (let i = 0; i < count; i++) {
        const one = near[i]
        if (one.d >= out) continue
        if (one.d > last) last = one.d
        // What stays out changes places, so that it is there for the next step.
        near[i] = near[kept]
        near[kept++] = one
      }
      count = kept
      reach = (last + out) / 2
    }
    if (count > most) {
      const far = this.distances(count)
      for (let i = 0; i < count; i++) far[i] = near[i].d
      upTo(far.sort()[most])
    }
    let missing = 0
    for (let i = 0; i < count; i++) if (!this.held.has(near[i].key)) missing++
    if (missing > atOnce) {
      const far = this.distances(missing)
      let n = 0
      for (let i = 0; i < count; i++) if (!this.held.has(near[i].key)) far[n++] = near[i].d
      upTo(far.sort()[atOnce])
      more = true
    }
    reached.value.set(eye.x, eye.y, eye.z, count ? reach : 0)
    const step = ++this.step
    for (let i = 0; i < count; i++) {
      const place = this.held.get(near[i].key)
      if (place !== undefined) this.asked[place] = step
    }
    const { attributes } = this.mesh.geometry
    const changed: number[] = []
    for (const [key, place] of this.held)
      if (this.asked[place] !== step) {
        // A leaf that has gone is folded into a point.
        ;(attributes.position.array as Float32Array).fill(0, 3 * size * place, 3 * size * (place + 1))
        this.free.push(place)
        this.held.delete(key)
        changed.push(place)
      }
    for (let i = 0; i < count; i++) {
      const { key, plant, first } = near[i]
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
    this.mesh.visible = count > 0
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
    // Some sixty are made at every step, so nothing here is made anew for each.
    const { lines, tones, datas, grid, on, face } = scratch
    for (let i = 0; i < framed; i++) {
      const v = first + i
      const x = from.position.getX(v),
        y = from.position.getY(v),
        z = from.position.getZ(v)
      for (let k = 0; k < 3; k++) {
        lines[3 * i + k] = m[o + k] * x + m[o + 4 + k] * y + m[o + 8 + k] * z + m[o + 12 + k]
        tones[3 * i + k] = from.tone.getComponent(v, k)
      }
      datas[3 * i] = from.data.getX(v)
      datas[3 * i + 1] = from.data.getY(v)
      datas[3 * i + 2] = from.data.getW(v)
    }
    // Plants differ in vigour, by where they stand, as in the shader.
    const v = m[o + 12] * 3.71 + m[o + 14] * 7.13,
      vigour = v - Math.floor(v)
    const strong = [0.86 + 0.3 * vigour, 0.9 + 0.2 * vigour, 0.92 + 0.12 * vigour]
    const n = across.length
    const bitten = own(seed, 1) < 0.14 ? 4 + Math.floor(9 * own(seed, 2)) : -9,
      hand = own(seed, 3) < 0.5 ? 0 : 2
    const phase = 6.28 * own(seed, 4),
      waves = 9 + 7 * own(seed, 5),
      deep = 0.03 + 0.09 * own(seed, 6)
    // Which way the frame faces.
    const facing = first + frame(4, 1),
      nx = from.normal.getX(facing),
      ny = from.normal.getY(facing),
      nz = from.normal.getZ(facing)
    for (let k = 0; k < 3; k++) face[k] = m[o + k] * nx + m[o + 4 + k] * ny + m[o + 8 + k] * nz
    const length = Math.hypot(face[0], face[1], face[2])
    let g = 0
    for (let i = 0; i < rows; i++) {
      const row = i >> 1,
        t = (i % 2) / 2
      for (let col = 0; col < 3; col++) {
        const a = 3 * frame(row - 1, col),
          b = 3 * frame(row, col),
          c = 3 * frame(row + 1, col),
          d = 3 * frame(row + 2, col)
        for (let k = 0; k < 3; k++)
          on[3 * col + k] = curve(lines[a + k], lines[b + k], lines[c + k], lines[d + k], t)
      }
      for (const x of across) {
        const col = x < 0 ? 0 : 2,
          q = Math.abs(x)
        const sx = on[3 * col] - on[3],
          sy = on[3 * col + 1] - on[4],
          sz = on[3 * col + 2] - on[5]
        const wide = Math.hypot(sx, sy, sz)
        // The half swells beside the midrib, and its rim ripples.
        const gone = col === hand && Math.abs(i - bitten) < 2 ? (i === bitten ? 0.45 : 0.24) : 0
        const reach = q * (1 - gone * q * q)
        const lift =
          wide * (0.5 * q * (1 - q) + deep * q * q * Math.sin((waves * i) / rows + phase + 2.4 * col))
        grid[g++] = on[3] + sx * reach + (face[0] / length) * lift
        grid[g++] = on[4] + sy * reach + (face[1] / length) * lift
        grid[g++] = on[5] + sz * reach + (face[2] / length) * lift
      }
    }
    const position = to.position.array,
      normal = to.normal.array,
      tone = to.tone.array,
      data = to.data.array
    const base = place * size
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < n; j++) {
        const p = 3 * (i * n + j)
        const a = 3 * (Math.max(0, i - 1) * n + j),
          b = 3 * (Math.min(rows - 1, i + 1) * n + j)
        // At the root and the tip the row is a point: take its neighbour's.
        const r = Math.min(rows - 2, Math.max(1, i)) * n
        const c = 3 * (r + Math.max(0, j - 1)),
          d = 3 * (r + Math.min(n - 1, j + 1))
        const ux = grid[b] - grid[a],
          uy = grid[b + 1] - grid[a + 1],
          uz = grid[b + 2] - grid[a + 2],
          wx = grid[d] - grid[c],
          wy = grid[d + 1] - grid[c + 1],
          wz = grid[d + 2] - grid[c + 2]
        const x = uy * wz - uz * wy,
          y = uz * wx - ux * wz,
          z = ux * wy - uy * wx
        const flip = x * face[0] + y * face[1] + z * face[2] < 0 ? -1 : 1
        const l = (flip * 127) / (Math.hypot(x, y, z) || 1)
        const at3 = 3 * (base + i * n + j),
          at4 = 4 * (base + i * n + j)
        for (let k = 0; k < 3; k++) position[at3 + k] = grid[p + k]
        normal[at4] = x * l
        normal[at4 + 1] = y * l
        normal[at4 + 2] = z * l
        normal[at4 + 3] = 0
        const q = Math.abs(across[j]),
          col = q > 0.5 ? (across[j] < 0 ? 0 : 2) : 1
        const e = 3 * frame(i >> 1, col),
          f = 3 * frame((i + 1) >> 1, col)
        // The rim is thin and a little paler.
        const pale = q === 1 ? 1.15 : 1
        for (let k = 0; k < 3; k++)
          tone[at4 + k] = Math.min(
            255,
            127.5 * (tones[e + k] + tones[f + k]) * Math.sqrt(strong[k] * pale),
          )
        tone[at4 + 3] = 127.5 + 127.5 * across[j]
        data[at4] = 127.5 * (datas[e] + datas[f]) * (1 - 0.8 * shade)
        data[at4 + 1] = 127.5 * (datas[e + 1] + datas[f + 1])
        data[at4 + 2] = 0
        data[at4 + 3] = 127.5 * (datas[e + 2] + datas[f + 2])
      }
  }
}
