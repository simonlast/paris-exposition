// Cut shapes into pieces (src/marquetry/shape.ts) ahead of time, on all cores but
// one. Cutting the whole fair takes many minutes, so every result is kept in
// node_modules/.cache/pieces under a mark of what went in: the numbers of the shape
// and the code that cuts. Only what changed is cut again.
import { createHash } from 'node:crypto'
import {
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
import { availableParallelism } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deserialize, serialize } from 'node:v8'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'

const here = fileURLToPath(import.meta.url)
const root = fileURLToPath(new URL('..', import.meta.url))
const bytes = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength)

if (!isMainThread && parentPort) {
  const { cutShape } = await import('../src/marquetry/shape.ts')
  parentPort.on('message', async (job) => {
    try {
      parentPort.postMessage({ cut: await cutShape(job) })
    } catch (error) {
      parentPort.postMessage({ error: error.message })
    }
  })
}

const code = () => {
  const hash = createHash('sha256')
  for (const file of ['shape', 'cut', 'measure', 'likeness', 'exposed', 'pairs'])
    hash.update(readFileSync(join(root, `src/marquetry/${file}.ts`)))
  // How pieces are written. How they are read comes behind that and changes no file.
  const [writes, reads] = readFileSync(join(root, 'src/marquetry/file.ts'), 'utf8').split(
    '/** Read a head. */',
  )
  if (!reads) throw Error('Cannot tell writing from reading in src/marquetry/file.ts')
  hash.update(writes)
  // The version that cuts, as installed.
  const folder = import.meta
    .resolve('meshoptimizer')
    .replace(/(\/node_modules\/meshoptimizer\/).*/, '$1')
  const { version } = JSON.parse(readFileSync(new URL('package.json', folder)))
  return hash.update(version).digest('hex')
}
/** What a job is known by. `made` stands for the code that cuts. */
export function markOf(job, made) {
  const hash = createHash('sha256').update(made)
  hash.update(JSON.stringify([job.from, job.count, job.scale, !!job.index, job.massed, job.layout]))
  if (job.index) hash.update(job.index.constructor.name).update(bytes(job.index))
  for (const { name, array, size, most, half } of job.numbers)
    hash.update(JSON.stringify([name, array.constructor.name, size, most, !!half])).update(bytes(array))
  return hash.digest('hex').slice(0, 32)
}

/**
 * Workers that cut one job after another. `cut` gives the mark under which the answer lies
 * in the store and whether it was there already. `read` gives the answer, with nothing for
 * a shape that has to stay whole.
 */
export function bench({
  store = join(root, 'node_modules/.cache/pieces'),
  days = 14,
  hands = Math.max(1, availableParallelism() - 1),
  // Shapes that another machine has cut (cutBefore.mjs).
  before,
} = {}) {
  mkdirSync(store, { recursive: true })
  const made = code()
  const doing = new Map()
  const free = [],
    waiting = []
  let all = 0
  const put = (mark, cut) => {
    const file = join(store, mark)
    writeFileSync(file + '.' + process.pid, serialize(cut))
    renameSync(file + '.' + process.pid, file)
  }
  const next = () => {
    while (waiting.length && (free.length || all < hands)) {
      const worker = free.pop() ?? (all++, new Worker(here))
      const { mark, job, resolve, reject } = waiting.shift()
      const end = (then) => {
        worker.removeAllListeners('message')
        worker.removeAllListeners('error')
        then()
        next()
      }
      worker.once('error', (error) => {
        all--
        end(() => reject(error))
      })
      worker.once('message', ({ cut, error }) => {
        free.push(worker)
        end(() => {
          if (error) return reject(Error(error))
          put(mark, cut)
          resolve()
        })
      })
      worker.postMessage(job)
    }
  }
  return {
    async cut(job) {
      const mark = markOf(job, made)
      const file = join(store, mark)
      if (!doing.has(mark) && existsSync(file)) {
        utimesSync(file, new Date(), new Date())
        return { mark, kept: true }
      }
      const kept = doing.has(mark)
      if (!kept)
        doing.set(
          mark,
          (async () => {
            // One that can't be fetched is cut here.
            const known = await before?.read(mark).catch(() => {})
            if (known) return void put(mark, known.cut)
            await new Promise((resolve, reject) => {
              waiting.push({ mark, job, resolve, reject })
              next()
            })
          })(),
        )
      await doing.get(mark)
      return { mark, kept }
    },
    read: (mark) => deserialize(readFileSync(join(store, mark))),
    async end() {
      await Promise.all(free.map((worker) => worker.terminate()))
      // Two weeks unused is long enough for a branch to come back.
      const old = Date.now() - days * 864e5
      for (const name of readdirSync(store))
        if (statSync(join(store, name)).mtimeMs < old) rmSync(join(store, name), { force: true })
    },
  }
}
