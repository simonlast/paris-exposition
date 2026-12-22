import stored from 'virtual:shapes'
import type { Answer, Order } from './build.worker.ts'
import { jobs, later, needsFresh, receive } from './jobs.ts'

// Heavy pavilions come ready-made with the build (tools/shapes.mjs). Spare cores
// unpack them while the pictures load, and build whatever has no file. Await
// `unpacked` before promenade() and `done` before pavilions(), whose builders then
// find their shapes ready. If a worker cannot start or a job fails, they build that
// part themselves. With `open`, some work is left for grow(), after the first view.
export function openWorkshop(open = false) {
  const ready = new Set(stored.flatMap((file) => file.jobs))
  const files = stored.slice()
  let closed = stored.length
  let unpack = () => {}
  const unpacked = new Promise<void>((resolve) => (unpack = resolve))
  const queue = jobs.filter((_, i) => !ready.has(i))
  if (!open) queue.unshift(...later)
  const spare = Math.max(2, Math.min(6, (navigator.hardwareConcurrency || 4) - 1))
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
      let file: (typeof files)[0] | undefined
      const order = (order: Order) => worker.postMessage(order)
      // Files first: the bridge waits for them. Building can go on beside it.
      const next = () => {
        if (file && !--closed) unpack()
        file = undefined
        file = files.shift()
        if (file) return order({ url: new URL(file.url, document.baseURI).href })
        const job = queue[0]
        if (job && (fresh || !needsFresh(job))) {
          fresh = false
          queue.shift()
          return order({ job })
        }
        worker.terminate()
        // Hand over to a new worker if the next job must not reuse this one.
        resolve(job ? bench() : undefined)
      }
      worker.onmessage = ({ data }: MessageEvent<Answer>) => {
        if (data === 'missing') queue.push(...file!.jobs.map((i) => jobs[i]))
        else data.forEach(receive)
        next()
      }
      // A worker that failed to load would never answer again. Leave its job
      // to district() and the rest of the queue to the others.
      const stop = (event: Event) => {
        console.warn('A pavilion will be built on the main thread', event)
        worker.terminate()
        resolve()
      }
      worker.onerror = stop
      worker.onmessageerror = stop
      next()
    })
  const all = Promise.all(Array.from({ length: Math.min(spare, queue.length + files.length) }, bench))
  const done = all.then(() => {})
  // Files hold shapes for the bridge too, which is built first. There is nothing to
  // wait for without files, or once no worker is left to open them.
  return {
    unpacked: stored.length ? Promise.race([unpacked, done]) : Promise.resolve(),
    done,
    // The visitor is walking by now, so leave most cores to the picture.
    async grow() {
      await done
      queue.push(...later)
      await Promise.all([bench(), bench()])
    },
  }
}
