// Light versions of large ready-made shapes. The site opens with these, and the full
// shapes follow by place (src/renderer/later.ts). tools/shapes.mjs calls this when
// the whole fair stands, so that it can see where each shape is and how it is drawn.
// Nothing here knows what a shape is. A new building needs no word about it.
import { createHash } from 'node:crypto'
import { availableParallelism } from 'node:os'
import { Worker } from 'node:worker_threads'
import * as T from 'three'

// Smaller shapes gain nothing.
const smallest = 6000
// How far a light version may stray, in metres: it looks the same from about 70 and
// from about 150 m. The coarser one is for what is further than that from the place
// where most visits begin.
const errors = [
  { error: 0.11, from: 150 },
  { error: 0.05, from: 0 },
  // Where many small things would vanish together.
  { error: 0.025, from: 0 },
  { error: 0.0125, from: 0 },
]
// Leaves that are drawn in falling numbers keep as many as this distance shows.
const leaves = { least: 65, most: 260 }

const arraysOf = (g) => [['index', g.index], ...Object.entries(g.attributes)].filter(([, a]) => a?.array)
export const mark = (g) => {
  const hash = createHash('sha1')
  for (const [name, { array, itemSize }] of arraysOf(g).sort(([a], [b]) => (a < b ? -1 : 1)))
    hash
      .update(name + array.constructor.name + itemSize)
      .update(new Uint8Array(array.buffer, array.byteOffset, array.byteLength))
  return hash.digest('hex')
}

/** Where every shape of the scene stands, how large, and what thins it out. */
export function placesIn(scene, shareOf, cells) {
  const found = new Map()
  const m = new T.Matrix4()
  const use = (g, matrix, share, fixed = true) => {
    if (!g.boundingSphere) g.computeBoundingSphere()
    const place = found.get(g) ?? {
      balls: [],
      scale: 0,
      shares: new Set(),
      fixed: true,
      versions: undefined,
    }
    found.set(g, place)
    place.balls.push(g.boundingSphere.clone().applyMatrix4(matrix))
    place.scale = Math.max(place.scale, matrix.getMaxScaleOnAxis())
    place.shares.add(share)
    place.fixed &&= fixed
    return place
  }
  scene.updateMatrixWorld(true)
  scene.traverse((o) => {
    // Sets that come in versions: the finest may come later, as the others are there.
    for (const { meshes, matrix } of o.forms ?? []) {
      const shapes = [...new Set(meshes.map(({ geometry }) => geometry))]
      for (const [k, g] of shapes.entries())
        for (let i = 0; i < matrix.length; i += 16)
          use(g, m.fromArray(matrix, i)).versions = [
            k,
            shapes,
            cells[meshes.findIndex((o) => o.geometry === shapes[1])],
          ]
    }
    if (!o.isMesh || !o.geometry?.attributes.position || (o.parent?.forms && o.parent.forms.length))
      return
    const share = shareOf(o)
    if (!o.isInstancedMesh) return void use(o.geometry, o.matrixWorld, share)
    const still = o.instanceMatrix.usage === T.StaticDrawUsage
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      use(o.geometry, m.premultiply(o.matrixWorld), share, still)
    }
    if (!o.count) use(o.geometry, o.matrixWorld, share, false)
  })
  return found
}

// The first numbers of each entry, as floats and times `scale`.
const numbers = (list, count, scale = 1) => {
  const width = list.reduce((n, [, size]) => n + size, 0)
  const out = new Float32Array(count * width)
  let at = 0
  for (const [a, size] of list) {
    for (let i = 0; i < count; i++)
      for (let k = 0; k < size; k++) out[i * width + at + k] = a.getComponent(i, k) * scale
    at += size
  }
  return out
}
// Simplifying takes a minute of one core, so spread it out.
function hands() {
  const waiting = new Map()
  const workers = Array.from({ length: Math.max(1, Math.min(4, availableParallelism() - 1)) }, () => {
    const worker = new Worker(new URL('./lightWorker.mjs', import.meta.url))
    worker.on('message', ({ id, ...answer }) => waiting.get(id).resolve(answer))
    worker.on('error', (error) => waiting.forEach(({ reject }) => reject(error)))
    return { worker, load: 0 }
  })
  let last = 0
  return {
    async simplify(task) {
      const id = last++
      const hand = workers.reduce((a, b) => (b.load < a.load ? b : a))
      const size = task.index.length
      hand.load += size
      const answer = await new Promise((resolve, reject) => {
        waiting.set(id, { resolve, reject })
        hand.worker.postMessage({ id, ...task }, [
          task.index.buffer,
          task.places.buffer,
          task.looks.buffer,
        ])
      })
      hand.load -= size
      return answer
    },
    end: () => Promise.all(workers.map(({ worker }) => worker.terminate())),
  }
}
/** The corners of `index` with only the vertices they use, in the formats of `g`. */
function only(g, index) {
  const to = new Int32Array(g.attributes.position.count).fill(-1)
  const from = []
  const corners = new Uint32Array(index.length)
  for (let i = 0; i < index.length; i++) {
    const v = index[i]
    if (to[v] < 0) to[v] = from.push(v) - 1
    corners[i] = to[v]
  }
  const out = new T.BufferGeometry()
  out.name = g.name
  for (const [name, { array, itemSize, normalized, isFloat16BufferAttribute: half }] of Object.entries(
    g.attributes,
  )) {
    const data = new array.constructor(from.length * itemSize)
    for (let i = 0; i < from.length; i++)
      for (let k = 0; k < itemSize; k++) data[i * itemSize + k] = array[from[i] * itemSize + k]
    out.setAttribute(
      name,
      new (half ? T.Float16BufferAttribute : T.BufferAttribute)(data, itemSize, normalized),
    )
  }
  out.setIndex(new T.BufferAttribute(corners, 1))
  // It takes the room of the full one, or things would be left out by its size.
  out.boundingBox = g.boundingBox
  out.boundingSphere = g.boundingSphere
  return out
}

/** A light version of a shape, or nothing where it would not help. */
async function lightOf(g, place, begin, simplify) {
  const { position } = g.attributes
  const count = (g.index ?? position).count
  if (
    count < smallest ||
    count % 3 ||
    g.groups.length ||
    g.drawRange.start ||
    g.drawRange.count < count ||
    !place?.fixed ||
    position.itemSize < 3
  )
    return
  if (!g.boundingBox) g.computeBoundingBox()
  if (!g.boundingSphere) g.computeBoundingSphere()
  const away = Math.min(...place.balls.map((b) => Math.max(0, b.center.distanceTo(begin) - b.radius)))
  const { versions, shares } = place
  if (versions) {
    const [k, shapes, cell] = versions
    // Only the finest waits. The next one is there anyway.
    if (k || !shapes[1]) return
    return { same: shapes[1], error: cell / 2, far: 0 }
  }
  const index = g.index?.array ?? Uint32Array.from({ length: count }, (_, i) => i)
  const [share] = shares
  if (share) {
    if (shares.size > 1) return
    // The leaves lie in scattered order, so the first ones are the ones to keep.
    const far = Math.min(leaves.most, Math.max(leaves.least, away * 0.9))
    const kept = 3 * Math.ceil((count / 3) * share(far))
    return kept < count * 0.7 ? { light: only(g, index.subarray(0, kept)), error: 0, far } : undefined
  }
  const { normal, color } = g.attributes
  const { kept, error } = await simplify({
    index: Uint32Array.from(index),
    places: numbers([[position, 3]], position.count, place.scale),
    looks: numbers([normal && [normal, 3], color && [color, 3]].filter(Boolean), position.count),
    errors: errors.filter(({ from }) => away >= from).map(({ error }) => error),
  })
  return kept && { light: only(g, kept), error, far: 0 }
}

/** One finished job as a file: a description and the packed numbers of each array. */
export function parts(data) {
  const n = data.readUInt32LE(0)
  const result = JSON.parse(data.subarray(4, 4 + n))
  let at = 4 + n
  const packed = result.pack.arrays.map(({ length }) => data.subarray(at, (at += length)))
  return { result, packed, end: at }
}
export function whole({ result, packed }) {
  const head = Buffer.from(JSON.stringify(result))
  const size = Buffer.alloc(4)
  size.writeUInt32LE(head.length)
  return Buffer.concat([size, head, ...packed])
}
/** A shape of a job as a job by itself. */
export function alone({ result: { pack }, packed }, i) {
  const shape = structuredClone(pack.shapes[i])
  const ids = [...new Set([...shape.attributes.map(([, id]) => id), shape.index])].filter(
    (id) => id >= 0,
  )
  shape.attributes = shape.attributes.map(([name, id]) => [name, ids.indexOf(id)])
  shape.index = ids.indexOf(shape.index)
  return whole({
    result: { kind: 'late', pack: { arrays: ids.map((id) => pack.arrays[id]), shapes: [shape] } },
    packed: ids.map((id) => packed[id]),
  })
}
/** The job with some of its shapes light. `lights` has a job of one shape for each. */
export function lighter({ result, packed }, lights) {
  const arrays = [...result.pack.arrays]
  const all = [...packed]
  const shapes = result.pack.shapes.map((s, i) => {
    const light = lights.get(i)
    if (!light) return s
    const { note, same, own, sphere, box } = light
    if (same !== undefined) {
      const { attributes, index } = result.pack.shapes[same]
      return { ...s, attributes, index, sphere, box, later: note }
    }
    const base = arrays.length
    arrays.push(...own.result.pack.arrays)
    all.push(...own.packed)
    const [{ attributes, index }] = own.result.pack.shapes
    return {
      ...s,
      attributes: attributes.map(([name, id]) => [name, id + base]),
      index: index + base,
      sphere,
      box,
      later: note,
    }
  })
  // Leave out what only the full shapes used.
  const used = [...new Set(shapes.flatMap((s) => [...s.attributes.map(([, id]) => id), s.index]))]
    .filter((id) => id >= 0)
    .sort((a, b) => a - b)
  const to = new Map(used.map((id, i) => [id, i]))
  for (const [i, s] of shapes.entries())
    shapes[i] = {
      ...s,
      attributes: s.attributes.map(([name, id]) => [name, to.get(id)]),
      index: s.index < 0 ? -1 : to.get(s.index),
    }
  return {
    result: { ...result, pack: { ...result.pack, arrays: used.map((id) => arrays[id]), shapes } },
    packed: used.map((id) => all[id]),
  }
}

// A few balls round all the places of a shape.
function fewer(balls) {
  for (const cell of [0, 24, 96, Infinity]) {
    const groups = new Map()
    for (const [i, { center: c, radius }] of balls.entries()) {
      const key = !cell ? i : cell === Infinity ? 0 : [c.x, c.z].map((v) => Math.floor(v / cell)).join()
      const all = groups.get(key)
      if (all) all.union(new T.Sphere(c, radius))
      else groups.set(key, new T.Sphere(c.clone(), radius))
    }
    if (groups.size <= 8 || cell === Infinity)
      return [...groups.values()].map(({ center: { x, y, z }, radius }) => [
        ...[x, y, z].map((v) => Math.round(v * 100) / 100),
        Math.ceil(radius * 100 + 1) / 100,
      ])
  }
}
// Neighbours get neighbouring numbers.
const interleave = (x, z) => {
  let n = 0
  for (let b = 0; b < 12; b++) n += (((x >> b) & 1) + 2 * ((z >> b) & 1)) * 4 ** b
  return n
}

/**
 * Splits finished jobs. `jobs` has for each the file (`data`), the shapes as they
 * were stored (`shapes`, or `marks` of them) and as they stand in the scene (`stand`).
 * Gives the jobs with light shapes, and files of full ones with what lies where.
 */
export async function split(jobs, places, begin, pack, most = 2.5e6) {
  const late = []
  const { simplify, end } = hands()
  const asked = []
  for (const [job, { data, marks, stand }] of jobs.entries()) {
    const file = parts(data)
    jobs[job].file = file
    for (const [i, g] of stand.entries()) {
      const place = places.get(g)
      if (!place || (g.index ?? g.attributes.position).count < smallest) continue
      // Its builder may have changed it, or given it more to carry.
      if (mark(g) !== marks[i]) continue
      asked.push(
        lightOf(g, place, begin, simplify).then((light) => {
          if (!light) return
          const same = light.same && stand.indexOf(light.same)
          if (same < 0) return
          const away = (b) => b.center.distanceTo(begin) - b.radius
          const home = place.balls.reduce((a, b) => (away(a) < away(b) ? a : b)).center
          const cell = interleave(...[home.x, home.z].map((v) => Math.floor(v / 40) + 2048))
          const data = alone(file, i)
          late.push({ job, i, g, light, same, data, cell, balls: fewer(place.balls) })
        }),
      )
    }
  }
  await Promise.all(asked)
  await end()
  late.sort((a, b) => a.cell - b.cell || a.job - b.job || a.i - b.i)
  const files = []
  const lights = jobs.map(() => new Map())
  for (const { job, i, g, light, same, data, balls } of late) {
    let last = files.at(-1)
    if (!last || last.size >= most) files.push((last = { size: 0, parts: [], shapes: [] }))
    const { error, far } = light
    const note = {
      file: files.length - 1,
      at: last.shapes.length,
      vertices: g.attributes.position.count,
      corners: (g.index ?? g.attributes.position).count,
      error,
      far,
    }
    const { center, radius } = g.boundingSphere
    const bounds = {
      sphere: [...center.toArray(), radius],
      box: [...g.boundingBox.min.toArray(), ...g.boundingBox.max.toArray()],
    }
    lights[job].set(i, {
      note,
      same,
      own: light.light && parts(await pack(light.light)),
      ...bounds,
    })
    last.parts.push(data)
    last.size += data.length
    last.shapes.push({ error, far, balls })
  }
  return {
    jobs: jobs.map(({ file }, job) => whole(lighter(file, lights[job]))),
    late: files.map(({ parts, shapes }) => ({ data: Buffer.concat(parts), shapes })),
  }
}
