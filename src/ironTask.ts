import * as T from 'three'
import { pedestalLayerCount } from './bridgeCandelabrum.ts'
import { castingLayers } from './bridgeIron.ts'
import type { IronData } from './cast.worker.ts'

// Reserve each geometry before building the street. Both banks must share
// these objects and retain the synchronous construction order for shadows.
export function beginIron() {
  const layers = castingLayers.map(() => new T.BufferGeometry())
  const lamps = Array.from({ length: pedestalLayerCount }, () => new T.BufferGeometry())
  const worker = new Worker(new URL('./cast.worker.ts', import.meta.url), { type: 'module' })
  const ready = new Promise<IronData | Error>((resolve) => {
    worker.onerror = (event) => resolve(new Error(event.message || 'Cannot build bridge ironwork'))
    worker.onmessageerror = () => resolve(new Error('Cannot transfer bridge ironwork'))
    worker.onmessage = (event: MessageEvent<IronData>) => resolve(event.data)
  }).finally(() => worker.terminate())
  async function finish() {
    const data = await ready
    if (data instanceof Error) throw data
    if (data.layers.length !== layers.length || data.lamps.length !== lamps.length)
      throw Error('Incomplete bridge ironwork')
    data.layers.forEach(({ position, color, normal, index, access }, i) => {
      const geometry = layers[i]
      geometry.setAttribute('position', new T.BufferAttribute(position, 3))
      geometry.setAttribute('color', new T.BufferAttribute(color, 3))
      geometry.setIndex(new T.BufferAttribute(index, 1))
      geometry.setAttribute('normal', new T.BufferAttribute(normal, 3, true))
      geometry.setAttribute('access', new T.BufferAttribute(access, 1, true))
    })
    data.lamps.forEach(({ position, color, normal, index, marks, lens }, i) => {
      const geometry = lamps[i]
      geometry.setAttribute('position', new T.BufferAttribute(position, 3))
      geometry.setAttribute(lens ? 'lens' : 'color', new T.BufferAttribute(color, 3))
      geometry.setAttribute('normal', new T.BufferAttribute(normal, 3))
      geometry.setIndex(new T.BufferAttribute(index, 1))
      geometry.userData.marks = marks
    })
  }
  return { layers, lamps, finish }
}
