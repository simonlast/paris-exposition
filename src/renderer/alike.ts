import * as T from 'three'
import { lit, roomLight } from './roomLight.ts'
import { unlit } from './sunlight.ts'

// Chrome on a Mac keeps about 85 graphics pipelines ready, and a frame that
// needs more loses 25 to 40 ms building them again. A pipeline is one program
// with one layout of vertices. Finishes without shader code of their own differ
// only in which maps and colours they carry, so give each the ones it lacks, in
// white or flat, and store the vertices of one program in one format. The
// picture stays the same. See ENGINE.md, "Graphics pipelines".

const texel = (r: number, g: number, b: number) => {
  const map = new T.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1)
  map.needsUpdate = true
  return map
}
const slots = ['map', 'normalMap', 'roughnessMap', 'aoMap'] as const
// Maps that are too rare to give to everyone.
const rare = ['metalnessMap', 'emissiveMap', 'alphaMap', 'displacementMap', 'lightMap'] as const

// Whether white and flat maps leave the finish as it was. Without a name the
// key is the code of the finish, which must not ask which maps are there. The
// facades do not.
function open(m: T.Material) {
  const key = m.customProgramCacheKey()
  return key.startsWith('facade') || (/[{]/.test(key) && !/USE_(MAP|AOMAP|NORMALMAP|COLOR)/.test(key))
}

type Drawn = { mesh: T.Mesh; material: T.MeshStandardMaterial }
// Normals with a spare fourth number stay aligned to four bytes.
const formats: Record<string, [number, 'Float32' | 'Int16']> = {
  position: [3, 'Float32'],
  normal: [4, 'Int16'],
  uv: [2, 'Float32'],
  color: [3, 'Float32'],
}
// Half floats keep their bits in whole numbers, which getComponent leaves as is.
const read = (a: T.BufferAttribute, i: number, k: number) =>
  a instanceof T.Float16BufferAttribute
    ? T.DataUtils.fromHalfFloat(a.array[i * a.itemSize + k])
    : a.getComponent(i, k)
const format = (a: T.BufferAttribute) =>
  a.itemSize +
  a.array.constructor.name +
  (a.normalized ? 'n' : a instanceof T.Float16BufferAttribute ? 'h' : '')

function group<V>(list: Iterable<V>, key: (v: V) => string) {
  const groups = new Map<string, V[]>()
  for (const v of list) {
    const k = key(v)
    const found = groups.get(k)
    if (found) found.push(v)
    else groups.set(k, [v])
  }
  return groups.values()
}

export function drawAlike(scene: T.Scene) {
  const drawn: Drawn[] = []
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || Array.isArray(mesh.material)) return
    const { material } = mesh
    if (material instanceof T.MeshStandardMaterial && !(material instanceof T.MeshPhysicalMaterial))
      drawn.push({ mesh, material })
  })
  lights(drawn)
  finishes(drawn.filter(({ mesh, material }) => open(material) && mesh.geometry.hasAttribute('normal')))
  layouts(drawn)
}

// What else tells two programs of the same code apart.
const traits = (m: T.MeshStandardMaterial) =>
  [
    m.customProgramCacheKey(),
    m.side,
    m.transparent,
    m.flatShading,
    m.alphaTest,
    m.alphaToCoverage,
  ].join() + JSON.stringify(m.defines)

// Some finishes exist with and without a light of their own. Give the code of
// that light to both, switched off where it does not belong.
function lights(drawn: Drawn[]) {
  const materials = new Map(drawn.map(({ material: m }) => [m, m.customProgramCacheKey()]))
  const keys = new Set(materials.values())
  for (const [material, key] of materials) {
    if (keys.has(lit(key))) roomLight(material)
    // Finishes without code are too many to pay for a look at a second sun.
    if (!/^onBeforeCompile\s*\(\)\s*\{\s*\}/.test(key))
      for (const [suffix, add] of unlit) if (keys.has(key + suffix)) add(material)
  }
}

const bare = new WeakMap<T.BufferGeometry, T.BufferGeometry>()
// The same vertices without their colours, for a finish that ignores them.
function colourless(g: T.BufferGeometry) {
  let copy = bare.get(g)
  if (!copy) {
    // A box stays a box. cover.ts and occluders.ts look for them, and without
    // them nothing behind a wall is left out of the frame.
    if (g instanceof T.BoxGeometry) {
      const { width, height, depth } = g.parameters
      copy = new T.BoxGeometry(width, height, depth)
      for (const name of Object.keys(copy.attributes)) copy.deleteAttribute(name)
      copy.clearGroups()
    } else copy = new T.BufferGeometry()
    copy.name = g.name
    copy.setIndex(g.index)
    for (const [name, a] of Object.entries(g.attributes))
      if (name !== 'color') copy.setAttribute(name, a)
    for (const { start, count, materialIndex } of g.groups) copy.addGroup(start, count, materialIndex)
    copy.setDrawRange(g.drawRange.start, g.drawRange.count)
    copy.boundingBox = g.boundingBox
    copy.boundingSphere = g.boundingSphere
    copy.userData = g.userData
    bare.set(g, copy)
  }
  return copy
}

function finishes(drawn: Drawn[]) {
  const white = texel(255, 255, 255),
    flat = texel(128, 128, 255)
  const users = [...group(drawn, ({ material }) => material.uuid)]
  const kinds = [...group(users, ([{ material: m }]) => traits(m) + rare.map((k) => !!m[k]))].flatMap(
    (alike) => {
      // Relief comes from a bump map or a normal map, never both.
      const normals = alike.some(([{ material }]) => material.normalMap)
      return normals ? [...group(alike, ([{ material }]) => String(!!material.bumpMap))] : [alike]
    },
  )
  for (const alike of kinds) {
    const materials = alike.map(([{ material }]) => material)
    // One lookup of a single texel costs less than another pipeline.
    for (const slot of slots) {
      if (slot === 'normalMap' && materials[0].bumpMap) continue
      if (!materials.some((m) => m[slot])) continue
      for (const m of materials)
        if (!m[slot]) {
          m[slot] = slot === 'normalMap' ? flat : white
          if (slot === 'normalMap') m.normalScale = new T.Vector2()
        }
    }
    if (materials.some((m) => m.bumpMap))
      for (const m of materials)
        if (!m.bumpMap) {
          m.bumpMap = white
          m.bumpScale = 0
        }
    const painted = materials.some((m) => m.vertexColors)
    const mapped = !!materials[0].bumpMap || slots.some((slot) => materials[0][slot])
    for (const { mesh, material } of alike.flat()) {
      // Colours that a finish passed over stay out of the picture.
      if (painted && !material.vertexColors && mesh.geometry.hasAttribute('color'))
        mesh.geometry = colourless(mesh.geometry)
      const { attributes } = mesh.geometry
      const { count } = attributes.position
      if (mapped && !attributes.uv)
        mesh.geometry.setAttribute('uv', new T.BufferAttribute(new Float32Array(count * 2), 2))
      if (painted && !attributes.color)
        mesh.geometry.setAttribute(
          'color',
          new T.BufferAttribute(new Float32Array(count * 3).fill(1), 3),
        )
    }
    for (const m of materials) m.vertexColors = painted
    const instanced = alike.flat().flatMap(({ mesh }) => (mesh instanceof T.InstancedMesh ? [mesh] : []))
    if (instanced.some((mesh) => mesh.instanceColor))
      for (const mesh of instanced)
        mesh.instanceColor ??= new T.InstancedBufferAttribute(
          new Float32Array(mesh.instanceMatrix.count * 3).fill(1),
          3,
        )
  }
}

// Bring the vertices of one program to one format. Two geometries may share an
// attribute, and one geometry may serve two programs, so repeat until it settles.
function layouts(drawn: Drawn[]) {
  const converted = new Map<T.BufferAttribute, T.BufferAttribute>()
  const programs = [
    ...group(
      drawn,
      ({ mesh, material: m }) =>
        traits(m) +
        [mesh instanceof T.InstancedMesh && !!mesh.instanceColor, mesh instanceof T.InstancedMesh] +
        [m.vertexColors, !!m.bumpMap, ...slots.map((k) => !!m[k]), ...rare.map((k) => !!m[k])],
    ),
  ].map((list) => [...new Set(list.map(({ mesh }) => mesh.geometry))])
  for (let again = true; again;) {
    again = false
    for (const geometries of programs)
      for (const [name, [size, kind]] of Object.entries(formats)) {
        const list = geometries.filter((g) => {
          const a = g.attributes[name]
          // Colours with a fourth part, opacity, belong to other programs.
          return (
            a instanceof T.BufferAttribute &&
            !(a instanceof T.InstancedBufferAttribute) &&
            !(name === 'color' && a.itemSize === 4)
          )
        })
        const kinds = new Set(list.map((g) => format(g.attributes[name] as T.BufferAttribute)))
        if (kinds.size < 2) continue
        for (const g of list) {
          const a = g.attributes[name] as T.BufferAttribute
          if (a.usage !== T.StaticDrawUsage) continue
          let b = converted.get(a)
          if (!b) {
            const n = kind !== 'Float32'
            // Lengths over one do not fit. Scale them all, which keeps every
            // direction, also between the corners.
            let longest = 1
            if (n)
              for (let i = 0; i < a.count * a.itemSize; i++)
                longest = Math.max(longest, Math.abs(read(a, 0, i)))
            const data = new { Float32: Float32Array, Int16: Int16Array }[kind](a.count * size)
            b = new T.BufferAttribute(data, size, n)
            if (format(a) === format(b)) b = a
            else
              for (let i = 0; i < a.count; i++)
                for (let k = 0; k < size; k++)
                  b.setComponent(i, k, k < a.itemSize ? read(a, i, k) / longest : 0)
            converted.set(a, b)
            converted.set(b, b)
          }
          if (a !== b) {
            g.setAttribute(name, b)
            again = true
          }
        }
      }
  }
}
