import { readCells, type Cells } from './cells.ts'

export type Ask = { id: number; file: Uint8Array; size: number[] }
export type Answer = Cells & { id: number }

self.onmessage = ({ data: { id, file, size } }: MessageEvent<Ask>) => {
  const { light, way } = readCells(file, size)
  const answer: Answer = { id, light, way }
  ;(self as unknown as Worker).postMessage(answer, [light.buffer, way.buffer])
}
