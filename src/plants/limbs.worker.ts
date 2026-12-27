import { woodGeometry } from './treeMesh.ts'
import { Packer, type Pack } from '../loading/workshop/pack.ts'

// The limbs of one tree after the other, beside the page (limbs.ts).
/** The trees by number, with the thinnest wood, whether it is coarse, and which rings stay. */
export type Order = { tree: number; nodes: Float32Array; wanted: Limb[] }[]
export type Limb = [least: number, coarse: boolean, skip: number]
export type Answer = { tree: number; pack: Pack }

self.onmessage = ({ data }: MessageEvent<Order>) => {
  for (const { tree, nodes, wanted } of data) {
    const packer = new Packer()
    for (const how of wanted) packer.add(woodGeometry({ nodes }, ...how))
    const answer: Answer = { tree, pack: packer.pack }
    self.postMessage(answer, { transfer: packer.buffers() })
  }
}
