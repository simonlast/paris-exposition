import { inFront } from '../loading/outlook.ts'
import { ratioFor } from '../renderer/dots.ts'

/** The ready-made entrance from the files at `home`, in front of the scene until that is there. */
export function readyMade(
  home: string,
  ready: () => void,
  went: (x: number, z: number) => void,
  begun: number,
) {
  const worker = new Worker(new URL('./readyMade.worker.ts', import.meta.url), { type: 'module' })
  // As many dots as the scene has while one moves, or the change to it would show.
  const [wide, high] = [innerWidth, innerHeight]
  const ratio = ratioFor(wide, high, devicePixelRatio, false)
  const size = [Math.floor(wide * ratio), Math.floor(high * ratio)] as const
  const hello = (canvas: OffscreenCanvas) => ({
    canvas,
    size,
    url: new URL(home, document.baseURI).href,
    files: new URL('.', document.baseURI).href,
    begun: performance.timeOrigin + begun,
  })
  const made = inFront('entrance', worker, hello, ready, went)
  return { ...made, walks: () => made.shows() && !made.ends() }
}
