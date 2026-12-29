import { inFront } from '../loading/outlook.ts'

/** The ready-made entrance from the files at `home`, in front of the scene until that is there. */
export function readyMade(
  home: string,
  ready: () => void,
  went: (x: number, z: number) => void,
  begun: number,
) {
  const worker = new Worker(new URL('./readyMade.worker.ts', import.meta.url), { type: 'module' })
  const hello = (canvas: OffscreenCanvas) => ({
    canvas,
    url: new URL(home, document.baseURI).href,
    files: new URL('.', document.baseURI).href,
    begun: performance.timeOrigin + begun,
  })
  const made = inFront('entrance', worker, hello, ready, went)
  return { ...made, walks: () => made.shows() && !made.ends() }
}
