import { crowded, type CrowdingAsk } from './crowding.ts'

self.onmessage = ({ data }: MessageEvent<CrowdingAsk>) => {
  const told = crowded(data)
  self.postMessage(told, { transfer: [told.blocks.buffer, told.of.buffer, told.share.buffer] })
}
