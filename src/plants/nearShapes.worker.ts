import type { TypedArray } from 'three'
import { raiseNear, type Species } from './bedding.ts'
import type { Grown } from './nearShapes.ts'

// Grows single plants beside the page, see nearShapes.ts.
self.onmessage = ({ data: { kind, form } }: MessageEvent<{ kind: Species; form: number }>) => {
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
