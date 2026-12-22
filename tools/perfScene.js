// Runs in the page beside the app and shares its copy of three. Time one view
// with each part of the scene hidden in turn. The difference is what it costs.
import * as T from 'three'
import { joinedIn } from '/src/renderer/joined.ts'
let scene
const add = T.Object3D.prototype.add
T.Object3D.prototype.add = function (...children) {
  if (this.isScene) scene = this
  return add.apply(this, children)
}

export const sceneOf = () => scene

const city = /^(Paris houses|monument|horizon)$|^paris-/
function part(mesh) {
  const m = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
  const key = m.customProgramCacheKey?.() ?? ''
  if (city.test(m.name) || city.test(key)) return 'city backdrop'
  if (m.alphaTest > 0 || m.alphaToCoverage) return 'leaves and cutouts'
  if (/^(ground|loose)-/.test(key)) return 'ground'
  if (m.isShaderMaterial) return 'sky, water and other shaders'
  if (m.vertexColors) return 'vertex-painted buildings'
  if (mesh.isInstancedMesh) return 'instanced buildings'
  return 'other meshes'
}

export function parts() {
  const found = {}
  scene.traverse((o) => {
    if (!o.isMesh) return
    const row = (found[part(o)] ??= { meshes: [], triangles: 0 })
    row.meshes.push(o)
    const g = o.geometry
    row.triangles += ((g.index ?? g.attributes.position).count / 3) * (o.isInstancedMesh ? o.count : 1)
  })
  return found
}

// Every mesh of the scene and every part of a joined one, with a name to know it
// by: its own, or else the key of its finish.
export function meshes() {
  const list = []
  const add = (mesh) => {
    if (!mesh.material) return
    const m = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
    const finish = m.customProgramCacheKey?.() ?? ''
    const kind = mesh.name.startsWith('Bedding') ? mesh.name : finish + ' ' + mesh.name
    list.push({ mesh, kind, mask: mesh.layers.mask })
  }
  scene.traverse((o) => o.isMesh && !o.name.startsWith('joined ') && add(o))
  for (const { items } of joinedIn(scene)?.groups ?? []) for (const { mesh } of items) add(mesh)
  return list
}
