import type { Answer, Ask } from './mirrorFiles.worker.ts'

// Pictures of what stands round a pool or opposite a shop window, taken when the site was built
// (tools/makeMirrors.mjs), so that a walk past draws nothing for those mirrors. They lie at the
// home of the shapes, and each is named by what is in it.

const home = 'https://paris-exhibition-shapes.simonlast.org/pools/'
/** Where a picture lies, for a page of this address. A test brings its own. */
export function filesOf(name: string) {
  if (name.startsWith('blob:')) return name
  // The home answers only to the site's own address. Elsewhere tools/lightHome.mjs hands them on.
  const away = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
  return new URL(name + '.webp', new URL(away ? './pools/home/' : home, location.href)).href
}

let worker: Worker | undefined,
  asked = 0
const waiting = new Map<number, (strips?: ImageBitmap[][]) => void>()
/** Fetches pictures of one size and unpacks them beside the page, in strips of so many rows. */
export function fetchPictures(urls: string[], strip: number) {
  if (!worker) {
    worker = new Worker(new URL('./mirrorFiles.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data: { id, strips } }: MessageEvent<Answer>) => {
      waiting.get(id)?.(strips)
      waiting.delete(id)
    }
  }
  const id = asked++
  worker.postMessage({ id, urls, strip } satisfies Ask)
  return new Promise<ImageBitmap[][]>((done, fail) =>
    waiting.set(id, (strips) =>
      strips ? done(strips) : fail(Error('Pictures for a mirror are missing')),
    ),
  )
}
