import { level } from '../../renderer/worn.ts'
import { owned } from '../../marquetry/handed.ts'
import type * as T from 'three'
import stored, { later as whole } from 'virtual:shapes'
import type { Answer, Order } from './build.worker.ts'
import { jobs, later, needsFresh, receive, type Job, type Result } from './jobs.ts'
import { probe } from '../../renderer/profiling.ts'
import { neededAt, type Around } from './later.ts'
import { unpack } from './pack.ts'

// Heavy pavilions come ready-made with the build (tools/shapes.mjs). Spare cores
// unpack them while the pictures load, and build whatever has no file. Await
// `unpacked` before promenade() and `done` before pavilions(), whose builders then
// find their shapes ready. If a worker cannot start or a job fails, they build that
// part themselves. With `around`, the place where the site opens, some work is left
// for grow(), after the first view, and large shapes further off come as light
// versions (src/renderer/later.ts).
/** Where the shapes of a job come from: a file and its place there, or done by the page. */
export type From = { url: string; at: number } | { job: number }
// Files name them by their place here.
const every = [...jobs, ...later]
export function openWorkshop(
  around?: Around,
  // Other files than those that came with the build, and whether plants within arm's reach
  // are wanted at once. Otherwise they grow with grow().
  { files: stores = stored, plants = !around }: { files?: typeof stored; plants?: boolean } = {},
) {
  const ready = new Set(stores.flatMap((file) => file.jobs))
  const files: { url: string; jobs?: number[]; whole?: number }[] = [
    ...(stores === stored ? neededAt(around) : []).map((file) => ({
      url: whole[file].url,
      whole: file,
    })),
    // The finishes wait for shapes that are the work of no job, so those come first.
    ...[...stores].sort((a, b) => +!!a.jobs.length - +!!b.jobs.length),
  ]
  let closed = files.length
  // Builders take their shapes once, so wait until the full ones are there too. Where there
  // are none, each file is handed over as it comes.
  const atOnce = files.every((file) => file.whole === undefined)
  const results: { result: Result; from: From }[] = []
  const full = new Map<number, T.BufferGeometry[]>()
  const handOver = () => {
    for (const { result, from } of results.splice(0)) {
      const shapes = receive(result, ({ file, at }) => full.get(file)?.[at])
      probe?.unpacked?.(from, result, shapes)
    }
  }
  let ring = () => {}
  const unpacked = new Promise<void>((resolve) => (ring = resolve))
  const waits = (_: Job, i: number) => !ready.has(i)
  const queue = jobs.filter(waits)
  const grown = later.filter((job) => waits(job, every.indexOf(job)))
  if (plants) queue.unshift(...grown.splice(0))
  const spare = Math.max(2, Math.min(6, (navigator.hardwareConcurrency || 4) - 1))
  // How often a worker that never answered may still be replaced.
  let chances = 4
  const bench = (): Promise<void> =>
    new Promise<void>((resolve) => {
      let worker: Worker
      try {
        worker = new Worker(new URL('./build.worker.ts', import.meta.url), { type: 'module' })
      } catch (error) {
        console.warn('Building on the main thread', error)
        return resolve()
      }
      let fresh = true
      let answered = false
      let job: Job | undefined
      let file: (typeof files)[0] | undefined
      const order = (order: Order) => worker.postMessage(order)
      // Files first: the finishes wait for some. Building can go on beside it.
      const next = () => {
        if (file && !--closed) (handOver(), full.clear(), ring())
        file = undefined
        file = files.shift()
        if (file) return order({ url: new URL(file.url, document.baseURI).href })
        job = queue[0]
        if (job && (fresh || !needsFresh(job))) {
          fresh = false
          queue.shift()
          return order(level ? { job, worn: level } : { job })
        }
        worker.terminate()
        // Hand over to a new worker if the next job must not reuse this one.
        resolve(job ? bench() : undefined)
      }
      worker.onmessage = ({ data }: MessageEvent<Answer>) => {
        // Only the lists of its shapes are large. The rest are thousands of small notes.
        if (data !== 'missing') owned(data.map(({ pack }) => pack.arrays))
        answered = true
        // A light version stays where the full one is missing.
        if (data === 'missing') queue.push(...(file!.jobs ?? []).map((i) => every[i]))
        else if (file?.whole !== undefined) {
          const shapes = data.flatMap(({ pack }) => unpack(pack))
          full.set(file.whole, shapes)
        } else if (file) {
          const { url } = file
          results.push(...data.map((result, at) => ({ result, from: { url, at } })))
          if (atOnce) handOver()
        } else
          data.forEach((result) => {
            const shapes = receive(result)
            probe?.unpacked?.({ job: every.indexOf(job!) }, result, shapes)
          })
        next()
      }
      // A worker that failed to load would never answer again. Another one gets its
      // work. If none starts, leave its job to district() and the rest to the others.
      const stop = (event: Event) => {
        worker.terminate()
        if (!answered && chances-- > 0) {
          if (file) files.unshift(file)
          else if (job) queue.unshift(job)
          return setTimeout(() => resolve(bench()), 1000)
        }
        console.warn('A pavilion will be built on the main thread', event)
        resolve()
      }
      worker.onerror = stop
      worker.onmessageerror = stop
      next()
    })
  const all = Promise.all(Array.from({ length: Math.min(spare, queue.length + files.length) }, bench))
  // Also when a worker died over its file.
  const done = all.then(() => (results.length ? handOver() : undefined))
  // There is nothing to wait for without files, or once no worker is left to open them.
  return {
    unpacked: stores.length ? Promise.race([unpacked, done]) : Promise.resolve(),
    done,
    // The visitor is walking by now, so leave most cores to the picture.
    async grow() {
      await done
      if (!grown.length) return
      queue.push(...grown.splice(0))
      await Promise.all([bench(), bench()])
    },
  }
}
