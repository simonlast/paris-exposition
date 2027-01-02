import { halved, type Plain } from './halved.ts'

/** A picture as it lies in its file, and how often to halve it. */
export type Ask = { id: number; file: Blob; flip: boolean; times: number; colour: boolean }
export type Answer = { id: number; plain?: Plain }

const post = (answer: Answer, move: Transferable[] = []) =>
  (self as unknown as Worker).postMessage(answer, move)
async function make({ file, flip, times, colour }: Ask) {
  const image = await createImageBitmap(file, {
    imageOrientation: flip ? 'flipY' : 'from-image',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  })
  const { width, height } = image
  const sheet = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!
  sheet.drawImage(image, 0, 0)
  image.close()
  const { data } = sheet.getImageData(0, 0, width, height)
  // A sheet keeps colours times what covers them, so where a picture is see-through they'd change.
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return
  return halved(data, width, height, times, colour)
}
// One after the other: a large one takes 150 MB for a moment.
let line: Promise<unknown> = Promise.resolve()
self.onmessage = ({ data }: MessageEvent<Ask>) => {
  const { id } = data
  line = line
    .then(() => make(data))
    .then(
      (plain) => post({ id, plain }, plain ? [plain.data.buffer] : []),
      () => post({ id }),
    )
}
