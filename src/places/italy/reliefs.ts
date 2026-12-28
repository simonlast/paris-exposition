import * as T from 'three'
import { uvSpan } from '../cours/form.ts'
import { lionMask } from './lion.ts'
import { arrive } from '../../loading/arrive.ts'
import { bringsShapes } from '../../loading/workshop/arrivals.ts'

// The carved pictures of the front: two medallions of children at work and the
// flying Victories. Taken from A47919S and A45523S, see research/sculpture.md.
// Each panel is a reduced mesh in the axes of the front, with the normals and
// hollows of the full height field.
// Medallions, Victories, their axes and ribbons, lion heads. The heads were
// gilded, and read as a pale worn gold in A47919S.
export const paints = [0xc6c3bd, 0xc6c3bd, 0xc6c3bd, 0xcfc8b4, 0xbdb7aa]
export type Relief = { geometry: T.BufferGeometry; matrix: T.Matrix4 }
export function decodeReliefs(data: ArrayBuffer): Relief[] {
  const view = new DataView(data)
  let at = 4
  const pad = () => (at += -at & 3)
  const out = Array.from({ length: view.getUint32(0, true) }, (_, k) => {
    const stone = new T.Color(paints[k]).toArray()
    const disc = k < 2
    const count = view.getUint32(at, true),
      faces = view.getUint32(at + 4, true)
    const [x, y, z, unit] = [8, 12, 16, 20].map((o) => view.getFloat32(at + o, true))
    at += 24
    const site = new Int16Array(data.slice(at, (at += count * 6)))
    const normal = new Int8Array(data.slice(at, (at += count * 3)))
    const access = new Uint8Array(data.slice(at, (at += count)))
    pad()
    const index = new Uint16Array(data.slice(at, (at += faces * 6)))
    pad()
    const uv = new Float32Array(count * 2),
      tint = new Uint8Array(count * 3)
    for (let i = 0; i < count; i++) {
      // A medallion is one block. Its middle lies between two joints of the marble, 1.46 m apart,
      // and it is a little narrower than that there, so none runs through the children.
      uv[i * 2] = (disc ? 2.19 + site[i * 3] * unit * 0.8 : x + site[i * 3] * unit) / uvSpan
      uv[i * 2 + 1] = (y + site[i * 3 + 1] * unit) / uvSpan
      // Colours are stored as square roots.
      // The heads are deeply cut and small. Their hollows stay pale in the plates.
      // The Victories lie low and hardly darken in either plate.
      // Between the children of the medallions it is dark (A47919S).
      const floor = k === 4 ? 0.52 : disc ? 0.16 : 0.6
      const seen = access[i] / 255
      const open = floor + (1 - floor) * seen
      for (let j = 0; j < 3; j++) tint[i * 3 + j] = Math.round(255 * Math.sqrt(stone[j] * open))
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(site, 3))
    g.setAttribute('normal', new T.BufferAttribute(normal, 3, true))
    g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    g.setAttribute('color', new T.BufferAttribute(tint, 3, true))
    g.setIndex(new T.BufferAttribute(index, 1))
    return {
      geometry: g,
      matrix: new T.Matrix4().makeScale(unit, unit, unit).setPosition(x, y, z),
    }
  })
  if (at !== data.byteLength) throw Error('Trailing bytes in the Italian reliefs')
  // The solved heads read as flowers. Their masks are modelled in lion.ts.
  out[4] = lionMask(paints[4])
  return out
}
let kept: Relief[] | undefined
export const keptReliefs = () => kept
let load: Promise<void> | undefined
/** The name of the reliefs as they stand, among what a build makes ahead. */
export const standing = 'reliefs of Italy'
// The walk waits for these with its other carvings, then builds in one go. Where they come as they stand,
// nobody needs the panels they are made from.
export function loadReliefs() {
  return (load ??= bringsShapes(standing).then(async (brought) => {
    if (brought) return
    const response = await arrive(new URL('./reliefs.bin', import.meta.url))
    if (!response.ok) throw Error('Cannot load the Italian reliefs')
    kept = decodeReliefs(await response.arrayBuffer())
  }))
}
