import { arrive } from '../arrive.ts'
import type { Strips } from './poolFiles.ts'

// Fetches the two pictures of a pool and cuts them into strips, so that the page never waits
// for a picture to be unpacked and never sends a whole one at once.
export type Ask = { id: number; sight: string; far: string; strip: number }
export type Answer = { id: number; strips?: Strips }

// The numbers in them are no colours.
const exact: ImageBitmapOptions = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }
async function cut(url: string, strip: number) {
  const response = await arrive(url)
  if (!response.ok) throw Error(`${response.status}`)
  const whole = await createImageBitmap(await response.blob(), exact)
  const strips: ImageBitmap[] = []
  for (let y = 0; y < whole.height; y += strip)
    strips.push(
      await createImageBitmap(whole, 0, y, whole.width, Math.min(strip, whole.height - y), exact),
    )
  whole.close()
  return strips
}
self.onmessage = async ({ data: { id, sight, far, strip } }: MessageEvent<Ask>) => {
  const post = (answer: Answer, move: Transferable[] = []) =>
    (self as unknown as Worker).postMessage(answer, move)
  try {
    const [lights, distances] = await Promise.all([cut(sight, strip), cut(far, strip)])
    const strips = lights.map((light, i) => ({ sight: light, far: distances[i] }))
    post(
      { id, strips },
      strips.flatMap((s) => [s.sight, s.far]),
    )
  } catch (error) {
    console.warn(`No pictures from ${sight}: ${error}`)
    post({ id })
  }
}
