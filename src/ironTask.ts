import * as T from 'three'
import { castingLayers } from './bridgeIron.ts'
import type { IronData } from './cast.worker.ts'

// Reserve each geometry before building the street. Both banks must share
// these objects and retain the synchronous construction order for shadows.
export function beginIron() {
  const layers = castingLayers.map(() => new T.BufferGeometry())
  const worker = new Worker(new URL('./cast.worker.ts', import.meta.url), { type: 'module' })
  const ready = new Promise<IronData | Error>((resolve) => {
    worker.onerror = (event) => resolve(new Error(event.message || 'Cannot build bridge ironwork'))
    worker.onmessageerror = () => resolve(new Error('Cannot transfer bridge ironwork'))
    worker.onmessage = (event: MessageEvent<IronData>) => resolve(event.data)
  }).finally(() => worker.terminate())
  async function finish() {
    const data = await ready
    if (data instanceof Error) throw data
    if (data.length !== layers.length) throw Error('Incomplete bridge ironwork')
    data.forEach(({ position, color, normal, index, access }, i) => {
      const geometry = layers[i]
      geometry.setAttribute('position', new T.BufferAttribute(position, 3))
      geometry.setAttribute('color', new T.BufferAttribute(color, 3))
      geometry.setIndex(new T.BufferAttribute(index, 1))
      geometry.setAttribute('normal', new T.BufferAttribute(normal, 3, true))
      geometry.setAttribute('access', new T.BufferAttribute(access, 1, true))
    })
  }
  return { layers, finish }
}
