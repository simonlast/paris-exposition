import { raiseNear } from './bedding.ts'
import { cells, type Stretch } from './stretches.ts'
import { leavesOf, packed, shown, standing, tufts } from './tufts.ts'

// Makes the tufts of a hedge beside the page, see stretches.ts.
self.onmessage = ({ data: { name, stretch } }: MessageEvent<{ name: string; stretch: Stretch }>) => {
  const { kind, places, which, dim } = stretch
  const forms = Array.from({ length: 1 + which.reduce((a, b) => Math.max(a, b), 0) }, (_, form) => {
    const { attributes: a, index } = raiseNear(kind, form)
    const three = (from: typeof a.position) =>
      Float32Array.from({ length: 3 * from.count }, (_, i) =>
        from.getComponent(Math.floor(i / 3), i % 3),
      )
    const leaves = leavesOf(
      three(a.position as typeof a.position),
      three(a.normal as typeof a.position),
      (v) => [a.data.getX(v), a.tone.getX(v) ** 2, a.tone.getY(v) ** 2, a.tone.getZ(v) ** 2],
      index!.array,
    )
    // Half as wide as the finest cells is fine enough to begin with, and far fewer than triangles.
    return tufts(leaves, undefined, cells[0] / 1.6)
  })
  const all = standing(forms, places, which, dim)
  const see = shown(all)
  const steps = cells.map((cell) => packed(tufts(all, see, cell)))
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
