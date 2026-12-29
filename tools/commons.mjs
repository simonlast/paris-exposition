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
import { inParts, inRow, partOf, rough, written } from '../src/marquetry/commons.ts'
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

/** All pieces but the simplest, which come with the first file. */
const byStep = ({ begin }) => Array.from({ length: begin.at(-1) - begin[0] }, (_, i) => begin[0] + i)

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
export async function commonsFiles(library, places, files, folder, whole = true) {
  await Promise.all([ready, MeshoptEncoder.ready])
  const begun = Date.now()
  mkdirSync(join(folder, 'pieces'), { recursive: true })
  const number = along(places.map(({ at }) => at))
  const shapes = new Map()
  const shapeOf = (mark, where) => {
    const { head } = library.at(where)
    // Two shapes can have the same head and other vertices, as two leaves of a kind do.
    const sum = createHash('sha256')
      .update(`form ${form} ${JSON.stringify(mark)}`)
      .update(head)
      .digest('hex')
      .slice(0, 24)
    return { mark, where, pieces: readPieces(head), sum, places: new Map() }
  }
  for (const [n, { needs }] of places.entries())
    for (const [mark, steps, much] of needs) {
      const where = library.where(mark)
      let one = shapes.get(where[0])
      if (!one) shapes.set(where[0], (one = shapeOf(mark, where)))
      for (const i of drawnFor(one.pieces, steps, much)) {
        const by = one.places.get(i) ?? []
        one.places.set(i, by)
        by.push(number[n])
      }
    }
  const listed = shapes.size
  // All else of the library too, for whoever goes where nobody has made a list.
  if (whole)
    for (const [mark, where] of library.named()) {
      let one = shapes.get(where[0])
      if (!one) shapes.set(where[0], (one = shapeOf(mark, where)))
      one.every = true
    }
  const all = [...shapes.values()]
  for (const one of all) for (const by of one.places.values()) by.sort((a, b) => a - b)
  const fileOf = ({ sum }) => join(folder, 'pieces', `${sum}.bin`)
  const jobs = all.flatMap((one) => {
    const wanted = one.every ? byStep(one.pieces) : [...one.places.keys()].sort((a, b) => a - b)
    if (existsSync(fileOf(one))) {
      const has = new Set(contents(fileOf(one)).map(([i]) => i))
      if (wanted.every((i) => has.has(i))) return []
      const more = new Set(wanted)
      wanted.push(...[...has].filter((i) => !more.has(i)))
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
  let told = all.map(() => [])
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
  const write = ({ shape, pieces }) => {
    const own = pieces.map((i) => inside[shape].get(i))
    const body = bodyOf(shape)
    const packed = gzipSync(Buffer.concat(own.map(([at, long]) => body.subarray(at, at + long))), {
      level: 9,
    })
    if (size + packed.length > fileSize) close()
    told[shape].push(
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
  const listOf = () => {
    close()
    const shapes = told.flatMap((parts, n) => (parts.length ? [[all[n].mark, parts]] : []))
    const list = gzipSync(JSON.stringify({ shapes }), { level: 9 })
    const path = join(folder, `list-${createHash('sha256').update(list).digest('hex').slice(0, 20)}.bin`)
    writeFileSync(path, list)
    told = all.map(() => [])
    console.log(
      `commons: ${(sum / 1e6).toFixed(0)} MB in ${made.length} files by now, list ${(list.length / 1e6).toFixed(2)} MB`,
    )
    return path
  }
  for (const part of parts) write(part)
  const index = listOf()
  let rest
  if (whole) {
    for (const [shape, { pieces, places, sum: mark }] of all.entries()) {
      const left = byStep(pieces).filter((i) => !places.has(i))
      for (const some of inRow(left, (i) => inside[shape].get(i)[1])) write({ shape, pieces: some })
      // Files end after certain shapes, or one that has changed would shift all that come behind it.
      if (size > fileSize / 4 && parseInt(mark.slice(0, 2), 16) < 16) close()
    }
    rest = listOf()
  }
  const now = new Set([index, rest, ...made, join(folder, 'pieces')])
  for (const name of readdirSync(folder)) if (!now.has(join(folder, name))) rmSync(join(folder, name))
  // A shape that has changed leaves its pieces behind, some hundred MB with every release.
  const used = new Set(all.map(({ sum }) => `${sum}.bin`))
  for (const name of readdirSync(join(folder, 'pieces')))
    if (!used.has(name)) rmSync(join(folder, 'pieces', name))
  console.log(
    `commons: ${listed} shapes on lists, ${all.length} in all, ${(sum / 1e6).toFixed(0)} MB in ${made.length} files, ${Math.round((Date.now() - begun) / 1000)} s`,
  )
  return { index, rest, files: made }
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
