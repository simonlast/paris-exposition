import { paint, type Paints } from './paint.ts'

onmessage = ({ data }: MessageEvent<Paints>) => {
  const dots = paint(data)
  postMessage(dots, { transfer: [dots.buffer] })
}
