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
  for (const file of ['src/marquetry/shape.ts', 'src/marquetry/cut.ts', 'src/marquetry/file.ts'])
    hash.update(readFileSync(join(root, file)))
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
  hash.update(JSON.stringify([job.from, job.count, job.scale, !!job.index, !!job.massed, job.layout]))
  if (job.index) hash.update(job.index.constructor.name).update(bytes(job.index))
  for (const { name, array, size, most, half } of job.numbers)
    hash.update(JSON.stringify([name, array.constructor.name, size, most, !!half])).update(bytes(array))
  return hash.digest('hex').slice(0, 32)
}

/**
 * Cut every job. Answers in their order, with nothing for a shape that has to stay
 * whole. A shape that cannot be cut also stays whole, and is named in `failed`.
 */
export async function cutAll(
  jobs,
  { store = join(root, 'node_modules/.cache/pieces'), days = 14 } = {},
) {
  mkdirSync(store, { recursive: true })
  const made = code()
  const marks = jobs.map((job) => markOf(job, made))
  const answers = new Map()
  const waiting = new Map()
  marks.forEach((mark, i) => {
    if (answers.has(mark) || waiting.has(mark)) return
    const file = join(store, mark)
    if (!existsSync(file)) return waiting.set(mark, jobs[i])
    answers.set(mark, deserialize(readFileSync(file)))
    utimesSync(file, new Date(), new Date())
  })
  const kept = answers.size,
    failed = []
  // The largest first, so that the workers finish together.
  const queue = [...waiting].sort(([, a], [, b]) => b.count - a.count)
  const bench = async () => {
    const worker = new Worker(here)
    try {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const [mark, job] = next
        const { cut, error } = await new Promise((resolve, reject) => {
          worker.once('message', resolve)
          worker.once('error', reject)
          worker.postMessage(job)
        }).finally(() => worker.removeAllListeners('error'))
        answers.set(mark, cut)
        if (error) {
          failed.push({ job: marks.indexOf(mark), error })
          continue
        }
        const file = join(store, mark)
        writeFileSync(file + '.' + process.pid, serialize(cut))
        renameSync(file + '.' + process.pid, file)
      }
    } finally {
      await worker.terminate()
    }
  }
  const cores = Math.max(1, availableParallelism() - 1)
  await Promise.all(Array.from({ length: Math.min(cores, queue.length) }, bench))
  // Two weeks unused is long enough for a branch to come back.
  const old = Date.now() - days * 864e5
  for (const name of readdirSync(store))
    if (statSync(join(store, name)).mtimeMs < old) rmSync(join(store, name), { force: true })
  return { cuts: marks.map((mark) => answers.get(mark)), kept, cut: waiting.size, failed }
}
