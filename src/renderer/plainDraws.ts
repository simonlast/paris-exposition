import * as T from 'three'
import type { Card, PlainList } from '../marquetry/gl.ts'

// Three works out for every object in every picture what it needs: which program, which
// numbers, which pictures. For most the answer is that of the last picture. So look at what
// it is made from, which is some fifty numbers, and only ask three if one of them is another.

type Known = {
  n: number
  geometry: T.BufferGeometry
  attributes: unknown[]
  numbers: Float64Array
}
type Watched = { name: string; uniform: { value: unknown } }[]
type Mesh = T.InstancedMesh & { material: T.Material }

/** What the camera changes for all, and for each by where it stands. */
const handed = ['modelViewMatrix', 'normalMatrix']
// What three itself knows of a finish. All else in it was added by us.
const usual = new Set(Object.values(T.ShaderLib).flatMap(({ uniforms }) => Object.keys(uniforms)))
const maps = [
  'map',
  'alphaMap',
  'normalMap',
  'bumpMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'aoMap',
  'lightMap',
  'envMap',
  'displacementMap',
] as const

export function plainDraws(renderer: T.WebGLRenderer, card: Card, likely: string[]) {
  const make = renderer.renderBufferDirect
  // What each list knows of an object. A change has to be seen by every one of them.
  type List = PlainList & { known: WeakMap<T.Object3D, Map<string, Known>> }
  const lists = new WeakMap<object, List>()
  const added = new WeakMap<T.Material, { version: number; of: object; watched: Watched }>()
  const { properties } = renderer as unknown as {
    properties: { get(of: unknown): { uniforms?: Record<string, { value: unknown }> } }
  }
  let ids = 0,
    camera: T.Camera | undefined,
    list: List | undefined
  // Numbers as they are now, and names for those that may change for all.
  let now = new Float64Array(256),
    names: (string | undefined)[] = [],
    many = 0
  function put(n: number) {
    if (many === now.length) {
      const more = new Float64Array(2 * many)
      more.set(now)
      now = more
    }
    now[many++] = n
  }
  const picture = (t: unknown) => {
    const texture = t as T.Texture | null | undefined
    put(texture?.id ?? -1)
    put(texture?.version ?? -1)
  }
  // Tells whether the value is one that can be looked at.
  function value(of: unknown): boolean {
    if (typeof of === 'number') put(of)
    else if (typeof of === 'boolean') put(+of)
    else if (of === null || of === undefined) put(NaN)
    else if ((of as T.Texture).isTexture) picture(of)
    else if (Array.isArray(of) || ArrayBuffer.isView(of)) {
      const all = of as unknown as ArrayLike<unknown>
      if (all.length > 64) return false
      for (let i = 0; i < all.length; i++) if (!value(all[i])) return false
    } else if ((of as T.Matrix4).elements) for (const n of (of as T.Matrix4).elements) put(n)
    else {
      const v = of as Record<string, unknown>
      const before = many
      for (const k of parts) if (typeof v[k] === 'number') put(v[k] as number)
      return many > before
    }
    return true
  }
  function watchedOf(material: T.Material) {
    const { uniforms } = properties.get(material)
    if (!uniforms) return
    const before = added.get(material)
    if (before?.of === uniforms && before.version === material.version) return before.watched
    const own = (material as T.ShaderMaterial).isShaderMaterial
    const watched = Object.entries(uniforms)
      .filter(([name]) => own || !usual.has(name))
      .map(([name, uniform]) => ({ name, uniform }))
    added.set(material, { version: material.version, of: uniforms, watched })
    return watched
  }
  /** Write down all that the draw is made from. */
  function look(geometry: T.BufferGeometry, material: T.Material, mesh: Mesh, group: T.GeometryGroup) {
    many = 0
    names.length = 0
    const { elements } = mesh.matrixWorld
    for (let i = 0; i < 16; i++) put(elements[i])
    const { drawRange, index } = geometry
    put(mesh.count ?? 1)
    put(+mesh.receiveShadow)
    put(drawRange.start)
    put(drawRange.count)
    put(index ? index.count : (geometry.attributes.position?.count ?? 0))
    put((geometry as T.InstancedBufferGeometry).instanceCount ?? -1)
    put(group?.start ?? -1)
    put(group?.count ?? -1)
    const m = material as T.MeshPhysicalMaterial
    put(m.version)
    put(m.side)
    put(+m.transparent)
    put(m.blending)
    put(+m.depthWrite)
    put(+m.depthTest)
    put(m.opacity)
    put(m.alphaTest)
    put(+m.polygonOffset)
    put(m.polygonOffsetFactor)
    put(m.polygonOffsetUnits)
    if (m.color) value(m.color)
    if (m.isMeshStandardMaterial) {
      value(m.emissive)
      put(m.emissiveIntensity)
      put(m.roughness)
      put(m.metalness)
      put(m.envMapIntensity)
      put(m.aoMapIntensity)
      put(m.lightMapIntensity)
      put(m.normalScale.x)
      put(m.normalScale.y)
    }
    for (const name of maps) if (m[name]) picture(m[name])
    const watched = watchedOf(material)
    if (!watched) return false
    for (const { name, uniform } of watched) {
      const from = many
      if (!value(uniform.value)) return false
      for (let i = from; i < many; i++) names[i] = name
    }
    return true
  }
  // Whether that is what it was, but for what changes for all. Takes it over.
  function same({ numbers }: Known) {
    if (numbers.length !== many) return false
    let alike = true
    for (let i = 0; i < many; i++) {
      if (numbers[i] === now[i] || (numbers[i] !== numbers[i] && now[i] !== now[i])) continue
      numbers[i] = now[i]
      const name = names[i]
      if (!name || !list!.shares(name)) alike = false
    }
    return alike
  }
  function hold(k: Known, geometry: T.BufferGeometry, mesh: Mesh) {
    let i = 0,
      alike = k.geometry === geometry
    k.geometry = geometry
    const one = (a: unknown) => {
      if (k.attributes[i] !== a) {
        k.attributes[i] = a
        alike = false
      }
      i++
    }
    for (const name in geometry.attributes) one(geometry.attributes[name])
    one(geometry.index)
    one(mesh.instanceMatrix)
    one(mesh.instanceColor)
    if (k.attributes.length !== i) {
      k.attributes.length = i
      alike = false
    }
    return alike
  }
  const skips = new WeakSet<T.Object3D>()
  renderer.renderBufferDirect = function (eye, scene, geometry, material, object, group) {
    const usual = () => make.call(renderer, eye, scene, geometry, material, object, group)
    const mesh = object as unknown as Mesh
    if (
      eye !== camera ||
      !mesh.isMesh ||
      skips.has(mesh) ||
      (mesh as unknown as T.SkinnedMesh).isSkinnedMesh ||
      (mesh as unknown as T.BatchedMesh).isBatchedMesh ||
      mesh.morphTargetInfluences?.length ||
      (material as T.MeshBasicMaterial).wireframe
    )
      return usual()
    const { known } = list!
    let forms = known.get(mesh)
    if (!forms) known.set(mesh, (forms = new Map()))
    const key = material.id + ' ' + material.side + ' ' + (group as T.GeometryGroup | null)?.start
    let k = forms.get(key)
    if (!k) {
      if (forms.size > 8) forms.clear()
      forms.set(key, (k = { n: ids++, geometry, attributes: [], numbers: new Float64Array(0) }))
    }
    const seen = look(geometry, material, mesh, group as unknown as T.GeometryGroup)
    if (k.numbers.length !== many) k.numbers = now.slice(0, many).fill(NaN)
    // Both take over what they see.
    const held = hold(k, geometry, mesh),
      alike = same(k)
    if (
      seen &&
      held &&
      alike &&
      list!.draw(k.n, [mesh.modelViewMatrix.elements, mesh.normalMatrix.elements])
    )
      return
    list!.note(k.n, usual)
  }
  return {
    /** Objects that are drawn in a way of their own. */
    skips,
    /** What this camera draws from here on is kept by `of`. */
    begin(eye: T.Camera, of: object) {
      camera = eye
      list = lists.get(of)
      if (!list) lists.set(of, (list = { ...card.plain(likely, handed), known: new WeakMap() }))
      list.next()
    },
    end: () => void (camera = undefined),
    told: (of: object) => lists.get(of)?.count,
  }
}
const parts = ['x', 'y', 'z', 'w', 'r', 'g', 'b'] as const
