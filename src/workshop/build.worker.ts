import type { Job, Result } from './jobs.ts'
import { open, unzip } from './stored.ts'

// Unpack a file of finished jobs, or build one here.
export type Order = { url: string } | { job: Job }
export type Answer = Result[] | 'missing'

self.onmessage = async ({ data }: MessageEvent<Order>) => {
  if ('url' in data) {
    try {
      const results = await open(await unzip(data.url))
      const transfer = results.flatMap(({ pack }) =>
        pack.arrays.map((a) => a.array.buffer as ArrayBuffer),
      )
      self.postMessage(results satisfies Answer, { transfer })
    } catch (error) {
      console.warn('Building instead of unpacking', error)
      self.postMessage('missing' satisfies Answer)
    }
    return
  }
  const { run } = await import('./jobs.ts')
  const { result, transfer } = run(data.job)
  self.postMessage([result] satisfies Answer, { transfer })
}
