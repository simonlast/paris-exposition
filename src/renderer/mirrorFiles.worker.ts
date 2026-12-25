import { arrive } from '../loading/arrive.ts'

// Fetches pictures that mirrors were taken into and cuts them into strips, so that the page
// never waits for a picture to be unpacked and never sends a large one at once.
export type Ask = { id: number; urls: string[]; strip: number }
/** For each strip a part of each picture. */
export type Answer = { id: number; strips?: ImageBitmap[][] }

// The numbers in them are no colours.
const exact: ImageBitmapOptions = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }
async function cut(url: string, strip: number) {
  const response = await arrive(url)
  if (!response.ok) throw Error(`${response.status}`)
  const whole = await createImageBitmap(await response.blob(), exact)
  if (whole.height <= strip) return [whole]
  const strips: ImageBitmap[] = []
  for (let y = 0; y < whole.height; y += strip)
    strips.push(
      await createImageBitmap(whole, 0, y, whole.width, Math.min(strip, whole.height - y), exact),
    )
  whole.close()
  return strips
}
self.onmessage = async ({ data: { id, urls, strip } }: MessageEvent<Ask>) => {
  const post = (answer: Answer, move: Transferable[] = []) =>
    (self as unknown as Worker).postMessage(answer, move)
  try {
    const pictures = await Promise.all(urls.map((url) => cut(url, strip)))
    const strips = pictures[0].map((_, i) => pictures.map((picture) => picture[i]))
    post({ id, strips }, strips.flat())
  } catch (error) {
    console.warn(`No picture from ${urls[0]}: ${error}`)
    post({ id })
  }
}
