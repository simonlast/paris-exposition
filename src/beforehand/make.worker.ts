import { make, type Name } from './makers.ts'

self.onmessage = ({ data: name }: MessageEvent<Name>) => {
  const thing = make(name)
  const lists = [thing, ...Object.values(thing)].filter((one) => ArrayBuffer.isView(one))
  self.postMessage({ name, thing }, { transfer: lists.map((list) => list.buffer as ArrayBuffer) })
}
