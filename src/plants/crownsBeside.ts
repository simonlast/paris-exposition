import type { CrownAnswer, CrownAsk, CrownNews, FormFacts } from './crownWork.ts'

/** A copy that holds nothing but this, as a message takes along the whole buffer. */
const tight = <A extends Uint16Array | Float32Array>(list: A) => list.slice() as A
/**
 * Has a worker for what crownWork.ts works out about these trees. Gives the way to ask it, one
 * thing after the other, or nothing where there are no workers. `lost` is called if it fails.
 */
export function crownsBeside(
  forms: FormFacts[],
  told: (answer: CrownAnswer) => void,
  found: (news: CrownNews) => void,
  lost: () => void,
): ((ask: CrownAsk) => void) | undefined {
  if (typeof Worker === 'undefined') return
  const worker = new Worker(new URL('./crowns.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }: MessageEvent<CrownAnswer | CrownNews>) =>
    'open' in data ? found(data) : told(data)
  worker.onerror = () => {
    worker.terminate()
    lost()
  }
  const own = forms.map((form) => {
    const { buffer, byteOffset, byteLength } = form.leaves
    const leaves = new DataView(buffer.slice(byteOffset, byteOffset + byteLength) as ArrayBuffer)
    return { ...form, leaves, order: tight(form.order), far: tight(form.far), balls: tight(form.balls) }
  })
  worker.postMessage(
    own,
    own.flatMap((form) =>
      [form.leaves, form.order, form.far, form.balls].map((list) => list.buffer as ArrayBuffer),
    ),
  )
  return (ask) => worker.postMessage(ask)
}
