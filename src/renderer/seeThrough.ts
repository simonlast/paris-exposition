import * as T from 'three'

// What is seen through is never joined with the solid things, so each small pane of it is a draw
// of its own. Those that share a finish and stay where they are become one mesh here. The order
// within it is fixed, as it is within the copies of one shape.

/** What has more corners than this is worth leaving out by itself when it is out of view. */
const most = 5000

/** Say of a mesh that nobody moves or hides it, so that it may be drawn together with others. */
export const drawTogether = (mesh: T.Mesh) => (mesh.userData.together = true)

const corners = (mesh: T.Mesh) =>
  (mesh.geometry.index ?? mesh.geometry.attributes.position).count *
  (mesh instanceof T.InstancedMesh ? mesh.count : 1)

function fits(mesh: T.Object3D): mesh is T.Mesh<T.BufferGeometry, T.Material> {
  return (
    mesh instanceof T.Mesh &&
    !!mesh.userData.together &&
    !mesh.children.length &&
    mesh.visible &&
    !Array.isArray(mesh.material) &&
    mesh.material.transparent &&
    corners(mesh) <= most &&
    // Something may still be on its way from a file.
    Object.values((mesh.geometry as T.BufferGeometry).attributes).every(
      (a) => a instanceof T.BufferAttribute && a.array.length === a.count * a.itemSize,
    )
  )
}

const kind = (mesh: T.Mesh<T.BufferGeometry, T.Material>) =>
  [
    mesh.material.uuid,
    mesh.geometry.name,
    mesh instanceof T.InstancedMesh ? 'copies' + !!mesh.instanceColor : '',
    mesh.customDepthMaterial?.uuid,
    mesh.layers.mask,
    mesh.renderOrder,
    mesh.castShadow,
    mesh.receiveShadow,
    !!mesh.userData.sheer,
    ...Object.entries(mesh.geometry.attributes)
      .map(([name, a]) => name + a.itemSize + a.array.constructor.name + a.normalized)
      .sort(),
  ].join()

/** Joins the marked meshes of a scene. Asks for world matrices that are up to date. */
export function joinSeeThrough(scene: T.Scene) {
  const kinds = new Map<string, T.Mesh<T.BufferGeometry, T.Material>[]>()
  for (const mesh of scene.children) {
    if (!fits(mesh)) continue
    const key = kind(mesh)
    const list = kinds.get(key)
    if (list) list.push(mesh)
    else kinds.set(key, [mesh])
  }
  for (const list of kinds.values()) {
    if (list.length < 2) continue
    const joined = join(list)
    scene.remove(...list)
    scene.add(joined)
    joined.updateMatrixWorld(true)
  }
}

function join(list: T.Mesh<T.BufferGeometry, T.Material>[]) {
  const [first] = list
  const each = list.flatMap((mesh) =>
    Array.from({ length: mesh instanceof T.InstancedMesh ? mesh.count : 1 }, (_, copy) => ({
      mesh,
      copy,
    })),
  )
  const geometry = new T.BufferGeometry()
  geometry.name = first.geometry.name
  const total = each.reduce((sum, { mesh }) => sum + mesh.geometry.attributes.position.count, 0)
  const index = new Uint32Array(list.reduce((sum, mesh) => sum + corners(mesh), 0))
  const made = Object.fromEntries(
    Object.entries(first.geometry.attributes).map(([name, a]) => {
      // Places in the whole scene need all their digits, and so do colours that are multiplied.
      const exact = name === 'position' || (name === 'color' && first instanceof T.InstancedMesh)
      const held = name === 'position' ? 3 : a.itemSize
      const Kind = exact ? Float32Array : (a.array.constructor as Float32ArrayConstructor)
      const to = new T.BufferAttribute(new Kind(held * total), held, !exact && a.normalized)
      geometry.setAttribute(name, to)
      return [name, to]
    }),
  )
  const place = new T.Matrix4(),
    turn = new T.Matrix3(),
    at = new T.Vector3(),
    tint = new T.Color()
  let vertices = 0,
    written = 0
  for (const { mesh, copy } of each) {
    const { attributes, index: own } = mesh.geometry
    place.copy(mesh.matrixWorld)
    tint.setScalar(1)
    if (mesh instanceof T.InstancedMesh) {
      mesh.getMatrixAt(copy, place)
      place.premultiply(mesh.matrixWorld)
      if (mesh.instanceColor) mesh.getColorAt(copy, tint)
    }
    turn.getNormalMatrix(place)
    const { count } = attributes.position
    for (const [name, a] of Object.entries(attributes)) {
      const to = made[name]
      for (let i = 0; i < count; i++) {
        const v = vertices + i
        if (name === 'position')
          to.setXYZ(v, ...at.fromBufferAttribute(a, i).applyMatrix4(place).toArray())
        else {
          for (let k = 0; k < a.itemSize; k++) to.setComponent(v, k, a.getComponent(i, k))
          if (name === 'normal')
            to.setXYZ(v, ...at.fromBufferAttribute(a, i).applyMatrix3(turn).normalize().toArray())
          if (name === 'color') to.setXYZ(v, a.getX(i) * tint.r, a.getY(i) * tint.g, a.getZ(i) * tint.b)
        }
      }
    }
    const some = own?.count ?? count,
      // A mirrored mesh keeps its front. Of a mirrored copy the back is drawn as its front, also here.
      flip = mesh.matrixWorld.determinant() < 0
    for (let i = 0; i < some; i++) {
      const from = flip && i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i
      index[written++] = vertices + (own ? own.getX(from) : from)
    }
    vertices += count
  }
  geometry.setIndex(new T.BufferAttribute(index, 1))
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  // One copy where there were several, so that it needs no shader that they didn't.
  const mesh =
    first instanceof T.InstancedMesh
      ? new T.InstancedMesh(geometry, first.material, 1)
      : new T.Mesh(geometry, first.material)
  if (mesh instanceof T.InstancedMesh) {
    mesh.setMatrixAt(0, new T.Matrix4())
    if ((first as T.InstancedMesh).instanceColor) mesh.setColorAt(0, new T.Color(1, 1, 1))
  }
  mesh.name = list.find((one) => one.name)?.name ?? ''
  mesh.castShadow = first.castShadow
  mesh.receiveShadow = first.receiveShadow
  mesh.customDepthMaterial = first.customDepthMaterial
  mesh.layers.mask = first.layers.mask
  // A mesh this wide has no distance of its own, so its turn among other clear things would change
  // while the visitor looks around. It goes first: whatever stands before a pane is drawn over it.
  mesh.renderOrder = Math.min(first.renderOrder, -1)
  Object.assign(mesh.userData, first.userData)
  return mesh
}
