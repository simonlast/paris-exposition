import * as T from 'three'
import { groundPicture } from '../places/city/groundPicture.ts'
import { inMoserFloor } from '../places/outer/moserPlan.ts'
import { inValley } from '../places/outer/valleyPlan.ts'

// Grass of the gardens beside the two palaces, more than two hectares of it.
// The city's ground picture says where it grows. Blades are laid only round the
// visitor, in cells of small tiles. The shader lets blades down one after the
// other as they get farther away, and the blades of a tile are kept in that order.
// So of every tile only as many are drawn as can stand, and no tile where none can.
export const cell = 6
// West, east, north and south edges.
export const gardens = [
  [-300, -126, -225, -160],
  [126, 366, -300, -156],
] as const
// The lawns of the Champs-Élysées behind the two palaces, seen from the edge of the fair.
export const groves = [-300, 150, -474, -342] as const
const grounds = [...gardens, groves] as const
const reach = 40
export const inGardens = (x: number, z: number, margin: number) =>
  grounds.some(
    ([x0, x1, z0, z1]) => x > x0 - margin && x < x1 + margin && z > z0 - margin && z < z1 + margin,
  )

// The share of the blades that stands at a distance in metres. The same for the shader and here.
export const standingGLSL = '(away<4. ? pow(min(1.,2.4/away),3.95) : .133*pow(min(1.,9./away),1.25))'
export const standing = (away: number) =>
  away < 4 ? Math.min(1, 2.4 / away) ** 3.95 : 0.133 * Math.min(1, 9 / away) ** 1.25
// Beyond this they have all sunk into the turf.
export const gone = 40
// A tile is drawn with the blades that may stand from one of these distances on.
const steps = [0, 2.6, 3, 3.5, 4, 10, 13, 17, 22, 28, 34]
// So many meshes of the first ones are there from the start. What is there then is joined with all
// else, and the card finishes its blades at their corners (joined.ts). A mesh that comes later is
// drawn by itself, dot by dot. That is right for blades farther off: joined, those that are smaller
// than a dot are left out one after the other, and the lawn got thin and dark. What was laid out
// for the last three places is kept, which counts here.
const ready = [3, 3, 3, 4, 64]
const stepAt = (away: number) => steps.filter((from) => from <= away).length - 1
// Cells nearer than this are asked tile by tile.
export const close = 9
// How far the visitor may go before that is done again.
export const slack = 0.3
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

// `tiles` is one full cell with its corner at the origin and every blade of each tile.
export function meadow(scene: T.Scene, tiles: T.InstancedMesh) {
  const grows = growing()
  if (!grows) return () => {}
  const whole = tiles.geometry
  const order = whole.index!.array
  const places = tiles.instanceMatrix.array
  const count = tiles.count
  const middle = Array.from({ length: count }, (_, k) => [places[16 * k + 12], places[16 * k + 14]])
  // The shader knows this grass by the last of these, and lets it grow as the ground picture says.
  const dim = (whole.getAttribute('dim') as T.BufferAttribute).clone()
  for (let k = 0; k < dim.count; k++) dim.setW(k, 1)
  const shapes = steps.map((from) => {
    // Ranks are kept in 127 steps.
    const blades = Math.min(order.length / 3, Math.ceil((order.length / 3) * (standing(from) + 1 / 127)))
    const g = new T.BufferGeometry()
    g.name = whole.name
    g.userData = whole.userData
    g.boundingBox = whole.boundingBox
    g.boundingSphere = whole.boundingSphere
    for (const [name, a] of Object.entries(whole.attributes)) g.setAttribute(name, a)
    g.setAttribute('dim', dim)
    g.setIndex(new T.BufferAttribute(order.slice(0, 3 * blades), 1))
    return g
  })
  // Some come later, so what they are made of must outlast joining.
  ;(scene.userData.later ??= []).push(...shapes)

  // Meshes that are filled with other tiles again and again. All tiles are alike but for their
  // place, so whatever else comes with each is the same for any of them.
  const everywhere = new T.Box3()
  for (const [x0, x1, z0, z1] of grounds)
    everywhere.expandByPoint(new T.Vector3(x0, 0, z0)).expandByPoint(new T.Vector3(x1, 0, z1))
  const reaches = everywhere.getBoundingSphere(new T.Sphere())
  const spare = shapes.map((): T.InstancedMesh[] => [])
  function make(step: number) {
    const mesh = tiles.clone()
    mesh.geometry = shapes[step]
    mesh.instanceMatrix = new T.InstancedBufferAttribute(new Float32Array(16 * count), 16)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.instanceColor = tiles.instanceColor
    mesh.boundingSphere = step < ready.length ? reaches : new T.Sphere()
    mesh.count = 0
    mesh.visible = false
    scene.add(mesh)
    return mesh
  }
  ready.forEach((many, step) => {
    for (let i = 0; i < many; i++) spare[step].push(make(step))
  })
  // Those from the start are used first.
  const early = new Set(spare.flat())
  const put = (mesh: T.InstancedMesh) => {
    mesh.visible = false
    const own = spare[shapes.indexOf(mesh.geometry)]
    if (early.has(mesh)) own.push(mesh)
    else own.unshift(mesh)
  }
  const box = new T.Box3(),
    at = new T.Vector3()
  // `list` has the cell and the tile of each.
  function lay(list: number[][], step: number) {
    const mesh = spare[step].pop() ?? make(step)
    const to = mesh.instanceMatrix.array
    list.forEach(([i, j, k], n) => {
      for (let m = 0; m < 16; m++) to[16 * n + m] = places[16 * k + m]
      to[16 * n + 12] += i * cell
      to[16 * n + 13] += 0.03
      to[16 * n + 14] += j * cell
    })
    mesh.count = list.length
    if (mesh.boundingSphere !== reaches) {
      box.makeEmpty()
      for (let n = 0; n < list.length; n++) box.expandByPoint(at.fromArray(to, 16 * n + 12))
      box.getBoundingSphere(mesh.boundingSphere!)
      mesh.boundingSphere!.radius += 0.6
    }
    mesh.instanceMatrix.clearUpdateRanges()
    mesh.instanceMatrix.addUpdateRange(0, 16 * list.length)
    mesh.instanceMatrix.needsUpdate = true
    mesh.visible = true
    return mesh
  }

  const green = new Map<string, number[][]>()
  const tilesOf = (i: number, j: number) => {
    const key = i + ' ' + j
    let list = green.get(key)
    if (!list) {
      // Only cells that lie in a garden as a whole.
      const inside = grounds.some(
        ([x0, x1, z0, z1]) =>
          i * cell >= x0 && (i + 1) * cell <= x1 && j * cell >= z0 && (j + 1) * cell <= z1,
      )
      list = (inside ? middle : []).flatMap(([x, z], k) =>
        grows(i * cell + x, j * cell + z) ? [[i, j, k]] : [],
      )
      green.set(key, list)
    }
    return list
  }
  // Cells beyond `close`, each one mesh.
  const cells = new Map<string, { mesh: T.InstancedMesh; used: number; step: number }>()
  // The tiles round a visitor. A pool takes its pictures from its own place, so that of the
  // visitor stays meanwhile.
  const rounds: { eye: T.Vector3; meshes: T.InstancedMesh[]; used: number }[] = []
  const span = Math.ceil(gone / cell)
  let turn = 0
  const outside = (v: number, i: number) => Math.max(i * cell - v, 0, v - (i + 1) * cell)

  function layClose(eye: T.Vector3) {
    let round = rounds.find((r) => r.eye.distanceTo(eye) < slack)
    if (!round) {
      if (rounds.length < 3) rounds.push((round = { eye: new T.Vector3(), meshes: [], used: 0 }))
      else round = rounds.reduce((a, b) => (a.used < b.used ? a : b))
      for (const mesh of round.meshes.splice(0)) {
        put(mesh)
      }
      round.eye.copy(eye)
      const [ci, cj] = [Math.floor(eye.x / cell), Math.floor(eye.z / cell)]
      const near = Math.ceil(close / cell)
      const groups = new Map<number, number[][]>()
      for (let i = ci - near; i <= ci + near; i++)
        for (let j = cj - near; j <= cj + near; j++) {
          if (Math.hypot(outside(eye.x, i), outside(eye.z, j)) >= close) continue
          for (const tile of tilesOf(i, j)) {
            const [x, z] = middle[tile[2]]
            const [a, b] = [i * cell + x - eye.x, j * cell + z - eye.z]
            const flat = Math.hypot(Math.max(0, Math.abs(a) - half), Math.max(0, Math.abs(b) - half))
            const step = stepAt(Math.max(0, Math.hypot(flat, Math.max(0, eye.y - 0.15)) - slack))
            // The card leaves out what is behind of all that is joined. The others go by quarters
            // of the compass.
            const side = step < ready.length ? 0 : (a > b ? 1 : 0) + (a > -b ? 2 : 0)
            const group = 4 * step + side
            if (!groups.has(group)) groups.set(group, [])
            groups.get(group)!.push(tile)
          }
        }
      for (const [group, list] of groups)
        for (let n = 0; n < list.length; n += count)
          round.meshes.push(lay(list.slice(n, n + count), group >> 2))
    }
    round.used = turn
    for (const r of rounds) for (const mesh of r.meshes) mesh.visible = r === round
    return round.eye
  }

  return (eye: T.Vector3) => {
    turn++
    const low = eye.y < gone && inGardens(eye.x, eye.z, gone)
    if (low) {
      const from = layClose(eye)
      const [ci, cj] = [Math.floor(eye.x / cell), Math.floor(eye.z / cell)]
      for (let i = ci - span; i <= ci + span; i++)
        for (let j = cj - span; j <= cj + span; j++) {
          const flat = Math.hypot(outside(eye.x, i), outside(eye.z, j))
          // Laid tile by tile already.
          if (Math.hypot(outside(from.x, i), outside(from.z, j)) < close) continue
          const away = Math.hypot(Math.max(0, flat - 0.1), Math.max(0, eye.y - 0.15))
          if (away >= gone) continue
          const list = tilesOf(i, j)
          if (!list.length) continue
          const key = i + ' ' + j,
            step = stepAt(away)
          let own = cells.get(key)
          if (own?.step !== step) {
            if (own) put(own.mesh)
            cells.set(key, (own = { mesh: lay(list, step), used: 0, step }))
          }
          own.used = turn
        }
    } else for (const r of rounds) for (const mesh of r.meshes) mesh.visible = false
    for (const [key, own] of cells) {
      own.mesh.visible = own.used === turn
      // Some pools look from elsewhere in the same frame, so a cell is kept for a while.
      if (turn - own.used < 12) continue
      put(own.mesh)
      cells.delete(key)
    }
  }
}
