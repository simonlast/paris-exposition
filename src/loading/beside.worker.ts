import { unzip } from './arrive.ts'

/** What to fetch and unpack. */
export type Ask = { id: number; url: string }
export type Answer = { id: number; bytes?: Uint8Array<ArrayBuffer> }

const post = (answer: Answer, move: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(answer, move)
self.onmessage = ({ data: { id, url } }: MessageEvent<Ask>) =>
  void unzip(url).then(
    (bytes) => post({ id, bytes }, [bytes.buffer]),
    () => post({ id }),
  )
