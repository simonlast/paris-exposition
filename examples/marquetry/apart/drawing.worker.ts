import { drawing, type Turn } from './drawing.ts'

export type Ask =
  | { canvas: OffscreenCanvas; settings: [number, number, number, object, boolean] }
  | Turn
  | 'take'
  | 'read'

let drawn: Awaited<ReturnType<typeof drawing>>
onmessage = async ({ data }: MessageEvent<Ask>) => {
  if (data === 'take') return postMessage(drawn.take())
  if (data === 'read') return postMessage(await drawn.read())
  if ('yaw' in data) return drawn?.turn(data)
  drawn = await drawing(data.canvas, ...data.settings)
  postMessage('ready')
}
