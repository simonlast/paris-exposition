import { inFront } from '../loading/outlook.ts'
import { drawnAt, ratioFor, usual } from '../renderer/dots.ts'

/** The ready-made entrance from the files at `home`, a folder or a list, in front of the scene until that is there. */
export function readyMade(
  home: string,
  ready: () => void,
  went: (x: number, z: number) => void,
  begun: number,
) {
  const worker = new Worker(new URL('./readyMade.worker.ts', import.meta.url), { type: 'module' })
  // As many dots as the scene has at rest and while one moves, or the change to it would show.
  const [wide, high] = [innerWidth, innerHeight]
  const ratio = ratioFor(wide, high, devicePixelRatio, true)
  const size = [Math.floor(wide * ratio), Math.floor(high * ratio)] as const
  const across = Math.sqrt(drawnAt(usual, wide, high, devicePixelRatio))
  const hello = (canvas: OffscreenCanvas) => ({
    canvas,
    size,
    across,
    url: new URL('.', new URL(home, document.baseURI)).href,
    list: /[^/]*$/.exec(home)![0] || undefined,
    files: new URL('.', document.baseURI).href,
    begun: performance.timeOrigin + begun,
  })
  const made = inFront('entrance', worker, hello, ready, went)
  return { ...made, walks: () => made.shows() && !made.ends() }
}
