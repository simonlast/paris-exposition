import { type Enlarged, enlarged } from './enlarge.ts'

onmessage = async ({ data: [image, width, height] }: MessageEvent<Parameters<typeof enlarged>>) => {
  const large: Enlarged = await enlarged(image, width, height).catch(() => undefined)
  if (large) postMessage(large, { transfer: [large] })
  else postMessage(large)
}
