// Ready-made shapes for the published build. The jobs of src/workshop/jobs.ts run
// here once instead of in every visitor's browser. vite.config.mjs uses the plugin.
// Finished files are kept in node_modules/.cache until any source they came from
// changes. Planting stays with the visitor: it takes 40 MB as a file and a few
// seconds to grow.
import { fork } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzip } from 'node:zlib'
import { promisify } from 'node:util'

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

// One result, packed without loss: a description and then the numbers.
export async function pack(result) {
  const { MeshoptEncoder } = await import('meshoptimizer')
  const { numbers } = await import('../src/workshop/stored.ts')
  const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js')
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
  const parts = []
  const arrays = result.pack.arrays.map(({ array, size, normalized, half }) => {
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength)
    const own = size * array.BYTES_PER_ELEMENT
    const count = array.length / size
    const a = { type: array.constructor.name, size, normalized, half, count, wide: own, way: 'plain' }
    let packed = bytes
    if (size === 1 && /^Uint(16|32)/.test(a.type)) {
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
    }
    // The packing leaves out the top bit of a very large number.
    if (a.way !== 'plain' && !Buffer.from(numbers(a, packed).buffer).equals(bytes)) {
      a.way = 'plain'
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
  const { recordShapes } = await server.ssrLoadModule('/src/workshop/made.ts')
  const { collect, receive } = await server.ssrLoadModule('/src/workshop/jobs.ts')
  done.forEach(receive)
  const record = recordShapes()
  await assemble((file) => server.ssrLoadModule('/src/' + file + '.ts'))
  return collect(record)
}
if (process.send && process.argv[1] === here && process.argv[4]) {
  const [root, folder, count] = process.argv.slice(2)
  const { open } = await import('../src/workshop/stored.ts')
  const { reads } = await import('./assemble.mjs')
  const server = await source(root)()
  const done = []
  for (let i = 0; i < count; i++) {
    const file = join(folder, i + '.job')
    if (existsSync(file)) done.push(...(await open(readFileSync(file))))
  }
  writeFileSync(join(folder, 'rest.job'), await pack(await theRest(server, done)))
  const files = [...inUse(server), ...reads.map((file) => join(root, file))]
  process.send({ files }, () => process.exit())
} else if (process.send && process.argv[1] === here) {
  const [root, folder] = process.argv.slice(2)
  const server = await source(root)()
  const { jobs, run } = await server.ssrLoadModule('/src/workshop/jobs.ts')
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
async function make(root, store) {
  const begun = Date.now()
  const server = await source(root)()
  const { jobs, needsFresh } = await server.ssrLoadModule('/src/workshop/jobs.ts')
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
  const made = await Promise.all(
    bundles.map(async ({ jobs, parts }) => {
      const data = await promisify(gzip)(Buffer.concat(parts), { level: 9 })
      const file = digest(data).slice(0, 16) + '.bin'
      writeFileSync(join(folder, file), data)
      renameSync(join(folder, file), join(store, file))
      return { file, jobs, bytes: data.length }
    }),
  )
  rmSync(folder, { recursive: true })
  const from = {}
  for (const file of files) from[relative(root, file)] = digest(readFileSync(file))
  const megabytes = made.reduce((n, m) => n + m.bytes, 0) / 1e6
  console.log(
    `Made ${wanted.length} jobs into ${made.length} files, ${megabytes.toFixed(1)} MB, in ${Math.round((Date.now() - begun) / 1000)} s`,
  )
  return { from, made }
}

// The files for this source, from the last time or made now.
export async function readyShapes(root) {
  const store = join(dirname(dirname(fileURLToPath(import.meta.resolve('three')))), '../.cache/shapes')
  mkdirSync(store, { recursive: true })
  const list = join(store, 'made.json')
  const known = existsSync(list) ? JSON.parse(readFileSync(list)) : []
  const tools = digest(readFileSync(here) + readFileSync(join(root, 'package-lock.json')))
  const seen = new Map()
  const now = (file) => {
    if (!seen.has(file)) {
      const path = join(root, file)
      seen.set(file, existsSync(path) && digest(readFileSync(path)))
    }
    return seen.get(file)
  }
  let found = known.find(
    (k) =>
      k.tools === tools &&
      k.made.every((m) => existsSync(join(store, m.file))) &&
      Object.entries(k.from).every(([file, mark]) => now(file) === mark),
  )
  if (!found) {
    found = { tools, ...(await make(root, store)) }
    const kept = [found, ...known].slice(0, 6)
    writeFileSync(list, JSON.stringify(kept))
    // Drop what no kept list names.
    const used = new Set(kept.flatMap((k) => k.made.map((m) => m.file)))
    for (const k of known)
      for (const m of k.made) if (!used.has(m.file)) rmSync(join(store, m.file), { force: true })
  }
  return found.made.map(({ file, jobs }) => ({ path: join(store, file), jobs }))
}

// Gives src/workshop/index.ts its files in a build, and none while developing.
export function shapes({ off = false } = {}) {
  const name = 'virtual:shapes'
  let root, building
  return {
    name: 'ready-made-shapes',
    configResolved(config) {
      root = config.root
      building = config.command === 'build' && !off
    },
    resolveId: (id) => (id === name ? '\0' + name : undefined),
    async load(id) {
      if (id !== '\0' + name) return
      if (!building) return 'export default []'
      const files = await readyShapes(root)
      return (
        files
          .map(({ path }, i) => `import u${i} from ${JSON.stringify(path + '?url&no-inline')}\n`)
          .join('') +
        `export default [${files.map(({ jobs }, i) => `{ url: u${i}, jobs: ${JSON.stringify(jobs)} }`)}]`
      )
    },
  }
}
