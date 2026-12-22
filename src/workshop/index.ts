import { jobs, needsFresh, receive, type Result } from './jobs.ts'

// Build the heavy pavilions on spare cores while the pictures load. Await the
// result before district(), whose builders then find their shapes ready. If a
// worker cannot start or a job fails, district() builds that part itself.
export async function openWorkshop() {
  const queue = jobs.slice()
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
      const next = () => {
        const job = queue[0]
        if (job && (fresh || !needsFresh(job))) {
          fresh = false
          return worker.postMessage(queue.shift())
        }
        worker.terminate()
        // Hand over to a new worker if the next job must not reuse this one.
        resolve(job ? bench() : undefined)
      }
      worker.onmessage = ({ data }: MessageEvent<Result>) => {
        receive(data)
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
  await Promise.all(Array.from({ length: Math.min(spare, queue.length) }, bench))
}
