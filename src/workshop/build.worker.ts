import type { Job, Result } from './jobs.ts'
import { open, unzip } from './stored.ts'
import { again } from '../arrive.ts'

// Unpack a file of finished jobs, or build one here.
export type Order = { url: string } | { job: Job; worn?: number }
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
  try {
    // A trial switch of the page (renderer/worn.ts). It must stand before the shapes are imported.
    if (data.worn) Object.assign(globalThis, { __worn: data.worn })
    const { run } = await again(() => import('./jobs.ts'))
    const { result, transfer } = run(data.job)
    self.postMessage([result] satisfies Answer, { transfer })
  } catch (error) {
    // The page hears of what is thrown outside the promise. Otherwise it waits for ever.
    setTimeout(() => {
      throw error
    })
  }
}
