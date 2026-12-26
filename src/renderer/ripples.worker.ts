import { rippleLoop } from './rippleLoop.ts'
import { packRipples, type Ripples } from './ripples.ts'
import { swellPictures } from './swell.ts'

self.onmessage = ({ data }: MessageEvent<Ripples>) => {
  const small = packRipples(rippleLoop(data.small)),
    swell = swellPictures(data.swell)
  ;(self as unknown as Worker).postMessage([small, swell], [small.buffer, swell.buffer])
}
