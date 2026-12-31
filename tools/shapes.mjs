// Ready-made shapes for the published build. The jobs of src/loading/workshop/jobs.ts run
// here once instead of in every visitor's browser. vite.config.mjs uses the plugin.
// Finished files are kept in node_modules/.cache until any source they came from
// changes. Planting stays with the visitor: it takes 40 MB as a file and a few
// seconds to grow.
import { fork } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzip, gzipSync } from 'node:zlib'
import { promisify } from 'node:util'
import * as T from 'three'
import { mark, placesIn, split } from './light.mjs'

const here = fileURLToPath(import.meta.url)
const stays = (job) => job.kind === 'plants'
// Small jobs share a file of at least this many bytes before zipping.
const least = 3e6

const source = (root) => async () => {
  const { createServer } = await import('vite')
  const server = await createServer({
    root,
    configFile: false,
    logLevel: 'error',
    appType: 'custom',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    plugins: [shapes({ off: true })],
  })
  return server
}

/** The entries that differ, in the order in which they come, and which of them each one is. */
function different(bytes, wide) {
  const count = bytes.length / wide
  const all = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const known = new Map(),
    first = [],
    which = new Uint32Array(count)
  for (let i = 0; i < count; i++) {
    const key = all.toString('latin1', i * wide, (i + 1) * wide)
    let at = known.get(key)
    if (at === undefined) {
      known.set(key, (at = first.length))
      first.push(i)
    }
    which[i] = at
  }
  const some = new Uint8Array(first.length * wide)
  first.forEach((i, at) => some.set(all.subarray(i * wide, (i + 1) * wide), at * wide))
  return { some, which }
}

// One result, packed without loss: a description and then the numbers.
export async function pack(result) {
  const { MeshoptEncoder } = await import('meshoptimizer')
  const { numbers, refersTo } = await import('../src/loading/workshop/stored.ts')
  const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js')
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
  const parts = []
  const arrays = result.pack.arrays.map(({ array, size, normalized, half, empty }) => {
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength)
    const own = size * array.BYTES_PER_ELEMENT
    const count = array.length / size
    const a = {
      type: array.constructor.name,
      size,
      normalized,
      half,
      empty,
      count,
      wide: own,
      way: 'plain',
    }
    let packed = bytes
    if (count && size === 1 && /^Uint(16|32)/.test(a.type)) {
      a.way = 'corners'
      packed = MeshoptEncoder.encodeIndexSequence(bytes, count, own)
    } else if (count && own <= 256) {
      a.way = 'vertices'
      a.wide = Math.ceil(own / 4) * 4
      let padded = bytes
      if (a.wide !== own) {
        padded = new Uint8Array(count * a.wide)
        for (let i = 0; i < count; i++) padded.set(bytes.subarray(i * own, (i + 1) * own), i * a.wide)
      }
      packed = MeshoptEncoder.encodeVertexBuffer(padded, count, a.wide)
      // Where every face has corners of its own, each place comes some six times over.
      const { some, which } = different(padded, a.wide)
      if (2 * some.length <= padded.length) {
        const once = MeshoptEncoder.encodeVertexBuffer(some, some.length / a.wide, a.wide)
        const other = Buffer.concat([once, refersTo(which)])
        if (gzipSync(other).length < gzipSync(packed).length) {
          a.differ = [some.length / a.wide, once.length]
          packed = other
        }
      }
    }
    // The packing leaves out the top bit of a very large number.
    if (a.way !== 'plain' && !Buffer.from(numbers(a, packed).buffer).equals(bytes)) {
      a.way = 'plain'
      delete a.differ
      packed = bytes
    }
    parts.push(packed)
    return { ...a, length: packed.length }
  })
  const text = JSON.stringify({ ...result, pack: { ...result.pack, arrays } }, (key, v) => {
    if (v === Infinity) return 'Infinity'
    if (typeof v === 'number' && !Number.isFinite(v)) throw Error('Cannot store ' + key + ' ' + v)
    return v
  })
  const head = Buffer.from(text)
  const size = Buffer.alloc(4)
  size.writeUInt32LE(head.length)
  return Buffer.concat([size, head, ...parts])
}

// A bench of its own, as a worker is in the browser.
const inUse = (server) =>
  [...server.moduleGraph.idToModuleMap.values()]
    .map((m) => m.file)
    .filter((f) => f && existsSync(f) && !f.includes('node_modules'))
// The jobs done, put the whole fair together and keep what was still made on the way.
export async function theRest(server, done) {
  const { assemble } = await import('./assemble.mjs')
  const { recordShapes } = await server.ssrLoadModule('/src/loading/workshop/made.ts')
  const { collect, receive } = await server.ssrLoadModule('/src/loading/workshop/jobs.ts')
  const stand = done.map((result) => receive(result))
  const marks = stand.map((shapes) => shapes.map(mark))
  const record = recordShapes()
  const { scene } = await assemble((file) => server.ssrLoadModule('/src/' + file + '.ts'))
  return { ...collect(record), scene, done: stand.map((stand, i) => ({ stand, marks: marks[i] })) }
}
if (process.send && process.argv[1] === here && process.argv[4]) {
  const [root, folder, count] = process.argv.slice(2)
  const { open } = await import('../src/loading/workshop/stored.ts')
  const { reads } = await import('./assemble.mjs')
  const server = await source(root)()
  const names = Array.from({ length: +count }, (_, i) => i).filter((i) =>
    existsSync(join(folder, i + '.job')),
  )
  const files = names.map((i) => readFileSync(join(folder, i + '.job')))
  const results = []
  for (const file of files) results.push(...(await open(file)))
  const { result, stand, scene, done } = await theRest(server, results)
  const jobs = done.map((job, i) => ({ ...job, data: files[i] }))
  const { Packer, unpack } = await server.ssrLoadModule('/src/loading/workshop/pack.ts')
  jobs.push({ data: await pack(result), stand, marks: unpack(result.pack).map(mark) })
  // Large shapes go to files by place, and a light version of each stays.
  const { shareOf } = await server.ssrLoadModule('/src/renderer/joined.ts')
  const { cells } = await server.ssrLoadModule('/src/renderer/tiers.ts')
  const { entrance } = await server.ssrLoadModule('/src/app/flight.ts')
  const one = (g) => {
    const packer = new Packer()
    packer.add(g)
    return pack({ kind: 'late', pack: packer.pack })
  }
  const parted = await split(
    jobs,
    placesIn(scene, shareOf, cells),
    new T.Vector3(entrance.x, entrance.y, entrance.z),
    one,
  )
  parted.jobs.forEach((data, i) => writeFileSync(join(folder, (names[i] ?? 'rest') + '.job'), data))
  parted.late.forEach(({ data }, i) => writeFileSync(join(folder, i + '.late'), data))
  writeFileSync(join(folder, 'late.json'), JSON.stringify(parted.late.map(({ shapes }) => shapes)))
  const used = [...inUse(server), ...reads.map((file) => join(root, file))]
  process.send({ files: used }, () => process.exit())
} else if (process.send && process.argv[1] === here) {
  const [root, folder] = process.argv.slice(2)
  const server = await source(root)()
  const { jobs, run } = await server.ssrLoadModule('/src/loading/workshop/jobs.ts')
  process.on('message', async (i) => {
    if (i === null) {
      process.send({ files: inUse(server) })
      await server.close()
      return process.disconnect()
    }
    writeFileSync(join(folder, i + '.job'), await pack(run(jobs[i]).result))
    process.send({ done: i })
  })
  process.send({ ready: true })
}

const digest = (data) => createHash('sha256').update(data).digest('hex')
// What only draws shapes and makes none. A change there leaves every file as it was, byte for byte.
const draws = /^src\/marquetry\//
/**
 * The newest of the kept lists that fits, `now` being a file's mark. With `near` it may be one from before
 * a change in what only draws: four and a half of the five minutes that a build for a trial takes go
 * into making the same shapes again.
 */
export const fitting = (known, now, near) => {
  const fits = (from, may) =>
    Object.entries(from).every(([file, mark]) => (may && draws.test(file)) || now(file) === mark)
  return known.find(({ from }) => fits(from)) ?? (near ? known.find(({ from }) => fits(from, true)) : undefined)
}
// The same word as in library.mjs. Never for a site.
const near = process.env.LIBRARY === 'near' && !process.env.CI
async function make(root, store) {
  const begun = Date.now()
  const server = await source(root)()
  const { jobs, needsFresh } = await server.ssrLoadModule('/src/loading/workshop/jobs.ts')
  await server.close()
  const folder = join(store, 'making-' + process.pid)
  mkdirSync(folder, { recursive: true })
  const queue = jobs.map((_, i) => i).filter((i) => !stays(jobs[i]))
  const wanted = [...queue]
  const files = new Set()
  const bench = () =>
    new Promise((resolve, reject) => {
      const child = fork(here, [root, folder])
      let fresh = true
      let next = false
      child.on('message', (m) => {
        if (m.files) return m.files.forEach((f) => files.add(f))
        const i = queue[0]
        if (i === undefined || (!fresh && needsFresh(jobs[i]))) {
          next = i !== undefined
          return child.send(null)
        }
        fresh = false
        child.send(queue.shift())
      })
      child.on('exit', (code) =>
        code
          ? reject(Error('Could not make the ready-made shapes'))
          : resolve(next ? bench() : undefined),
      )
    })
  await Promise.all(Array.from({ length: Math.max(1, Math.min(4, availableParallelism() - 1)) }, bench))
  await new Promise((resolve, reject) => {
    const child = fork(here, [root, folder, jobs.length])
    child.on('message', (m) => m.files.forEach((f) => files.add(f)))
    child.on('exit', (code) =>
      code ? reject(Error('Could not put the fair together for its ready-made shapes')) : resolve(),
    )
  })
  const bundles = []
  for (const i of [...wanted, 'rest']) {
    const data = readFileSync(join(folder, i + '.job'))
    let last = bundles.at(-1)
    if (!last || last.size >= least) bundles.push((last = { jobs: [], parts: [], size: 0 }))
    // A visitor can do a job again, but not the rest: its builders run in place.
    if (i !== 'rest') last.jobs.push(i)
    last.parts.push(data)
    last.size += data.length
  }
  const put = async (parts) => {
    const data = await promisify(gzip)(Buffer.concat(parts), { level: 9 })
    const file = digest(data).slice(0, 16) + '.bin'
    writeFileSync(join(folder, file), data)
    renameSync(join(folder, file), join(store, file))
    return { file, bytes: data.length }
  }
  const made = await Promise.all(
    bundles.map(async ({ jobs, parts }) => ({ ...(await put(parts)), jobs })),
  )
  const later = await Promise.all(
    JSON.parse(readFileSync(join(folder, 'late.json'))).map(async (shapes, i) => ({
      ...(await put([readFileSync(join(folder, i + '.late'))])),
      shapes,
    })),
  )
  rmSync(folder, { recursive: true })
  const from = {}
  for (const file of files) from[relative(root, file)] = digest(readFileSync(file))
  const megabytes = (list) => (list.reduce((n, m) => n + m.bytes, 0) / 1e6).toFixed(1)
  console.log(
    `Made ${wanted.length} jobs into ${made.length} files, ${megabytes(made)} MB, and ${later.reduce((n, { shapes }) => n + shapes.length, 0)} large shapes into ${later.length} later ones, ${megabytes(later)} MB, in ${Math.round((Date.now() - begun) / 1000)} s`,
  )
  return { from, made, later }
}

// The files for this source, from the last time or made now. Once is enough for all who ask.
const asked = new Map()
export function readyShapes(root) {
  const place = resolve(root)
  if (!asked.has(place)) asked.set(place, findShapes(place))
  return asked.get(place)
}
async function findShapes(root) {
  const store = join(dirname(dirname(fileURLToPath(import.meta.resolve('three')))), '../.cache/shapes')
  mkdirSync(store, { recursive: true })
  const list = join(store, 'made.json')
  const known = existsSync(list) ? JSON.parse(readFileSync(list)) : []
  const tools = digest(
    [
      here,
      join(dirname(here), 'light.mjs'),
      join(dirname(here), 'lightWorker.mjs'),
      join(root, 'package-lock.json'),
    ]
      .map((f) => readFileSync(f))
      .join(),
  )
  const seen = new Map()
  const now = (file) => {
    if (!seen.has(file)) {
      const path = join(root, file)
      seen.set(file, existsSync(path) && digest(readFileSync(path)))
    }
    return seen.get(file)
  }
  const whole = known.filter(
    (k) =>
      k.tools === tools &&
      [...k.made, ...(k.later ?? [])].every((m) => existsSync(join(store, m.file))),
  )
  let found = fitting(whole, now, near)
  if (!found) {
    found = { tools, ...(await make(root, store)) }
    const kept = [found, ...known].slice(0, 6)
    writeFileSync(list, JSON.stringify(kept))
    // Drop what no kept list names.
    const used = new Set(kept.flatMap((k) => [...k.made, ...(k.later ?? [])].map((m) => m.file)))
    for (const k of known)
      for (const m of [...k.made, ...(k.later ?? [])])
        if (!used.has(m.file)) rmSync(join(store, m.file), { force: true })
  }
  const path = ({ file, ...rest }) => ({ ...rest, path: join(store, file) })
  return { files: found.made.map(path), later: found.later.map(path) }
}

// Gives src/loading/workshop/index.ts its files in a build, and none while developing.
export function shapes({ off = false } = {}) {
  const name = 'virtual:shapes'
  let root, building
  return {
    name: 'ready-made-shapes',
    configResolved(config) {
      root = config.root
      // The page that hands its shapes over to be cut takes them too (makeLibrary.mjs).
      building = (config.command === 'build' || process.env.READY_SHAPES === '1') && !off
    },
    resolveId: (id) => (id === name ? '\0' + name : undefined),
    async load(id) {
      if (id !== '\0' + name) return
      if (!building) return 'export default []\nexport const later = []'
      const { files, later } = await readyShapes(root)
      const urls = [...files, ...later]
      return (
        urls
          .map(({ path }, i) => `import u${i} from ${JSON.stringify(path + '?url&no-inline')}\n`)
          .join('') +
        `export default [${files.map(({ jobs }, i) => `{ url: u${i}, jobs: ${JSON.stringify(jobs)} }`)}]\n` +
        `export const later = [${later.map(({ shapes }, i) => `{ url: u${files.length + i}, shapes: ${JSON.stringify(shapes)} }`)}]`
      )
    },
  }
}
