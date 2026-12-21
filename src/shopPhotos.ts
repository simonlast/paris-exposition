import { future } from './future.ts'
import { museumViews } from './shopDisplays.ts'
import { shopFaces } from './shopGuide.ts'

// Place the marker just outside the glass. These photographs have
// identifiable subjects but no accepted comparison cameras. A paired
// plate belongs midway between its windows and receives only one orb.
export const shopPhotos = Array.from(new Set(Object.values(museumViews))).map((id) => {
  const subject = shopFaces.filter((face) => museumViews[face.id] === id)
  const target = future.find((t) => t.id === id)
  if (!target || !subject.length) throw Error('Missing shop photograph ' + id)
  const offset = subject.length > 1 ? 0.13 : 0.78
  const x = subject.reduce((sum, f) => sum + f.x + offset * f.nx, 0) / subject.length
  const z = subject.reduce((sum, f) => sum + f.z + offset * f.nz, 0) / subject.length
  return { target, x, z, normal: subject[0] }
})
