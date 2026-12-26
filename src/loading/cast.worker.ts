import { castPedestals } from '../places/bridge/bridgeCandelabrum.ts'
import { castIron } from '../places/bridge/bridgeIron.ts'

// Transfer the original typed views. Some have extra capacity in the backing
// allocation. Reconstructing by byte length would expose unwritten vertices.
const layers = castIron().map(({ attributes: a, index }) => ({
  position: a.position.array as Float32Array,
  color: a.color.array as Float32Array,
  normal: a.normal.array as Int16Array,
  access: a.access.array as Uint8Array,
  index: index!.array as Uint16Array | Uint32Array,
}))
const lamps = castPedestals().map(({ attributes: a, index, userData }) => ({
  position: a.position.array as Float32Array,
  lens: !!a.lens,
  color: (a.color ?? a.lens).array as Float32Array,
  normal: a.normal.array as Float32Array,
  index: index!.array as Uint16Array,
  marks: userData.marks,
}))
const data = { layers, lamps }
export type IronData = typeof data
self.postMessage(data, {
  transfer: [
    ...layers.flatMap((g) => Object.values(g).map((a) => a.buffer)),
    ...lamps.flatMap((g) => [g.position.buffer, g.color.buffer, g.normal.buffer, g.index.buffer]),
  ],
})
