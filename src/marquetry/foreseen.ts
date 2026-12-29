import type { Shape } from './store.ts'
import type { Turns } from './turns.ts'

// All that a view needs, told at once from the first picture there. The card itself tells only what the
// pieces that are there lack: the next finer step, and once that has come the next again, so a new place
// comes in ten rounds, each with a trip to the server. But where each step belongs and how much it mends is
// known of every shape from the start. So this goes through all copies, takes the steps that the eye misses,
// and leaves out what stands behind the rough forms of the picture: most of it. Of 140 MB in a garden 35 show.

/** How far one sees in a picture: the farthest thing in each square of it, and in ever larger squares. */
export type Depths = {
  view: ArrayLike<number>
  projection: ArrayLike<number>
  /** The dots of the first of these pictures that hold something, and how wide and high all of it is. */
  size: number[]
  levels: { wide: number; high: number; far: Float32Array }[]
}

/** The larger squares from the smallest ones. Both sides are powers of two. */
export function deepen(wide: number, high: number, far: Float32Array): Depths['levels'] {
  const levels = [{ wide, high, far }]
  while (wide > 1 || high > 1) {
    const last = levels.at(-1)!
    const [w, h] = [Math.max(1, wide >> 1), Math.max(1, high >> 1)]
    const next = new Float32Array(w * h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const [x0, y0] = [Math.min(2 * x, wide - 1), Math.min(2 * y, high - 1)]
        const [x1, y1] = [Math.min(x0 + 1, wide - 1), Math.min(y0 + 1, high - 1)]
        next[y * w + x] = Math.max(
          last.far[y0 * wide + x0],
          last.far[y0 * wide + x1],
          last.far[y1 * wide + x0],
          last.far[y1 * wide + x1],
        )
      }
    levels.push({ wide: w, high: h, far: next })
    wide = w
    high = h
  }
  return levels
}

/** Whether one could see something of a ball, as `seesPast` tells it on the card (shows.ts). */
export function seer({ view: m, projection: p, size, levels }: Depths) {
  const nearest = p[14] / (p[10] - 1)
  return (x: number, y: number, z: number, r: number) => {
    const vz = m[2] * x + m[6] * y + m[10] * z + m[14]
    const far = -vz + r,
      near = -vz - r
    if (far <= 0) return false
    if (near <= nearest) return true
    const vx = m[0] * x + m[4] * y + m[8] * z + m[12],
      vy = m[1] * x + m[5] * y + m[9] * z + m[13]
    const share = (v: number, k: number) => (v * p[k ? 5 : 0] - p[8 + k]) * 0.5 + 0.5
    const ax = share(Math.min((vx - r) / near, (vx - r) / far), 0),
      bx = share(Math.max((vx + r) / near, (vx + r) / far), 0),
      ay = share(Math.min((vy - r) / near, (vy - r) / far), 1),
      by = share(Math.max((vy + r) / near, (vy + r) / far), 1)
    if (ax >= 1 || ay >= 1 || bx <= 0 || by <= 0) return false
    const dot = (v: number, k: number) => Math.min(size[k] - 1, Math.max(0, v * size[k]))
    const x0 = dot(ax, 0),
      x1 = dot(bx, 0),
      y0 = dot(ay, 1),
      y1 = dot(by, 1)
    const level = Math.max(0, Math.ceil(Math.log2(Math.max(x1 - x0, y1 - y0) / 3)))
    if (level >= levels.length) return true
    const { wide, far: seen } = levels[level]
    for (let v = y0 >> level; v <= y1 >> level; v++)
      for (let u = x0 >> level; u <= x1 >> level; u++)
        if (seen[v * wide + u] >= near * 0.999) return true
    return false
  }
}

/**
 * Copies of a shape in a table of places: where the first begins, how far apart they are, how many, and of which
 * thing. Those that are laid anew around a visitor have a table of their own.
 */
export type Rows = [from: number, step: number, many: number, item: number, own?: ArrayLike<number>][]
/** The places of a set as such a table has them: its matrices lie by columns. */
export function rowsIn(matrices: ArrayLike<number>, many: number) {
  const rows = new Float32Array(12 * many)
  for (let n = 0; n < many; n++)
    for (let row = 0; row < 3; row++)
      for (let k = 0; k < 4; k++) rows[12 * n + 4 * row + k] = matrices[16 * n + 4 * k + row]
  return rows
}
export type Eye = {
  /** The four or more sides of what is in view, each a direction and a distance. */
  sides: ArrayLike<number>
  eye: number[]
  /** How large an error may be, for each metre between it and the eye. */
  slope: number
  /** A bit for each thing, whether it is drawn. */
  shown?: ArrayLike<number>
  sees?: ReturnType<typeof seer>
}

/** For each shape the steps that this eye needs, there or not, and how many times rougher than it may be all is without. */
export function* foreseen(
  stood: Iterable<[Shape, Rows]>,
  table: ArrayLike<number>,
  { sides, eye: [ex, ey, ez], slope, shown, sees }: Eye,
): Turns<[shape: Shape, steps: number[], much: number[]][]> {
  const all: [Shape, number[], number[]][] = []
  let n = 0
  for (const [shape, rows] of stood) {
    const { steps } = shape
    const many = steps.length / 5
    if (!many) continue
    // A ball round all steps, and the largest error of any.
    const mid = [0, 0, 0]
    for (let s = 0; s < many; s++) for (let k = 0; k < 3; k++) mid[k] += steps[5 * s + k] / many
    let reach = 0,
      worst = 0
    for (let s = 0; s < many; s++) {
      const at = 5 * s
      const off = Math.hypot(steps[at] - mid[0], steps[at + 1] - mid[1], steps[at + 2] - mid[2])
      reach = Math.max(reach, off + steps[at + 3])
      worst = Math.max(worst, steps[at + 4])
    }
    const much = new Float64Array(many)
    const inView = (x: number, y: number, z: number, r: number) => {
      for (let i = 0; i < sides.length; i += 4)
        if (sides[i] * x + sides[i + 1] * y + sides[i + 2] * z + sides[i + 3] < -r) return false
      return true
    }
    for (const [from, step, copies, item, data = table] of rows) {
      if (shown && !((shown[item >> 5] >> (item & 31)) & 1)) continue
      for (let c = 0, k = from; c < copies; c++, k += step) {
        if (!(++n & 1023)) yield
        const x = data[k] * mid[0] + data[k + 1] * mid[1] + data[k + 2] * mid[2] + data[k + 3],
          y = data[k + 4] * mid[0] + data[k + 5] * mid[1] + data[k + 6] * mid[2] + data[k + 7],
          z = data[k + 8] * mid[0] + data[k + 9] * mid[1] + data[k + 10] * mid[2] + data[k + 11]
        let size = 0
        for (let i = k; i < k + 3; i++)
          size = Math.max(size, data[i] ** 2 + data[i + 4] ** 2 + data[i + 8] ** 2)
        size = Math.sqrt(size)
        const r = reach * size
        const away = Math.hypot(x - ex, y - ey, z - ez) - r
        if (!size || (away > 0 && worst * size <= slope * away)) continue
        if (!inView(x, y, z, r) || (sees && !sees(x, y, z, r))) continue
        for (let s = 0, at = 0; s < many; s++, at += 5) {
          const a = steps[at],
            b = steps[at + 1],
            d = steps[at + 2]
          const sx = data[k] * a + data[k + 1] * b + data[k + 2] * d + data[k + 3],
            sy = data[k + 4] * a + data[k + 5] * b + data[k + 6] * d + data[k + 7],
            sz = data[k + 8] * a + data[k + 9] * b + data[k + 10] * d + data[k + 11]
          const wide = steps[at + 3] * size
          const far = Math.hypot(sx - ex, sy - ey, sz - ez) - wide
          const by = far > 0 ? (steps[at + 4] * size) / (slope * far) : steps[at + 4] > 0 ? 1e3 : 0
          if (by <= 1 || by <= much[s]) continue
          if (!inView(sx, sy, sz, wide) || (sees && !sees(sx, sy, sz, wide))) continue
          much[s] = by
        }
        n += many >> 4
      }
    }
    const need: number[] = [],
      by: number[] = []
    for (let s = 0; s < many; s++)
      if (much[s]) {
        need.push(s)
        by.push(much[s])
      }
    if (need.length) all.push([shape, need, by])
  }
  return all
}

const across = 8
const copying = /* wgsl */ `
@group(0) @binding(0) var all:texture_2d<f32>;
@group(0) @binding(1) var<storage,read_write> to:array<f32>;
@compute @workgroup_size(${across},${across}) fn main(@builtin(global_invocation_id) at:vec3u){
  let size=textureDimensions(all,1);
  if(any(at.xy>=size)){return;}
  to[at.y*size.x+at.x]=textureLoad(all,at.xy,1).x;
}`
let programs: WeakMap<GPUDevice, GPUComputePipeline> | undefined
/** Fetches from the card how far one saw in a picture, in squares of four of its dots. */
export async function depthsOf(
  device: GPUDevice,
  {
    far,
    view,
    projection,
    size,
    id,
  }: Pick<Depths, 'view' | 'projection' | 'size'> & {
    far: GPUTextureView
    /** Ends in how wide and high the picture of it is. */
    id: string
  },
): Promise<Depths> {
  programs ??= new WeakMap()
  let program = programs.get(device)
  if (!program) {
    const module = device.createShaderModule({ code: copying })
    program = await device.createComputePipelineAsync({ layout: 'auto', compute: { module } })
    programs.set(device, program)
  }
  const [wide, high] = id
    .split(' ')
    .at(-1)!
    .split(',')
    .map((n) => Math.max(1, Number(n) >> 1))
  const bytes = 4 * wide * high
  const to = device.createBuffer({
    size: bytes,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC,
  })
  const back = device.createBuffer({
    size: bytes,
    usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST,
  })
  const encoder = device.createCommandEncoder()
  const pass = encoder.beginComputePass({ label: 'how far one sees' })
  pass.setPipeline(program)
  pass.setBindGroup(
    0,
    device.createBindGroup({
      layout: program.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: far },
        { binding: 1, resource: { buffer: to } },
      ],
    }),
  )
  pass.dispatchWorkgroups(Math.ceil(wide / across), Math.ceil(high / across))
  pass.end()
  encoder.copyBufferToBuffer(to, 0, back, 0, bytes)
  device.queue.submit([encoder.finish()])
  await back.mapAsync(GPUMapMode.READ)
  const depth = new Float32Array(back.getMappedRange().slice(0))
  back.destroy()
  to.destroy()
  return {
    view: Array.from(view),
    projection: Array.from(projection),
    size: size.map((n) => n / 2),
    levels: deepen(wide, high, depth),
  }
}
