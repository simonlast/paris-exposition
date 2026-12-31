import type { TypedArray } from 'three'
import { raiseNear, type Species } from './bedding.ts'
import type { Grown } from './nearShapes.ts'
import type { Stretch } from './stretches.ts'
import { tuftsOf } from './tuftsOf.ts'

// Grows single plants beside the page (nearShapes.ts), and makes the tufts of whole hedges (stretches.ts).
// One file for both, as each needs the plants, which start both, and Vite takes no circle of two workers.
type Plant = { kind: Species; form: number }
type Hedge = { name: string; stretch: Stretch }
self.onmessage = ({ data }: MessageEvent<Plant | Hedge>) => ('stretch' in data ? tuft(data) : grow(data))

function tuft({ name, stretch }: Hedge) {
  const steps = tuftsOf(stretch)
  self.postMessage(
    { name, steps },
    {
      transfer: steps.flatMap(({ place, face, tone }) => [
        place.buffer,
        face.buffer,
        tone.buffer,
      ]) as Transferable[],
    },
  )
}
function grow({ kind, form }: Plant) {
  const g = raiseNear(kind, form)
  const grown: Grown = {
    kind,
    form,
    lists: Object.entries(g.attributes).map(([name, a]) => [
      name,
      a.array as TypedArray,
      a.itemSize,
      a.normalized,
    ]),
    index: g.index!.array as TypedArray,
  }
  self.postMessage(grown, {
    transfer: [grown.index, ...grown.lists.map(([, array]) => array)].map(
      ({ buffer }) => buffer as ArrayBuffer,
    ),
  })
}
