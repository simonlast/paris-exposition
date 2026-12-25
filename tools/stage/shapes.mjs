// Keeps the shapes that the workers of a page make, so that the next run only opens them.
// A change to a pavilion then costs the work of its own kind and not of the whole fair.
//
// This is for the tools that draw (tools/stage.mjs). A build has its own files, which are
// checked against every source (tools/shapes.mjs).
import { createHash } from 'node:crypto'
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'

// What each kind of job in src/loading/workshop/jobs.ts calls. All that these files import, however
// far down, counts too.
const calls = {
  plants: ['plants/bedding.ts'],
  esplanade: ['places/architecture.ts', 'places/south/index.ts', 'places/pomone/pomoneHall.ts', 'kit/kit.ts', 'renderer/tiers.ts'],
  lambert: ['places/lambert/lambert.ts', 'kit/kit.ts', 'renderer/tiers.ts'],
  monuments: ['places/city/index.ts'],
  italy: ['places/italy/index.ts'],
  cours: ['places/cours/index.ts'],
}
const always = ['loading/workshop/pack.ts', 'loading/workshop/stored.ts']
// It leads to every kind, so only the file itself counts.
const jobs = 'loading/workshop/jobs.ts'
const quoted = /(?:\bfrom|\bimport|\bnew URL)\s*\(?\s*['"](\.[^'"]+)['"]/g
const types = /\bimport\s+type\b[^'"]*['"][^'"]+['"]/g

/** A mark for every kind of job that changes with any source it is made from. */
export function marks(root) {
  const src = join(root, 'src')
  const known = new Map()
  const read = (file) => {
    if (!known.has(file)) {
      const data = readFileSync(file)
      const next = []
      if (/\.[cm]?[jt]s$/.test(file))
        for (const [, name] of data.toString().replace(types, '').matchAll(quoted)) {
          const plain = resolve(dirname(file), name.replace(/\?.*/, ''))
          const found = [plain, plain + '.ts', plain + '.js', join(plain, 'index.ts')].find(
            (path) => existsSync(path) && statSync(path).isFile(),
          )
          if (found) next.push(found)
        }
      known.set(file, { next, mark: createHash('sha256').update(data).digest('hex') })
    }
    return known.get(file)
  }
  const files = (names) => {
    const seen = new Set(names.map((name) => join(src, name)))
    for (const file of seen) for (const next of read(file).next) seen.add(next)
    return [...seen]
  }
  const own = [read(join(src, jobs)).mark]
  own.push(
    createHash('sha256')
      .update(readFileSync(join(root, 'package-lock.json')))
      .digest('hex'),
  )
  return Object.fromEntries(
    Object.entries(calls).map(([kind, names]) => {
      const hash = createHash('sha256').update(own.join())
      for (const file of files([...always, ...names]).sort())
        hash.update(file.slice(root.length)).update(read(file).mark)
      return [kind, hash.digest('hex').slice(0, 20)]
    }),
  )
}

// Two older versions of each kind stay, for whoever goes back and forth.
const versions = 3
const door = '/__stage/shapes/'
const swap = (code, from, to) => {
  if (!code.includes(from)) throw Error('stage/shapes.mjs cannot find: ' + from)
  return code.replace(from, to)
}

export function keptShapes(store) {
  const name = 'virtual:shapes',
    id = '\0stage:shapes'
  let now, root
  mkdirSync(store, { recursive: true })
  const folder = (kind) => join(store, `${kind}-${now[kind]}`)
  return {
    name: 'kept-shapes',
    enforce: 'pre',
    configResolved(config) {
      root = config.root
    },
    resolveId: (asked) => (asked === name ? id : undefined),
    load(asked) {
      if (asked !== id) return
      now = marks(root)
      const files = []
      const date = new Date()
      for (const kind of Object.keys(calls)) {
        if (existsSync(folder(kind))) utimesSync(folder(kind), date, date)
        const all = readdirSync(store)
          .filter((name) => name.startsWith(kind + '-'))
          .sort((a, b) => statSync(join(store, b)).mtimeMs - statSync(join(store, a)).mtimeMs)
        for (const old of all.slice(versions)) rmSync(join(store, old), { recursive: true })
        if (existsSync(folder(kind)))
          for (const file of readdirSync(folder(kind)))
            if (file.endsWith('.bin'))
              files.push({ url: door + kind + '/' + file, jobs: [parseInt(file)] })
      }
      return `export default ${JSON.stringify(files)}\nexport const later = []\nexport const shapes = []`
    },
    // A worker that has made something hands it over as it is packed, before the page gets it.
    transform(code, file) {
      if (!file.split('?')[0].endsWith('/workshop/build.worker.ts')) return
      return swap(
        code,
        'self.postMessage([result] satisfies Answer, { transfer })',
        `await stageKeep(data.job, result)
    self.postMessage([result] satisfies Answer, { transfer })`,
      ).concat(`
async function stageKeep(job: any, result: any) {
  const { jobs, later } = await import("./jobs.ts")
  const at = [...jobs, ...later].findIndex((one) => JSON.stringify(one) === JSON.stringify(job))
  if (at < 0) return
  const parts: Uint8Array[] = []
  const arrays = result.pack.arrays.map(({ array, size, ...rest }: any) => {
    const { buffer, byteOffset, byteLength } = array
    parts.push(new Uint8Array(buffer, byteOffset, byteLength))
    const type = array.constructor.name
    return { ...rest, type, size, count: array.length / size, wide: size * array.BYTES_PER_ELEMENT, way: 'plain', length: byteLength }
  })
  const text = new TextEncoder().encode(
    JSON.stringify({ ...result, pack: { ...result.pack, arrays } }, (_, v) => (v === Infinity ? 'Infinity' : v)),
  )
  const size = new Uint8Array(4)
  new DataView(size.buffer).setUint32(0, text.length, true)
  const body = new Blob([size, text, ...parts] as BlobPart[])
  await fetch('${door}' + job.kind + '/' + at, { method: 'POST', body }).catch(() => {})
}
`)
    },
    configureServer(server) {
      server.middlewares.use(door, async (request, response) => {
        const [kind, job] = request.url.split('/').filter(Boolean)
        if (request.method === 'GET' && kind in calls && /^\d+\.bin$/.test(job)) {
          response.setHeader('Content-Type', 'application/octet-stream')
          return createReadStream(join(folder(kind), job))
            .on('error', () => response.destroy())
            .pipe(response)
        }
        if (request.method !== 'POST' || !(kind in calls) || !/^\d+$/.test(job)) {
          response.statusCode = 400
          return response.end()
        }
        const parts = []
        for await (const part of request) parts.push(part)
        // Zipped, because the page opens nothing else, but not made smaller, which takes long.
        const data = await promisify(gzip)(Buffer.concat(parts), { level: 1 })
        const to = folder(kind)
        mkdirSync(to, { recursive: true })
        writeFileSync(join(to, job + '.part'), data)
        renameSync(join(to, job + '.part'), join(to, job + '.bin'))
        response.end()
      })
    },
  }
}
