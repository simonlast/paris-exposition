import { castIron } from './bridgeIron.ts'

// Transfer the original typed views. Some have extra capacity in the backing
// allocation. Reconstructing by byte length would expose unwritten vertices.
const layers = castIron().map(({ attributes: a, index }) => ({
  position: a.position.array as Float32Array,
  color: a.color.array as Float32Array,
  normal: a.normal.array as Int16Array,
  access: a.access.array as Uint8Array,
  index: index!.array as Uint16Array | Uint32Array,
}))
export type IronData = typeof layers
self.postMessage(layers, { transfer: layers.flatMap((g) => Object.values(g).map((a) => a.buffer)) })
