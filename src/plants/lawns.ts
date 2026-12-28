import * as T from 'three'
import { close, gone, slack, standing } from './meadow.ts'

// The lawns that are laid by hand, plot by plot. Near the visitor every tile is drawn with the
// blades that can stand at its own distance, as in the gardens of the palaces (meadow.ts). All
// blades stand within a few steps only, and those that lie down cost as much as any other.
//
// Each form of grass has a set of tiles for each distance, which is filled again as the visitor
// walks. The sets are there from the start, so that they are joined like all else (joined.ts):
// the card then leaves out tiles that are hidden, and finishes the blades at their corners.

// A tile is drawn with the blades that may stand from one of these distances on.
const steps = [0, 2.6, 3, 3.5, 4, 10]
// So far from the middle of a tile of size 1 is its outermost root.
const roots = 0.45
// A plot as a whole has fewer blades from the second distance on, and none from the last.
const levelAt = (away: number) => (away < 4 ? 0 : away < 23 ? 1 : away < gone ? 2 : -1)

const partsOf = (mesh: T.InstancedMesh) =>
  [
    mesh.instanceMatrix,
    mesh.instanceColor!,
    mesh.geometry.getAttribute('dim'),
  ] as T.InstancedBufferAttribute[]
const wideOf = (m: ArrayLike<number>, o: number) =>
  Math.max(Math.hypot(m[o], m[o + 1], m[o + 2]), Math.hypot(m[o + 8], m[o + 9], m[o + 10]))

// How many tiles lie nearer than the end of each step at most, wherever somebody stands. They are
// counted for squares of the ground, with whatever is as near as that from anywhere in one.
const square = 3
export function mostAt(plots: T.InstancedMesh[]) {
  const reach = close + 2 * Math.max(...plots.map(({ boundingSphere }) => boundingSphere!.radius))
  // Where each tile lies and how wide it is, in squares.
  const tiles: number[] = []
  let [west, north, east, south] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const { instanceMatrix, count } of plots)
    for (let o = 0; o < 16 * count; o += 16) {
      const m = instanceMatrix.array
      const [x, z] = [m[o + 12] / square, m[o + 14] / square]
      tiles.push(x, z, wideOf(m, o))
      west = Math.min(west, x)
      east = Math.max(east, x)
      north = Math.min(north, z)
      south = Math.max(south, z)
    }
  return [...steps.slice(1), reach].map((end) => {
    let far = 0
    for (let n = 0; n < tiles.length; n += 3)
      far = Math.max(far, (end + roots * tiles[n + 2] + slack) / square)
    const [left, top] = [Math.floor(west - far), Math.floor(north - far)]
    const wide = Math.floor(east + far) - left + 1
    const found = new Uint32Array(tiles.length ? wide * (Math.floor(south + far) - top + 1) : 0)
    let most = 0
    for (let n = 0; n < tiles.length; n += 3) {
      const x = tiles[n],
        z = tiles[n + 1],
        far = (end + roots * tiles[n + 2] + slack) / square
      for (let i = Math.floor(x - far); i <= x + far; i++) {
        const dx = Math.max(i - x, 0, x - i - 1)
        const across = far * far - dx * dx
        for (let j = Math.floor(z - far); j <= z + far; j++) {
          const dz = j > z ? j - z : z > j + 1 ? z - j - 1 : 0
          if (dz * dz >= across) continue
          const many = ++found[(j - top) * wide + i - left]
          if (many > most) most = many
        }
      }
    }
    return most
  })
}

// The same grass with only the blades that may stand from some distance on.
function thinned(like: T.BufferGeometry, from: number) {
  const g = new T.BufferGeometry()
  g.name = like.name
  g.userData = like.userData
  g.boundingBox = like.boundingBox
  g.boundingSphere = like.boundingSphere
  for (const [name, a] of Object.entries(like.attributes)) g.setAttribute(name, a)
  const whole = like.index!,
    rank = like.getAttribute('normal'),
    stand = standing(from) + 0.001
  const kept = whole.array.filter((_, i) => rank.getY(whole.getX(i - (i % 3))) < stand)
  return g.setIndex(new T.BufferAttribute(kept, 1))
}

function setsOf(plots: T.InstancedMesh[]) {
  const [like] = plots
  const around = new T.Sphere().copy(like.boundingSphere!)
  for (const { boundingSphere } of plots) around.union(boundingSphere!)
  return mostAt(plots).map((most, i) => {
    const g = thinned(like.geometry, steps[i])
    const dim = new T.InstancedBufferAttribute(new Uint8Array(4 * most), 4, true)
    g.setAttribute('dim', dim.setUsage(T.DynamicDrawUsage))
    const mesh = new T.InstancedMesh(g, like.material, most)
    // That it is filled again is told by how its places are used.
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3 * most), 3)
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    mesh.receiveShadow = like.receiveShadow
    mesh.userData = like.userData
    mesh.layers.mask = like.layers.mask
    mesh.name = `${like.name} from ${steps[i]} m`
    mesh.boundingSphere = around
    mesh.count = 0
    mesh.visible = false
    return mesh
  })
}

const awayFrom = (eye: T.Vector3, { boundingSphere }: T.InstancedMesh) =>
  eye.distanceTo(boundingSphere!.center) - boundingSphere!.radius

/**
 * `plots` holds the meshes of each plot, with all blades, fewer, and fewest. Gives what shows them
 * to an eye. A pool has them plot by plot, as the tiles are laid for the visitor.
 */
export function lawns(scene: T.Scene, plots: T.InstancedMesh[][]) {
  const forms = new Map<T.BufferAttribute, T.InstancedMesh[]>()
  for (const [plot] of plots) {
    const form = plot.geometry.index!
    if (!forms.has(form)) forms.set(form, [])
    forms.get(form)!.push(plot)
  }
  const tiles = [...forms.values()].map((own) => ({ own, sets: setsOf(own) }))
  for (const { sets } of tiles) scene.add(...sets)

  // Where the visitor stood when the tiles were laid.
  const from = new T.Vector3(Infinity, 0, 0)
  function lay(eye: T.Vector3) {
    from.copy(eye)
    for (const { own, sets } of tiles) {
      const filled = sets.map(() => 0)
      const to = sets.map(partsOf)
      for (const plot of own) {
        if (awayFrom(eye, plot) >= close) continue
        const parts = partsOf(plot)
        const m = plot.instanceMatrix.array
        for (let k = 0; k < plot.count; k++) {
          const o = 16 * k
          const away =
            Math.hypot(m[o + 12] - eye.x, m[o + 13] - eye.y, m[o + 14] - eye.z) -
            roots * wideOf(m, o) -
            slack
          let step = steps.length - 1
          while (step && away < steps[step]) step--
          const n = filled[step]++
          parts.forEach(({ array, itemSize }, i) => {
            for (let c = 0; c < itemSize; c++)
              to[step][i].array[itemSize * n + c] = array[itemSize * k + c]
          })
        }
      }
      sets.forEach((mesh, step) => {
        if (!mesh.count && !filled[step]) return
        mesh.count = filled[step]
        for (const part of to[step]) {
          part.clearUpdateRanges()
          part.addUpdateRange(0, part.itemSize * mesh.count)
          part.needsUpdate = true
        }
      })
    }
  }
  return (eye: T.Vector3, forPool = false) => {
    if (!forPool && from.distanceTo(eye) >= slack) lay(eye)
    for (const { sets } of tiles) for (const mesh of sets) mesh.visible = !forPool && mesh.count > 0
    for (const levels of plots) {
      const inTiles = !forPool && awayFrom(from, levels[0]) < close
      const level = inTiles ? -1 : levelAt(awayFrom(eye, levels[0]))
      for (const [i, mesh] of levels.entries()) mesh.visible = i === level
    }
  }
}
