import { unpackSmall } from './files.ts'
import { steps, type Need, type Order, type Read } from './steps.ts'

/** One of the workers that read steps (steps.ts). What it read goes to the page right away. */
export type Begin = { port: MessagePort; packs: boolean; keep: number }

self.onmessage = ({ data }: MessageEvent<Begin>) => {
  const { port, packs, keep } = data
  let files: boolean[] = []
  const obey = steps({
    tell: (need: Need) => port.postMessage(need),
    give: (id: number, read?: Read) =>
      (self as unknown as Worker).postMessage({ id, pieces: read?.pieces }, read?.move ?? []),
    mixed: (shape, step, mix) =>
      (self as unknown as Worker).postMessage({ shape, step, mix }, [mix.buffer]),
    unpack: unpackSmall,
    blocks: (file) => files[file],
    packs,
    keep,
  })
  port.onmessage = ({ data }: MessageEvent<Order | { blocks: boolean[] }>) => {
    if ('blocks' in data) files = data.blocks
    else obey(data)
  }
}
