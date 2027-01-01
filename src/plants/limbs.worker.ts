import { woodInLayers, type Limb } from './treeMesh.ts'
import { Packer, type Pack } from '../loading/workshop/pack.ts'

// The limbs of one tree after the other, beside the page (limbs.ts).
export type Order = { tree: number; nodes: Float32Array; wanted: Limb[] }[]
export type Answer = { tree: number; pack: Pack }

self.onmessage = ({ data }: MessageEvent<Order>) => {
  for (const { tree, nodes, wanted } of data) {
    const packer = new Packer()
    packer.add(woodInLayers({ nodes }, wanted))
    const answer: Answer = { tree, pack: packer.pack }
    self.postMessage(answer, { transfer: packer.buffers() })
  }
}
