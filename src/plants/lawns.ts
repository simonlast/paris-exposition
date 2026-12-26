import * as T from 'three'
import { close, gone, quarter, rounds, slack, standing, stepAt, steps } from './meadow.ts'

// The lawns that are laid by hand, plot by plot. Near the visitor every tile is drawn with the
// blades that can stand at its own distance, as in the gardens of the palaces (meadow.ts). All
// blades stand within a few steps only, and those that lie down cost as much as any other.

// So far from the middle of a tile of size 1 is its outermost root.
const roots = 0.45
// So many tiles to a mesh at most.
const most = 128
const levelAt = (away: number) => (away < 23 ? 1 : 2)
type Form = {
  /** A plot of it. All have the same blades. */
  like: T.InstancedMesh
  /** Its triangles that may stand from each step on. */
  order: T.BufferAttribute[]
  /** Meshes that wait to be filled again. */
  spare: T.InstancedMesh[]
}

// The same shape with other triangles. What it is made of is shared.
function shaped(like: T.BufferGeometry, order: T.BufferAttribute) {
  const g = new T.BufferGeometry()
  g.name = like.name
  g.userData = like.userData
  g.boundingBox = like.boundingBox
  g.boundingSphere = like.boundingSphere
  for (const [name, a] of Object.entries(like.attributes)) g.setAttribute(name, a)
  return g.setIndex(order)
}

/** `plots` holds the meshes of each plot, with all blades, fewer, and fewest. */
export function lawns(scene: T.Scene, plots: T.InstancedMesh[][]) {
  const forms = new Map<T.BufferAttribute, Form>()
  const later: T.BufferGeometry[] = (scene.userData.later ??= [])
  for (const [like] of plots) {
    const { geometry } = like
    const whole = geometry.index!
    if (forms.has(whole)) continue
    const rank = geometry.getAttribute('normal')
    const Whole = whole.array.constructor as Uint32ArrayConstructor
    const order = steps.map((from) => {
      const stand = standing(from) + 0.001
      const kept = whole.array.filter((_, i) => rank.getY(whole.getX(i - (i % 3))) < stand)
      return new T.BufferAttribute(new Whole(kept), 1)
    })
    forms.set(whole, { like, order, spare: [] })
    // Tiles join the scene when a visitor comes near, so what they are made of must outlast joining.
    later.push(...order.map((some) => shaped(geometry, some)))
  }
  const formOf = (plot: T.InstancedMesh) => forms.get(plot.geometry.index!)!

  const owners = new Map<T.InstancedMesh, Form>()
  function make(form: Form) {
    const { like } = form
    const g = shaped(like.geometry, form.order[0])
    const dim = new T.InstancedBufferAttribute(new Uint8Array(4 * most), 4, true)
    g.setAttribute('dim', dim.setUsage(T.DynamicDrawUsage))
    const mesh = new T.InstancedMesh(g, like.material, most)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3 * most), 3)
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    mesh.receiveShadow = like.receiveShadow
    mesh.userData = like.userData
    mesh.layers.mask = like.layers.mask
    mesh.name = like.name
    mesh.boundingSphere = new T.Sphere()
    scene.add(mesh)
    owners.set(mesh, form)
    return mesh
  }
  const partsOf = (mesh: T.InstancedMesh) =>
    [
      mesh.instanceMatrix,
      mesh.instanceColor!,
      mesh.geometry.getAttribute('dim'),
    ] as T.InstancedBufferAttribute[]
  type Tile = { plot: T.InstancedMesh; k: number }
  const box = new T.Box3(),
    at = new T.Vector3()
  function fill(mesh: T.InstancedMesh, list: Tile[]) {
    const parts = partsOf(mesh)
    box.makeEmpty()
    list.forEach(({ plot, k }, n) => {
      partsOf(plot).forEach(({ array, itemSize }, i) => {
        for (let m = 0; m < itemSize; m++) parts[i].array[itemSize * n + m] = array[itemSize * k + m]
      })
      box.expandByPoint(at.fromArray(mesh.instanceMatrix.array, 16 * n + 12))
    })
    for (const part of parts) {
      part.clearUpdateRanges()
      part.addUpdateRange(0, part.itemSize * list.length)
      part.needsUpdate = true
    }
    mesh.count = list.length
    box.getBoundingSphere(mesh.boundingSphere!)
    mesh.boundingSphere!.radius += 0.8
  }

  const awayFrom = (eye: T.Vector3, [{ boundingSphere }]: T.InstancedMesh[]) =>
    eye.distanceTo(boundingSphere!.center) - boundingSphere!.radius
  const laid = rounds(
    (eye) => {
      const groups = new Map<Form, Map<number, Tile[]>>()
      for (const levels of plots) {
        if (awayFrom(eye, levels) >= close) continue
        const [plot] = levels
        const form = formOf(plot)
        if (!groups.has(form)) groups.set(form, new Map())
        const own = groups.get(form)!
        const m = plot.instanceMatrix.array
        for (let k = 0; k < plot.count; k++) {
          const o = 16 * k
          const [x, y, z] = [m[o + 12] - eye.x, m[o + 13] - eye.y, m[o + 14] - eye.z]
          const wide = Math.max(
            Math.hypot(m[o], m[o + 1], m[o + 2]),
            Math.hypot(m[o + 8], m[o + 9], m[o + 10]),
          )
          const away = Math.hypot(x, y, z) - roots * wide - slack
          const group = 4 * stepAt(Math.max(0, away)) + quarter(x, z)
          if (!own.has(group)) own.set(group, [])
          own.get(group)!.push({ plot, k })
        }
      }
      const meshes: T.InstancedMesh[] = []
      for (const [form, own] of groups)
        for (const [group, list] of own)
          for (let n = 0; n < list.length; n += most) {
            const mesh = form.spare.pop() ?? make(form)
            mesh.geometry.setIndex(form.order[group >> 2])
            fill(mesh, list.slice(n, n + most))
            meshes.push(mesh)
          }
      return meshes
    },
    (mesh) => owners.get(mesh)!.spare.push(mesh),
  )
  return (eye: T.Vector3) => {
    const near = plots.some((levels) => awayFrom(eye, levels) < close + slack)
    const from = near ? laid.at(eye) : eye
    if (!near) laid.none()
    for (const levels of plots) {
      const away = awayFrom(eye, levels)
      const level = near && awayFrom(from, levels) < close ? -1 : away < gone ? levelAt(away) : -1
      for (const [i, mesh] of levels.entries()) mesh.visible = i === level
    }
  }
}
