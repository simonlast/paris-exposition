import { cutShape, type Job } from './shape.ts'

self.onmessage = async ({ data }: MessageEvent<Job>) => {
  const cut = await cutShape(data)
  self.postMessage(cut, { transfer: cut ? [cut.head.buffer, cut.body.buffer] : [] })
}
