import { rippleLoop } from './rippleLoop.ts'
import { packRipples, type Ripples } from './ripples.ts'

self.onmessage = ({ data }: MessageEvent<Ripples>) => {
  const bytes = packRipples(data, [rippleLoop(data.small), rippleLoop(data.whole)])
  ;(self as unknown as Worker).postMessage(bytes, [bytes.buffer])
}
