// Writes the store of what many places show, each piece once (src/marquetry/commons.ts), and says what
// lies in it. Reading a shape's pieces takes most of the time, so each shape's stay in a file of
// their own, by what the shape is, and only those that changed or that a new list needs are read again.
import { createHash } from 'node:crypto'
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
  writeSync,
} from 'node:fs'
import { availableParallelism } from 'node:os'
import { join } from 'node:path'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { gunzipSync, gzipSync } from 'node:zlib'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import { inParts, partOf, rough, written } from '../src/marquetry/commons.ts'
import { drawnOf, standing } from '../src/marquetry/drawn.ts'
import { reader, readPieces, ready } from '../src/marquetry/file.ts'
import { openLibrary } from '../src/marquetry/library.ts'

/** Count this up when a piece is written another way. */
const form = 1
// Hosts keep a file of this size close to visitors, and a change to one shape leaves most files as they are.
const fileSize = 8e6

/** Which pieces somebody draws who sees the rough picture first, or at once the full one. */
export function drawnFor(pieces, steps, much) {
  const all = standing(pieces, steps)
  const first = standing(pieces, much ? steps.filter((_, i) => much[i] > rough) : [])
  const has = new Set(first)
  const rest = all.filter((s) => !has.has(s))
  return new Set([...drawnOf(pieces, all), ...drawnOf(pieces, first), ...drawnOf(pieces, rest, first)])
}

/** The places one behind the other, each beside the last, so that neighbours share stretches of a file. */
function along(at) {
  const left = new Set(at.keys()),
    order = []
  for (let now = 0; left.size;) {
    left.delete(now)
    order[now] = at.length - left.size - 1
    let near = Infinity,
      next = -1
    for (const one of left) {
      const far = Math.hypot(at[one][0] - at[now][0], at[one][2] - at[now][2])
      if (far < near) [near, next] = [far, one]
    }
    now = next
  }
  return order
}

/**
 * `places` has for each where it is and what it needs: a shape's mark, steps, and how much each is missed.
 * `files` are the library's. Gives the paths of the list of contents and of the files.
 */
export async function commonsFiles(library, places, files, folder) {
  await Promise.all([ready, MeshoptEncoder.ready])
  const begun = Date.now()
  mkdirSync(join(folder, 'pieces'), { recursive: true })
  const number = along(places.map(({ at }) => at))
  const shapes = new Map()
  for (const [n, { needs }] of places.entries())
    for (const [mark, steps, much] of needs) {
      const where = library.where(mark)
      let one = shapes.get(where[0])
      if (!one) {
        const { head } = library.at(where)
        // Two shapes can have the same head and other vertices, as two leaves of a kind do.
        const sum = createHash('sha256')
          .update(`form ${form} ${JSON.stringify(mark)}`)
          .update(head)
          .digest('hex')
          .slice(0, 24)
        shapes.set(where[0], (one = { mark, where, pieces: readPieces(head), sum, places: new Map() }))
      }
      for (const i of drawnFor(one.pieces, steps, much)) {
        const by = one.places.get(i) ?? []
        one.places.set(i, by)
        by.push(number[n])
      }
    }
  const all = [...shapes.values()]
  for (const one of all) for (const by of one.places.values()) by.sort((a, b) => a - b)
  const fileOf = ({ sum }) => join(folder, 'pieces', `${sum}.bin`)
  const jobs = all.flatMap((one) => {
    const wanted = [...one.places.keys()].sort((a, b) => a - b)
    if (existsSync(fileOf(one))) {
      const has = new Set(contents(fileOf(one)).map(([i]) => i))
      if (wanted.every((i) => has.has(i))) return []
      wanted.push(...[...has].filter((i) => !one.places.has(i)))
      wanted.sort((a, b) => a - b)
    }
    return [{ file: fileOf(one), where: one.where, wanted }]
  })
  console.log(`commons: ${all.length} shapes, ${jobs.length} to read`)
  await read(jobs, files)
  const inside = all.map((one) => new Map(contents(fileOf(one)).map(([i, at, long]) => [i, [at, long]])))
  const parts = inParts(all.map(({ places }, n) => ({ places, bytes: (i) => inside[n].get(i)[1] })))
  // The bodies stay in memory while their parts are written, a few hundred at most.
  const bodies = new Map()
  const bodyOf = (n) => {
    let body = bodies.get(n)
    if (body) bodies.delete(n)
    else body = readFileSync(fileOf(all[n]))
    bodies.set(n, body)
    if (bodies.size > 400) bodies.delete(bodies.keys().next().value)
    return body
  }
  const told = all.map(({ mark }) => [mark, []])
  const made = []
  let open = [],
    size = 0,
    sum = 0
  const close = () => {
    if (!size) return
    const bytes = Buffer.concat(open)
    const path = join(folder, `${createHash('sha256').update(bytes).digest('hex').slice(0, 20)}.bin`)
    if (!existsSync(path)) writeFileSync(path, bytes)
    made.push(path)
    open = []
    size = 0
  }
  for (const { shape, pieces } of parts) {
    const own = pieces.map((i) => inside[shape].get(i))
    const body = bodyOf(shape)
    const packed = gzipSync(Buffer.concat(own.map(([at, long]) => body.subarray(at, at + long))), {
      level: 9,
    })
    if (size + packed.length > fileSize) close()
    told[shape][1].push(
      partOf(
        made.length,
        size,
        packed.length,
        pieces,
        own.map(([, long]) => long),
      ),
    )
    open.push(packed)
    size += packed.length
    sum += packed.length
  }
  close()
  const list = gzipSync(JSON.stringify({ shapes: told }), { level: 9 })
  const index = join(folder, `list-${createHash('sha256').update(list).digest('hex').slice(0, 20)}.bin`)
  writeFileSync(index, list)
  const now = new Set([index, ...made, join(folder, 'pieces')])
  for (const name of readdirSync(folder)) if (!now.has(join(folder, name))) rmSync(join(folder, name))
  console.log(
    `commons: ${parts.length} parts, ${(sum / 1e6).toFixed(0)} MB in ${made.length} files, list ${(list.length / 1e6).toFixed(2)} MB, ${Math.round((Date.now() - begun) / 1000)} s`,
  )
  return { index, files: made }
}

/** What lies in the file of a shape: a piece, where it begins, how long it is. */
function contents(file) {
  const body = readFileSync(file)
  const many = body.readUInt32LE(0)
  let at = 4 + 8 * many
  return Array.from({ length: many }, (_, n) => {
    const long = body.readUInt32LE(8 + 8 * n)
    return [body.readUInt32LE(4 + 8 * n), (at += long) - long, long]
  })
}
async function read(jobs, files) {
  const work = async () => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { commons: files } })
    try {
      for (let job = jobs.shift(); job; job = jobs.shift())
        await new Promise((done, failed) => {
          worker.removeAllListeners()
          worker.once('message', done).once('error', failed).postMessage(job)
        })
    } finally {
      await worker.terminate()
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(8, availableParallelism(), jobs.length) }, () => work()),
  )
}
if (!isMainThread && workerData?.commons) {
  const files = workerData.commons
  // Blocks are read from the disk one by one, as whole files of all shapes don't fit into memory.
  const open = new Map()
  const { readSync } = await import('node:fs')
  const fromTo = (i, from, to) => {
    if (!open.has(i)) open.set(i, openSync(files[i]))
    const bytes = new Uint8Array(to - from)
    readSync(open.get(i), bytes, 0, bytes.length, from)
    return bytes
  }
  await Promise.all([ready, MeshoptEncoder.ready])
  const library = await openLibrary(async (i) => new Uint8Array(gunzipSync(readFileSync(files[i]))), {
    spans: async (i, from, to) => fromTo(i, from, to),
    unpack: async (bytes) => new Uint8Array(gunzipSync(bytes)),
  })
  const readOf = reader()
  parentPort.on('message', async ({ file, where, wanted }) => {
    const { head, source } = library.at(where)
    const pieces = readPieces(head)
    const stepOf = readOf(pieces, source)
    const bodies = []
    let s = 0
    for (const i of wanted) {
      while (i >= pieces.begin[s + 1]) s++
      bodies.push(written((await stepOf(s))[i - pieces.begin[s]], pieces, MeshoptEncoder))
    }
    const head2 = Buffer.alloc(4 + 8 * wanted.length)
    head2.writeUInt32LE(wanted.length, 0)
    wanted.forEach((i, n) => {
      head2.writeUInt32LE(i, 4 + 8 * n)
      head2.writeUInt32LE(bodies[n].length, 8 + 8 * n)
    })
    // One that was broken off must not be taken for a whole one.
    const to = openSync(`${file}.part`, 'w')
    for (const one of [head2, ...bodies]) writeSync(to, one)
    closeSync(to)
    renameSync(`${file}.part`, file)
    parentPort.postMessage(file)
  })
}
