import { atOnce } from '../marquetry/turns.ts'
import * as T from 'three'
import { fourthIsOne, plainNumbers } from '../geometry/numbers.ts'
import { cutting } from './cutting.ts'
import { lampFinish } from '../places/bridge/bridgeLights.ts'
import { lit, roomLight } from './roomLight.ts'
import { unlit } from './sunlight.ts'
import { followsFrom } from './later.ts'
import { emptied, isEmptied, isOpaque, turned } from '../marquetry/apart.ts'
import { probe } from './profiling.ts'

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
// Maps that few finishes carry. Those share a second program.
const rich = ['map', 'bumpMap', 'roughnessMap', 'aoMap', 'metalnessMap', 'emissiveMap'] as const
const rare = ['alphaMap', 'displacementMap', 'lightMap'] as const
const everyMap = [...new Set([...slots, ...rich, ...rare])]
const special = (m: T.MeshStandardMaterial) => !!(m.bumpMap || m.metalnessMap || m.emissiveMap)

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
  bend: [4, 'Float32'],
}
// Half floats keep their bits in whole numbers, which getComponent leaves as is.
type Numbers = T.BufferAttribute | T.InterleavedBufferAttribute
const read = (a: Numbers, i: number, k: number) =>
  a instanceof T.Float16BufferAttribute
    ? T.DataUtils.fromHalfFloat(a.array[i * a.itemSize + k])
    : a.getComponent(i, k)
const format = (a: Numbers) =>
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

export const drawAlike = (scene: T.Scene) => atOnce(drawingAlike(scene))
export function* drawingAlike(scene: T.Scene) {
  const drawn: Drawn[] = []
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || Array.isArray(mesh.material)) return
    const { material } = mesh
    if (material instanceof T.MeshStandardMaterial && !(material instanceof T.MeshPhysicalMaterial))
      drawn.push({ mesh, material })
  })
  facets(drawn)
  backs(drawn)
  yield
  lamps(drawn)
  lights(drawn)
  yield
  finishes(drawn.filter(({ mesh, material }) => open(material) && mesh.geometry.hasAttribute('normal')))
  yield
  instances(drawn)
  yield
  yield* layouts(drawn)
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

const program = (m: T.MeshStandardMaterial) =>
  traits(m) + [m.vertexColors, ...everyMap.map((k) => !!m[k])]

// Facets with normals of their own need no code to find them.
function facets(drawn: Drawn[]) {
  const cut = new Map<T.BufferGeometry, T.BufferGeometry>()
  const faceted = drawn.filter(({ material: m }) => m.flatShading && open(m))
  for (const { mesh } of faceted) {
    // The sides of a box have normals of their own already.
    if (mesh.geometry instanceof T.BoxGeometry && mesh.geometry.hasAttribute('normal')) continue
    let g = cut.get(mesh.geometry)
    if (!g) {
      const flat = (g: T.BufferGeometry) => {
        const own = g.index ? g.toNonIndexed() : g.clone()
        own.computeVertexNormals()
        return own
      }
      g = followsFrom(mesh.geometry, flat(mesh.geometry), flat, ({ corners }) => ({
        vertices: corners,
        corners,
      }))
      cut.set(mesh.geometry, g)
    }
    mesh.geometry = g
  }
  for (const { material } of faceted) material.flatShading = false
}

// A sheet seen from both sides needs a program of its own. Where the same
// finish also covers solid things, give the sheet a back of its own instead.
function backs(drawn: Drawn[]) {
  const look = (m: T.MeshStandardMaterial) =>
    [m.customProgramCacheKey(), m.transparent, m.alphaTest].join() + JSON.stringify(m.defines)
  const solid = new Set(
    drawn.filter(({ material: m }) => m.side === T.FrontSide).map(({ material: m }) => look(m)),
  )
  const sheets = drawn.filter(
    ({ mesh, material: m }) =>
      m.side === T.DoubleSide &&
      !m.transparent &&
      !(m.alphaTest > 0 || m.alphaToCoverage || m.bumpMap) &&
      // Foliage treats its two faces in ways of its own.
      !/faceDirection|gl_FrontFacing/.test(m.customProgramCacheKey()) &&
      !m.normalMap &&
      open(m) &&
      solid.has(look(m)) &&
      mesh.geometry.hasAttribute('normal'),
  )
  const turned = new Map<T.BufferGeometry, T.BufferGeometry>()
  for (const { mesh } of sheets) {
    const g =
      turned.get(mesh.geometry) ??
      followsFrom(mesh.geometry, twoFaced(mesh.geometry), twoFaced, ({ vertices, corners }) => ({
        vertices: 2 * vertices,
        corners: 2 * corners,
      }))
    turned.set(mesh.geometry, g)
    mesh.geometry = g
  }
  for (const { material } of sheets) {
    material.side = T.FrontSide
    material.shadowSide ??= T.DoubleSide
  }
}
function twoFaced(g: T.BufferGeometry) {
  const { count } = g.attributes.position
  const both = new T.BufferGeometry()
  both.name = g.name
  both.userData = g.userData
  for (const [name, a] of Object.entries(g.attributes)) {
    if (a instanceof T.InstancedBufferAttribute) {
      both.setAttribute(name, a)
      continue
    }
    // Attributes may share a buffer, so copy number by number.
    const { array, itemSize: size } = a
    const [stride, offset] = a instanceof T.BufferAttribute ? [size, 0] : [a.data.stride, a.offset]
    const data = new (array.constructor as Float32ArrayConstructor)(count * size * 2)
    const sign = name === 'normal' ? -1 : 1
    for (let i = 0; i < count; i++)
      for (let k = 0; k < size; k++) {
        const n = array[i * stride + offset + k]
        data[i * size + k] = n
        data[(count + i) * size + k] = sign * n
      }
    const Kind = a instanceof T.Float16BufferAttribute ? T.Float16BufferAttribute : T.BufferAttribute
    both.setAttribute(name, new Kind(data, size, a.normalized))
  }
  const from = g.index ? Array.from(g.index.array) : Array.from({ length: count }, (_, i) => i)
  const index = from.slice()
  for (let i = 0; i < from.length; i += 3)
    index.push(from[i] + count, from[i + 2] + count, from[i + 1] + count)
  both.setIndex(index)
  return both
}

// The large candelabra are of the same metal and glass as the lamps, which
// fade between levels of detail.
function lamps(drawn: Drawn[]) {
  for (const part of drawn) {
    // Metal in pieces keeps a finish of its own: pieces have no levels to fade between.
    if (cutting && !part.material.transparent) continue
    const finish = several(part.mesh) ? undefined : lampFinish(part.material)
    if (!finish || part.mesh.geometry.hasAttribute('levelMix')) continue
    part.mesh.geometry.setAttribute('levelMix', filled(0, 1, 1, true))
    part.mesh.material = part.material = finish as T.MeshStandardMaterial
  }
}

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

// One attribute of ones or zeros serves every geometry with fewer vertices.
const plain = new Map<string, T.BufferAttribute>()
function filled(value: number, size: number, count: number, instanced = false) {
  const length = 2 ** Math.ceil(Math.log2(count))
  const key = [value, size, length, instanced].join()
  let a = plain.get(key)
  if (!a) {
    const data = new Float32Array(length * size).fill(value)
    a = instanced ? new T.InstancedBufferAttribute(data, size) : new T.BufferAttribute(data, size)
    plain.set(key, a)
  }
  return a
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
    followsFrom(g, copy)
    bare.set(g, copy)
  }
  return copy
}

function finishes(drawn: Drawn[]) {
  const white = texel(255, 255, 255),
    flat = texel(128, 128, 255)
  const users = [...group(drawn, ({ material }) => material.uuid)]
  // A finish with both a rare map and a normal map stays by itself.
  const kinds = [...group(users, ([{ material: m }]) => traits(m) + rare.map((k) => !!m[k]))].flatMap(
    (alike) => {
      if (!alike.some(([{ material }]) => material.normalMap)) return [alike]
      return [
        ...group(
          alike,
          ([{ material: m }]) =>
            String(special(m)) +
            (special(m) && m.normalMap ? [m.bumpMap, m.metalnessMap, m.emissiveMap].map(Boolean) : ''),
        ),
      ]
    },
  )
  for (const alike of kinds) {
    const materials = alike.map(([{ material }]) => material)
    // One lookup of a single texel costs less than another pipeline.
    for (const slot of materials.some((m) => special(m) && !m.normalMap) ? rich : slots) {
      if (!materials.some((m) => m[slot])) continue
      for (const m of materials)
        if (!m[slot]) {
          m[slot] = slot === 'normalMap' ? flat : white
          if (slot === 'normalMap') m.normalScale = new T.Vector2()
          if (slot === 'bumpMap') m.bumpScale = 0
        }
    }
    const painted = materials.some((m) => m.vertexColors)
    const mapped = everyMap.some((slot) => materials[0][slot])
    for (const { mesh, material } of alike.flat()) {
      // Colours that a finish passed over stay out of the picture.
      if (painted && !material.vertexColors && mesh.geometry.hasAttribute('color'))
        mesh.geometry = colourless(mesh.geometry)
      const { attributes } = mesh.geometry
      const { count } = attributes.position
      if (mapped && !attributes.uv) mesh.geometry.setAttribute('uv', filled(0, 2, count))
      if (painted && !attributes.color) mesh.geometry.setAttribute('color', filled(1, 3, count))
    }
    for (const m of materials) m.vertexColors = painted
  }
}

// Draw single things as a set of one where the same finish also draws sets,
// and give every set colours where some have them.
const still = new T.InstancedBufferAttribute(new T.Matrix4().toArray(new Float32Array(16)), 16)
type Several = T.Mesh & Pick<T.InstancedMesh, 'instanceMatrix' | 'instanceColor' | 'count'>
const several = (mesh: T.Mesh): mesh is Several => !!(mesh as T.InstancedMesh).isInstancedMesh
function instances(drawn: Drawn[]) {
  for (const alike of group(drawn, ({ material: m }) => program(m))) {
    const sets = alike.map(({ mesh }) => mesh).filter(several)
    if (!sets.length) continue
    for (const { mesh } of alike)
      if (!several(mesh) && !(mesh.geometry instanceof T.InstancedBufferGeometry)) {
        Object.assign(mesh, {
          isInstancedMesh: true,
          instanceMatrix: still,
          instanceColor: null,
          morphTexture: null,
          count: 1,
        })
        sets.push(mesh as T.Mesh as Several)
      }
    const { material } = alike[0]
    if (!(material.vertexColors || open(material)) || !sets.some((mesh) => mesh.instanceColor)) continue
    for (const mesh of sets) {
      const old = mesh.instanceColor
      if (!old)
        mesh.instanceColor = filled(1, 3, mesh.instanceMatrix.count, true) as T.InstancedBufferAttribute
      else if (!(old.array instanceof Float32Array) && old.usage === T.StaticDrawUsage) {
        const next = new T.InstancedBufferAttribute(new Float32Array(old.count * 3), 3)
        for (let i = 0; i < old.count * 3; i++) next.setComponent(0, i, read(old, 0, i))
        mesh.instanceColor = next
      }
    }
  }
}

const solids = new Map<Numbers, boolean>()
function solid(a: Numbers) {
  let all = solids.get(a)
  if (all === undefined) {
    const every = () => {
      const plain = plainNumbers(a)
      if (plain) return fourthIsOne(plain)
      for (let i = 0; i < a.count; i++) if (read(a, i, 3) !== 1) return false
      return true
    }
    all = empty(a) ? isOpaque(a) : aside(every)
    solids.set(a, all)
  }
  return all
}
// A build that looks which numbers the page needs has no use for hearing of these: the page
// knows the answer without them.
const aside = <R>(read: () => R) => (probe?.aside ? probe.aside(read) : read())
const empty = (a: Numbers): a is T.BufferAttribute =>
  a instanceof T.BufferAttribute && aside(() => isEmptied(a))

// Copy numbers into another format.
function convert(a: Numbers, data: Float32Array | Int16Array, size: number) {
  const whole = data instanceof Int16Array
  const {
    array,
    size: own,
    step,
  } = plainNumbers(a) ?? {
    array: Float64Array.from({ length: a.count * a.itemSize }, (_, i) =>
      read(a, Math.floor(i / a.itemSize), i % a.itemSize),
    ),
    size: a.itemSize,
    step: 1,
  }
  const end = a.count * own
  // Lengths over one do not fit. Scale them all, which keeps every direction,
  // also between the corners.
  let longest = 1
  if (whole) {
    for (let i = 0; i < end; i++) {
      const v = Math.abs(array[i])
      if (v > longest) longest = v
    }
    if (step !== 1) longest = 1
  }
  const held = Math.min(own, size)
  // Each case has a loop of its own, as this runs over tens of millions of numbers.
  if (!whole)
    for (let from = 0, to = 0; from < end; from += own, to += size)
      for (let k = 0; k < held; k++)
        data[to + k] = step === 1 ? array[from + k] : Math.max(array[from + k] / step, -1)
  else if (step === 1)
    for (let from = 0, to = 0; from < end; from += own, to += size)
      for (let k = 0; k < held; k++) data[to + k] = Math.round((array[from + k] / longest) * 32767)
  else
    for (let from = 0, to = 0; from < end; from += own, to += size)
      for (let k = 0; k < held; k++)
        data[to + k] = Math.round(Math.max(array[from + k] / step, -1) * 32767)
}

// Bring the vertices of one program to one format. Two geometries may share an
// attribute, and one geometry may serve two programs, so repeat until it settles.
function* layouts(drawn: Drawn[]) {
  const converted = new Map<Numbers, T.BufferAttribute>()
  const programs = [
    ...group(drawn, ({ mesh, material: m }) => program(m) + (several(mesh) ? !!mesh.instanceColor : '')),
  ].map((list) => ({
    geometries: [...new Set(list.map(({ mesh }) => mesh.geometry))],
    // The fourth part of a colour is its opacity. Some code uses it.
    threefold:
      !list[0].material.transparent && (open(list[0].material) || !!list[0].material.userData.solid),
  }))
  for (let again = true; again;) {
    again = false
    for (const { geometries, threefold } of programs)
      for (const [name, [size, kind]] of Object.entries(formats)) {
        yield
        const list = geometries.filter((g) => {
          const a = g.attributes[name]
          if (!a || a instanceof T.InstancedBufferAttribute) return false
          return !(name === 'color' && a.itemSize === 4) || (threefold && solid(a))
        })
        const kinds = new Set(list.map((g) => format(g.attributes[name])))
        if (kinds.size < 2) continue
        for (const g of list) {
          const a = g.attributes[name]
          if ((a instanceof T.BufferAttribute ? a : a.data).usage !== T.StaticDrawUsage) continue
          let b = converted.get(a)
          if (!b) {
            const n = kind !== 'Float32'
            const data = new { Float32: Float32Array, Int16: Int16Array }[kind](a.count * size)
            b = new T.BufferAttribute(data, size, n)
            if (a instanceof T.BufferAttribute && format(a) === format(b)) b = a
            else {
              if (empty(a)) {
                const none = new { Float32: Float32Array, Int16: Int16Array }[kind](0)
                b = emptied(new T.BufferAttribute(none, size, n), a.count)
              } else aside(() => convert(a, data, size))
              turned(b, a)
              probe?.turned?.(a, b)
            }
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
