import * as T from 'three'
import { plainly } from '../marquetry/plain.ts'
import { groundPicture } from '../places/city/groundPicture.ts'
import { inMoserFloor } from '../places/outer/moserPlan.ts'
import { cutting } from '../renderer/cutting.ts'
import { inValley } from '../world/sunkenGarden.ts'
import { bladesOf, plainOff } from './blades.ts'

// Grass of the gardens beside the two palaces, and of the lawns behind them, ten hectares in all. The
// city's ground picture says where it grows. A cell of many small tiles is one shape that brings its own
// levels (blades.ts), and stands on every cell where there is any green. Between the green of one cell the
// shader lets no blade stand.
export const cell = 6
// West, east, north and south edges.
export const gardens = [
  [-300, -126, -225, -160],
  [126, 366, -300, -156],
] as const
// The lawns of the Champs-Élysées behind the two palaces, seen from the edge of the fair.
export const groves = [-300, 150, -474, -342] as const
const grounds = [...gardens, groves] as const
export const inGardens = (x: number, z: number, margin: number) =>
  grounds.some(
    ([x0, x1, z0, z1]) => x > x0 - margin && x < x1 + margin && z > z0 - margin && z < z1 + margin,
  )

// Half of a tile, with the blades that lean over its edge.
const half = 0.37
// The shader wants more green than this in the ground picture, of 255.
const bare = 102

// Where grass may grow, as fine as the ground picture knows it.
function growing() {
  const picture = groundPicture.value?.image as
    (CanvasImageSource & { width: number; height: number }) | undefined
  if (!picture || typeof OffscreenCanvas === 'undefined') return
  const scale = [picture.width / 3900, picture.height / 3000]
  const parts = grounds.map(([x0, x1, z0, z1]) => {
    const left = Math.floor((x0 + 1950) * scale[0]) - 1,
      top = Math.floor((z0 + 1650) * scale[1]) - 1
    const w = Math.ceil((x1 + 1950) * scale[0]) + 2 - left,
      h = Math.ceil((z1 + 1650) * scale[1]) + 2 - top
    const page = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!
    page.drawImage(picture, left, top, w, h, 0, 0, w, h)
    return { x0, x1, z0, z1, left, top, w, h, data: page.getImageData(0, 0, w, h).data }
  })
  return (x: number, z: number) => {
    const g = parts.find((g) => x >= g.x0 && x <= g.x1 && z >= g.z0 && z <= g.z1)
    if (!g) return false
    // Every dot that the card may blend anywhere on the tile.
    const from = (v: number, off: number, size: number) =>
      Math.max(0, Math.floor((v - half) * size + off - 0.5))
    const to = (v: number, off: number, size: number, most: number) =>
      Math.min(most - 1, Math.floor((v + half) * size + off + 0.5))
    const [ox, oz] = [1950 * scale[0] - g.left, 1650 * scale[1] - g.top]
    for (let j = from(z, oz, scale[1]); j <= to(z, oz, scale[1], g.h); j++)
      for (let i = from(x, ox, scale[0]); i <= to(x, ox, scale[0], g.w); i++)
        if (g.data[4 * (j * g.w + i) + 1] > bare)
          return ![inMoserFloor, inValley].some((sunk) =>
            [-half, half].every((a) => [-half, half].every((b) => sunk(x + a, z + b))),
          )
    return false
  }
}

/**
 * `tiles` is one full cell with its corner at the origin and every blade of each tile. Gives what follows an
 * eye on a page without WebGPU.
 */
export function meadow(scene: T.Scene, tiles: T.InstancedMesh) {
  const grows = growing()
  if (!grows) return () => {}
  const { geometry, count } = tiles
  ;(scene.userData.later ??= []).push(geometry)
  const turn = new T.Quaternion(),
    at = new T.Vector3(),
    size = new T.Vector3(),
    matrix = new T.Matrix4()
  const middle = Array.from({ length: count }, (_, k) => {
    tiles.getMatrixAt(k, matrix)
    matrix.decompose(at, turn, size)
    const quarters = Math.round((2 * Math.atan2(turn.y, turn.w)) / (Math.PI / 2))
    return { x: at.x, z: at.z, quarters: (quarters + 4) % 4 }
  })
  // All tiles are of one size, which the cells take over.
  const { shape, plain } = bladesOf(
    geometry,
    middle.map(({ x, z, quarters }) => ({ x: x / size.x, z: z / size.z, quarters })),
  )
  const green: [number, number][] = []
  // Only cells that lie in a garden as a whole.
  for (const [x0, x1, z0, z1] of grounds)
    for (let i = Math.ceil(x0 / cell); (i + 1) * cell <= x1; i++)
      for (let j = Math.ceil(z0 / cell); (j + 1) * cell <= z1; j++)
        if (middle.some(({ x, z }) => grows(i * cell + x, j * cell + z))) green.push([i, j])
  const mesh = new T.InstancedMesh(shape, tiles.material, green.length)
  matrix.makeScale(size.x, size.y, size.z)
  const white = new T.Color(1, 1, 1)
  green.forEach(([i, j], n) => {
    mesh.setMatrixAt(n, matrix.setPosition(i * cell, 0.03, j * cell))
    mesh.setColorAt(n, white)
  })
  // The shader knows this grass by the last of these, and lets it grow as the ground picture says.
  const own = (geometry.getAttribute('dim') as T.BufferAttribute).array
  const dim = new Uint8Array(4 * green.length)
  for (let n = 0; n < green.length; n++) dim.set([own[0], own[1], own[2], 255], 4 * n)
  shape.setAttribute('dim', new T.InstancedBufferAttribute(dim, 4, true))
  mesh.receiveShadow = tiles.receiveShadow
  mesh.userData = tiles.userData
  mesh.layers.mask = tiles.layers.mask
  mesh.name = tiles.name + ' of the gardens'
  mesh.computeBoundingSphere()
  scene.add(mesh)
  if (cutting) return () => {}
  const follow = plainly(scene, mesh, plain)
  return (eye: T.Vector3, view: T.Frustum) => follow(eye, view, plainOff)
}
