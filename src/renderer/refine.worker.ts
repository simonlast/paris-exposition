import { cutShape, type Job } from './refine.ts'

self.onmessage = async ({ data }: MessageEvent<Job>) => {
  const cut = await cutShape(data)
  self.postMessage(cut, { transfer: cut ? Object.values(cut).map((a) => a.buffer as ArrayBuffer) : [] })
}
