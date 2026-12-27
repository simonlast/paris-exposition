import { unzip } from './arrive.ts'
import { bounceTexels, type Volume } from '../renderer/bounceTexels.ts'

/** What to fetch and unpack, and whether to put it together as a volume of light. */
export type Ask = { id: number; url: string; volume?: Volume }
export type Answer = { id: number; bytes?: Uint8Array<ArrayBuffer> }

const post = (answer: Answer, move: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(answer, move)
self.onmessage = ({ data: { id, url, volume } }: MessageEvent<Ask>) =>
  void unzip(url)
    .then((bytes) => (volume ? bounceTexels(bytes, volume) : bytes))
    .then(
      (bytes) => post({ id, bytes }, [bytes.buffer]),
      () => post({ id }),
    )
