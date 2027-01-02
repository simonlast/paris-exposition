import { owned } from '../../marquetry/handed.ts'
import { make, type Name, type Thing } from './makers.ts'

// Things that are quickly made but large to fetch. Workers make them at every visit while the
// first files come, and the page finds them ready once it builds. What isn't there by then the
// page makes itself, with the same result.
const ready = new Map<Name, unknown>()

// In the order in which the page wants them: the haze, the bridge, then the pavilions.
const arches = (['central', 'south', 'eastern'] as const).flatMap((arch) =>
  [0, 1, 2, 3, 4, 5, 6].map((place): Name => `${arch} ${place}`),
)
const wanted: Name[] = ['haze', 'dumas', ...arches, 'floated', 'drugget', 'grain']

/** Sets workers to it. They end by themselves. On four cores a second one would only take
 * its time from the page. */
export function beginBeforehand(hands = navigator.hardwareConcurrency > 4 ? 2 : 1) {
  if (typeof Worker === 'undefined') return
  const open = [...wanted]
  for (let i = 0; i < hands; i++) {
    const worker = new Worker(new URL('./make.worker.ts', import.meta.url), { type: 'module' })
    const next = () => {
      // What the page made meanwhile nobody wants any more.
      let name = open.shift()
      while (name && gone.has(name)) name = open.shift()
      if (name) worker.postMessage(name)
      else worker.terminate()
    }
    worker.onmessage = ({ data: { name, thing } }: MessageEvent<{ name: Name; thing: unknown }>) => {
      if (!gone.has(name)) ready.set(name, owned(thing))
      next()
    }
    // The page makes what is missing.
    worker.onerror = () => worker.terminate()
    next()
  }
}
const gone = new Set<Name>()

/** What a worker made, or else the page makes now. Whoever asks may keep and change it. */
export function beforehand<N extends Name>(name: N): Thing<N> {
  const found = ready.get(name)
  ready.delete(name)
  gone.add(name)
  return (found ?? make(name)) as Thing<N>
}
