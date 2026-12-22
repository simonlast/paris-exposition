import { run, type Job } from './jobs.ts'

self.onmessage = ({ data }: MessageEvent<Job>) => {
  const { result, transfer } = run(data)
  self.postMessage(result, { transfer })
}
