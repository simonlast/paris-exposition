import * as T from 'three'
import { probe } from './profiling.ts'
import { sunOnly } from './cast.ts'
import { cut as cutTo, type Clusters } from './clusters.ts'
import { share, useShared, type Shared } from './blend.ts'
import { jobOf, smallest, type Cutter } from './refine.ts'
import { laterOf, type Later } from './later.ts'

// Every object that Three draws by itself costs a Mac 10 to 20 microseconds,
// however small it is. A piece of a joined object costs about one, and a million
// triangles about a thousand (tools/drawCost.mjs). So keep the parts of the fair
// as they were modelled, but draw all that share a finish at once: one set of
// vertices, one list of corners, and a table that says where each part stands.
// The frame then only chooses which pieces to draw. See ENGINE.md, "Joined
// drawing".

// A finish that draws copies reads instanceMatrix. Any other reads modelMatrix.
type Several = T.Mesh & Pick<T.InstancedMesh, 'instanceMatrix' | 'instanceColor' | 'count'>
// A part as modelled, or several versions of it for different distances.
export type Part = {
  mesh: T.Mesh
  // Drawn with a finish that knows of copies.
  copied: boolean
  shapes: T.BufferGeometry[]
  // The largest thing each version leaves out, in metres.
  cells?: readonly number[]
  matrix: ArrayLike<number>
  colour?: ArrayLike<number>
  // Up to four numbers that each copy carries, by the name its finish knows.
  own?: { name: string; size: number; values: ArrayLike<number> }
  count: number
  // Whether its copies change as the visitor walks.
  refills?: boolean
  share?: Share
  // Leave out what is under a pixel and a half across.
  vanishes?: boolean
}
type Item = {
  mesh: T.Mesh
  // The part and what it hangs from. Any of them may be put away.
  chain: T.Object3D[]
  box: T.Box3
  from: number
  to: number
  // Of a part with versions: where each begins in the list of corners and how
  // long it is, what it leaves out, and the sphere round each copy.
  share?: Share
  // Of a set that is filled again: where its rows are, and which filling they hold.
  refill?: { set: Several; row: number; held: number; own?: T.BufferAttribute }
  // Of a mesh that moves with what it hangs from.
  carried?: { row: number; world: T.Matrix4; cuts: T.Box3[] }
  tell?: (camera: T.Camera) => void
  // The shape in the joined lists, and whether it may be cut in pieces.
  whole: Place
  fixed: boolean
  // Of a shape in pieces that each follow the distance: where the corners begin,
  // and for each copy its place in the lists, the way into its own space, and by
  // how much it is stretched there.
  steps?: {
    shape: Clusters
    copies: {
      at: number
      box: T.Box3
      place: ArrayLike<number>
      back: T.Matrix4
      most: number
      least: number
    }[]
  }
  versions?: {
    starts: number[]
    counts: number[]
    cells: readonly number[]
    spheres: Float32Array
    vanishes?: boolean
  }
}
// What to draw, for the eye or a mirror, and for the sun.
type Choice = {
  counts: Int32Array
  starts: Int32Array
  copies: Int32Array
  // The pieces that are drawn, in order. There are millions of others, so going
  // through all of them takes longer than everything else.
  used: number[]
  many: number
  triangles: number
}
type Group = {
  mesh: T.Mesh
  items: Item[]
  boxes: T.Box3[]
  // The full version of each piece.
  counts: Int32Array
  starts: Int32Array
  copies: Int32Array
  colour: Choice
  shadow: Choice
  // The boxes of the items in one list, and which items move. Looking into every
  // item for its box takes the processor longer than the test itself.
  bounds?: { list: Float32Array; carried: number[] }
  // Where the drawn pieces of a choice stand in the lists of the whole view.
  packed?: { of: Choice; at: number; count: number }
  // The corners of its shapes in pieces, for the card to take after the next
  // draw, and what to do then.
  pending?: { parts: { at: number; corners: Uint32Array }[]; then: () => void }
}
export type Hidden = (box: T.Box3, mesh: T.Mesh) => boolean | undefined

// Told by the camera of a shadow map: what falls only where another map decides.
const elsewhere = new WeakMap<T.Camera, Hidden>()
export const leavesOut = (sun: T.Camera, test: Hidden) => void elsewhere.set(sun, test)

const several = (mesh: T.Mesh): mesh is Several => !!(mesh as T.InstancedMesh).isInstancedMesh
const plain = T.Object3D.prototype
const identity = new T.Matrix4()

// Hooks that only leave out what cannot be seen. Joined drawing does that itself.
const trims = new WeakSet<object>()
export const trimsOnly = (hook: object) => void trims.add(hook)
// Sets of parts that come in versions.
export interface Versioned extends T.Object3D {
  takeParts(): Part[]
}
const versioned = (o: T.Object3D): o is Versioned => 'takeParts' in o
// The height of a view in pixels when versions are chosen.
export const viewHeight = 1300
// Meshes that swap their geometry with distance: all versions, finest first, and
// the largest thing that each leaves out, in metres.
type Versions = { shapes: T.BufferGeometry[]; cells: readonly number[] }
const swapping = new WeakMap<T.Object3D, Versions>()
export const hasVersions = (mesh: T.Object3D, versions: Versions) => void swapping.set(mesh, versions)
// Meshes that draw a falling share of their triangles with distance.
type Share = (distance: number) => number
const thinning = new WeakMap<T.Object3D, Share>()
export const thinsBy = (mesh: T.Object3D, share: Share) => void thinning.set(mesh, share)
export const shareOf = (mesh: T.Object3D) => thinning.get(mesh)
// Told which camera looks, whenever a mesh is in the picture.
const watching = new WeakMap<T.Object3D, (camera: T.Camera) => void>()
export function whenSeen(mesh: T.Object3D, tell: (camera: T.Camera) => void) {
  watching.set(mesh, tell)
  mesh.onBeforeRender = (_renderer, _scene, camera) => tell(camera)
}
// What moves by itself after the scene is built.
const moving = new WeakSet<T.Object3D>()
export const movesAlone = (object: T.Object3D) => void moving.add(object)
// Numbers of their own that change from frame to frame.
const moves = (o: T.Object3D | null): boolean => !!o && (moving.has(o) || moves(o.parent))

const lively = ['handoff', 'levelMix']

// 2048 wide, so that a full scene stays under the 8192 rows that many cards allow.
const widthBits = 11
const width = 1 << widthBits
const lookup = `
  uniform highp sampler2D joinedTable;
  attribute float joinedFirst;
  // Where the drawn part of the lists begins. Below nought, the lists hold only
  // what is drawn, and joinedOrder tells where each piece has its places.
  uniform int joinedShift;
  uniform highp sampler2D joinedOrder;
  mat4 joinedMatrix;
  vec3 joinedColor;
  mat3 joinedNormal;
  vec4 joinedOwn;
  #ifdef USE_NORMALMAP_OBJECTSPACE
    varying mat3 joinedTurn;
  #endif
  vec4 joinedRow(int i){ return texelFetch(joinedTable,ivec2(i&${width - 1},i>>${widthBits}),0); }
  void joinedPlace(){
    // Below nought, every copy has a fifth row for what it carries.
    float base;
    if(joinedShift<0){
      int slot=gl_DrawID-1-joinedShift;
      int at=slot>>2;
      base=texelFetch(joinedOrder,ivec2(at&${width - 1},at>>${widthBits}),0)[slot&3];
    }else{
      int piece=int(joinedFirst)+joinedShift+gl_DrawID;
      base=joinedRow(piece>>2)[piece&3];
    }
    int at=int(abs(base))+(base<0. ? 5 : 4)*gl_InstanceID;
    vec4 a=joinedRow(at),b=joinedRow(at+1),c=joinedRow(at+2);
    joinedMatrix=mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);
    vec4 last=joinedRow(at+3);
    joinedColor=last.rgb;
    joinedOwn=base<0. ? joinedRow(at+4) : last.aaaa;
  }
`
const copiedPlace = `
  #define instanceMatrix joinedMatrix
  #define instanceColor joinedColor
`
const alonePlace = `
  #define modelMatrix joinedMatrix
  #define modelViewMatrix (viewMatrix*joinedMatrix)
  #define normalMatrix joinedNormal
`
// For each piece in the lists of a view, where the places of its copies begin.
function orderOf(room: number) {
  const height = Math.ceil(room / (4 * width))
  const texture = new T.DataTexture(
    new Float32Array(4 * width * height),
    width,
    height,
    T.RGBAFormat,
    T.FloatType,
  )
  texture.needsUpdate = true
  return texture
}
type Table = { value: T.Texture | null; order: { value: T.DataTexture } }
// The name and size of what each copy carries.
type Own = Pick<NonNullable<Part['own']>, 'name' | 'size'>
const rowsFor = (own?: Own) => (own && own.size > 1 ? 5 : 4)
type Code = { vertexShader: string; fragmentShader: string; uniforms: object }
function placed(shader: Code, table: Table, copied: boolean, own?: Own) {
  Object.assign(shader.uniforms, { joinedTable: table, joinedOrder: table.order })
  // A finish may have no use for the numbers.
  if (own && shader.vertexShader.includes(own.name)) {
    const { name, size } = own
    const type = ['float', 'vec2', 'vec3', 'vec4'][size - 1]
    const declared = new RegExp(`(attribute|in)(\\s+${type}\\s+)([^;]*\\b${name}\\b[^;]*);`)
    if (!declared.test(shader.vertexShader)) throw Error('Cannot find where the finish declares ' + name)
    shader.vertexShader =
      `#define ${name} joinedOwn.${'rgba'.slice(0, size)}\n` +
      shader.vertexShader.replace(declared, (_all, kind: string, type: string, names: string) => {
        const others = names.split(',').filter((other) => other.trim() !== name)
        return others.length ? kind + type + others + ';' : ''
      })
  }
  const start =
    '$&\n joinedPlace();' +
    (copied
      ? ''
      : `
      joinedNormal=transpose(inverse(mat3(viewMatrix*joinedMatrix)));
      #ifdef USE_NORMALMAP_OBJECTSPACE
        joinedTurn=joinedNormal;
      #endif`)
  shader.vertexShader =
    lookup +
    (copied ? copiedPlace : alonePlace) +
    shader.vertexShader.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, start)
  // The normal map of a statue is in the directions of the cast itself. Three
  // turns it per pixel, so the pixel needs the turn of its own piece.
  if (!copied)
    shader.fragmentShader =
      `#ifdef USE_NORMALMAP_OBJECTSPACE
        varying mat3 joinedTurn;
      #endif
      ` +
      shader.fragmentShader
        // A shader that several finishes share comes with its includes written out.
        .replace(/\bnormalMatrix\b(?!\s*;)/g, 'joinedTurn')
        .replace(
          '#include <normal_fragment_maps>',
          `#ifdef USE_NORMALMAP_OBJECTSPACE
            #define normalMatrix joinedTurn
          #endif
          $&
          #undef normalMatrix`,
        )
}

// The same finish, reading places from the table. It follows whatever happens to
// the original, which other meshes may still use.
function finishFrom(material: T.Material, table: Table, copied: boolean, own?: Own, shared?: Shared) {
  const joined = Object.create(material) as T.Material
  const { id, uuid } = new T.Material()
  Object.defineProperties(joined, {
    id: { value: id },
    uuid: { value: uuid },
    extensions: { value: { multiDraw: true } },
  })
  // Finishes that differ only in showing their backs share one program. The
  // drawing itself leaves out the backs of the others.
  if (material.side === T.FrontSide && !(material instanceof T.MeshDepthMaterial))
    Object.defineProperties(joined, {
      side: { value: T.DoubleSide, writable: true },
      // Three would draw what is see-through once for each side.
      forceSinglePass: { value: true },
      shadowSide: { value: material.shadowSide ?? T.BackSide },
    })
  const blend = shared && useShared(joined, material as T.MeshStandardMaterial, shared)
  const key = blend ? joined.customProgramCacheKey : () => material.customProgramCacheKey()
  joined.customProgramCacheKey = () => key() + '-joined' + (own ? own.name + own.size : '')
  joined.onBeforeCompile = (shader, renderer) => {
    material.onBeforeCompile(shader, renderer)
    blend?.(shader)
    placed(shader, table, copied, own)
  }
  return joined
}

// Whether a finish places a copy only as part of the whole move to the world, so
// that a set which has been moved can be taken as copies placed there directly.
const uses = new Map<T.Material, { movable: boolean; counts: boolean }>()
function useOf(m: T.Material) {
  let use = uses.get(m)
  if (!use) {
    const { vertexShader, fragmentShader } = T.ShaderLib.standard
    const shader = { vertexShader, fragmentShader, uniforms: {}, defines: {} }
    m.onBeforeCompile(shader as never, undefined as never)
    // Sizes stay as they are, and a pattern may start from another place.
    const fine =
      /modelMatrix\s*\*\s*instanceMatrix|length\(instanceMatrix\[\d\]\.xyz\)|instanceMatrix\[3\]/g
    use = {
      movable: !shader.vertexShader.replace(fine, '').includes('instanceMatrix'),
      // Copies are counted from the start of a piece here.
      counts: shader.vertexShader
        .replace(/#ifdef (\w+)\n([^#]*)#(else|endif)/g, (all, name) =>
          name in { ...m.defines, ...shader.defines } ? all : '',
        )
        .includes('gl_InstanceID'),
    }
    uses.set(m, use)
  }
  return use
}

const refilled = (mesh: T.Mesh) => several(mesh) && mesh.instanceMatrix.usage !== T.StaticDrawUsage

function eligible(mesh: T.Object3D): mesh is T.Mesh {
  if (!(mesh instanceof T.Mesh)) return false
  const { material: m, geometry: g } = mesh
  if (Array.isArray(m) || !(m instanceof T.MeshStandardMaterial)) return false
  if (m.transparent || m.alphaTest > 0 || m.alphaToCoverage || m.alphaHash || !m.visible) return false
  if (
    !(mesh.frustumCulled || refilled(mesh)) ||
    mesh.morphTargetInfluences ||
    mesh instanceof T.SkinnedMesh
  )
    return false
  if (lively.some((k) => g.hasAttribute(k))) return false
  let moves = false
  mesh.traverseAncestors((o) => void (moves ||= moving.has(o)))
  if (moving.has(mesh) || (moves && several(mesh))) return false
  if (several(mesh)) {
    if (useOf(m).counts) return false
    // A set that is filled again as the visitor walks says how far it reaches.
    if (refilled(mesh) ? !(mesh as T.InstancedMesh).boundingSphere : !mesh.count) return false
    if (!mesh.matrixWorld.equals(identity) && (refilled(mesh) || !useOf(m).movable)) return false
  }
  const hooks = [mesh.onBeforeRender, mesh.onAfterRender, mesh.onBeforeShadow, mesh.onAfterShadow]
  if (
    !hooks.every(
      (h) =>
        trims.has(h) ||
        (h === mesh.onBeforeRender && (thinning.has(mesh) || watching.has(mesh))) ||
        Object.values(plainHooks).includes(h),
    )
  )
    return false
  if (g instanceof T.InstancedBufferGeometry || !g.attributes.position) return false
  const numbers = Object.values(g.attributes)
  const owned = numbers.filter((a) => a instanceof T.InstancedBufferAttribute).length
  if (owned > 1) return false
  return numbers.every(
    (a) =>
      a instanceof T.BufferAttribute &&
      (a instanceof T.InstancedBufferAttribute
        ? a.itemSize <= 4 && a.meshPerAttribute === 1
        : a.usage === T.StaticDrawUsage),
  )
}
// What each copy of a mesh carries, as plain numbers.
// The numbers of an attribute as the card reads them. Three's own way, one call
// for each number, takes seconds for the whole fair.
function numbers(a: T.BufferAttribute, count: number) {
  const { itemSize: n, array } = a
  if (!a.isBufferAttribute)
    return Float32Array.from({ length: count * n }, (_, i) => a.getComponent(Math.floor(i / n), i % n))
  const out = new Float32Array(count * n)
  if (a instanceof T.Float16BufferAttribute)
    for (let i = 0; i < out.length; i++) out[i] = T.DataUtils.fromHalfFloat(array[i])
  else if (a.normalized) {
    const one = T.MathUtils.denormalize(1, array as Int16Array)
    for (let i = 0; i < out.length; i++) out[i] = Math.max(array[i] * one, -1)
  } else out.set(array.length === out.length ? array : array.subarray(0, out.length))
  return out
}
function carried(mesh: T.Mesh): Part {
  const { geometry, matrixWorld } = mesh
  if (!several(mesh))
    return {
      mesh,
      copied: false,
      shapes: [geometry],
      matrix: matrixWorld.toArray(),
      count: 1,
      share: thinning.get(mesh),
    }
  const { instanceMatrix, instanceColor } = mesh
  const refills = refilled(mesh)
  const count = refills ? instanceMatrix.count : mesh.count
  let matrix: ArrayLike<number> = instanceMatrix.array
  if (!matrixWorld.equals(identity)) {
    const moved = new Float32Array(count * 16)
    for (let i = 0; i < count; i++)
      e.fromArray(matrix, i * 16)
        .premultiply(matrixWorld)
        .toArray(moved, i * 16)
    matrix = moved
  }
  const [found] = Object.entries(geometry.attributes).filter(
    ([, a]) => a instanceof T.InstancedBufferAttribute,
  )
  return {
    mesh,
    copied: true,
    shapes: [geometry],
    ...swapping.get(mesh),
    matrix,
    colour: instanceColor ? numbers(instanceColor, count) : undefined,
    own: found && {
      name: found[0],
      size: found[1].itemSize,
      values: numbers(found[1] as T.BufferAttribute, count),
    },
    count,
    refills,
  }
}
const vertexNames = (g: T.BufferGeometry) =>
  Object.keys(g.attributes)
    .filter((k) => !(g.attributes[k] instanceof T.InstancedBufferAttribute))
    .sort()
const plainHooks = {
  a: plain.onBeforeRender,
  b: plain.onAfterRender,
  c: plain.onBeforeShadow,
  d: plain.onAfterShadow,
}

const kind = (a: T.BufferAttribute | T.InterleavedBufferAttribute) =>
  a.array.constructor.name + a.itemSize + a.normalized + (a instanceof T.Float16BufferAttribute)

const e = new T.Matrix4(),
  ball = new T.Sphere(),
  round = new T.Box3(),
  middle = new T.Vector3()
function copyBox(shape: T.Box3, array: ArrayLike<number>, i: number) {
  return shape.clone().applyMatrix4(e.fromArray(array, i * 16))
}

// Divide the copies of a part into pieces that are chosen together. A larger part
// is a piece by itself. Small ones go in runs of neighbours.
function runs({ mesh, shapes, cells, matrix, count, refills }: Part, triangles: number) {
  const [g] = shapes
  if (refills) {
    const box = (mesh as T.InstancedMesh).boundingSphere!.getBoundingBox(new T.Box3())
    return [{ copies: Array.from({ length: count }, (_, i) => i), box }]
  }
  const own = boxOf(g)
  const copies = Array.from({ length: count }, (_, i) => ({
    i,
    box: copyBox(own, matrix, i),
  }))
    // A copy without a size is not there.
    .filter(({ i }) => matrix[i * 16 + 15])
  // Things in their thousands, such as the trees of the city, go in wider runs.
  const most = triangles >= 200 ? 1 : Math.min(64, Math.max(16, count >> 7))
  const cell = ({ box }: (typeof copies)[0]) =>
    Math.floor(box.min.x / 8) * 4096 + Math.floor(box.min.z / 8)
  if (most > 1) copies.sort((a, b) => cell(a) - cell(b) || a.i - b.i)
  const list: { copies: number[]; box: T.Box3 }[] = []
  const size = new T.Vector3()
  let last: (typeof list)[0] | undefined
  for (const { i, box } of copies) {
    if (last && last.copies.length < most) {
      const both = last.box.clone().union(box)
      if (both.getSize(size).length() < most) {
        last.box = both
        last.copies.push(i)
        continue
      }
    }
    list.push((last = { copies: [i], box }))
  }
  return list
}

// The rows of one copy: its place, its colour and what it carries.
function writeCopy(
  to: number[] | Float32Array,
  at: number,
  i: number,
  m: ArrayLike<number>,
  colour?: ArrayLike<number>,
  own?: Part['own'],
  shift = 0,
) {
  for (let k = 0; k < 12; k++) to[at + k] = m[i * 16 + (k & 3) * 4 + (k >> 2)]
  for (let k = 0; k < 3; k++) to[at + 12 + k] = colour ? colour[i * 3 + k] : 1
  if (!own) return
  if (own.size === 1) to[at + 15] = own.values[i] + shift
  else for (let k = 0; k < own.size; k++) to[at + 16 + k] = own.values[i * own.size + k]
}

// A large shape is cut in runs of its list, each with bounds of its own. Builders
// work part by part, so a run is usually one corner of a building.
type Cut = { start: number; count: number; box: T.Box3 }
type Place = {
  start: number
  count: number
  vertices: number
  base: number
  cuts: Cut[]
  // Where the simpler steps go in the list once the shape is cut in pieces, and
  // how many corners there is room for.
  spare?: { start: number; room: number; g: T.BufferGeometry; from: number; scale: number }
  // Of a light version, which stands in for a shape that comes later.
  wait?: Wait
}
// The room on the card for a shape that comes later, and what to do once it is there.
export type Wait = {
  note: Later
  start: number
  base: number
  geometry: T.BufferGeometry
  formats: [string, Format][]
  users: ((place: Place) => void)[]
}
const longest = 3 * 2048
// Room in the table for the pieces of shapes that are cut later.
const spareSlots = 1 << 20
// A shorter stretch of pieces left out costs less than another call.
const gap = 512
// How far off a piece may be drawn, in pixels of a window of `viewHeight`.
const error = 0.5
const corner = new T.Vector3()
// Three reads one number at a time, which takes seconds for the whole fair.
function bounds(
  p: ArrayLike<number>,
  size: number,
  from: number,
  to: number,
  index?: ArrayLike<number>,
) {
  let x = Infinity,
    y = Infinity,
    z = Infinity,
    X = -Infinity,
    Y = -Infinity,
    Z = -Infinity
  for (let i = from; i < to; i++) {
    const v = size * (index ? index[i] : i)
    const a = p[v],
      b = p[v + 1],
      c = p[v + 2]
    if (a < x) x = a
    if (a > X) X = a
    if (b < y) y = b
    if (b > Y) Y = b
    if (c < z) z = c
    if (c > Z) Z = c
  }
  return new T.Box3(new T.Vector3(x, y, z), new T.Vector3(X, Y, Z))
}
// The places of a shape, straight from its array, how many numbers each takes
// (shapes of the workshop keep a spare fourth), and what one is worth there.
function placesOf(g: T.BufferGeometry) {
  const p = g.attributes.position as T.BufferAttribute
  const straight = p.itemSize === 3 && p.isBufferAttribute && !(p instanceof T.Float16BufferAttribute)
  return {
    p: straight ? p.array : numbers(p, p.count),
    size: p.itemSize,
    one: straight && p.normalized ? T.MathUtils.denormalize(1, p.array as Int16Array) : 1,
  }
}
function boxAt(
  { p, size, one }: ReturnType<typeof placesOf>,
  from: number,
  to: number,
  index?: ArrayLike<number>,
) {
  const box = bounds(p, size, from, to, index)
  if (one !== 1) {
    box.min.multiplyScalar(one).clampScalar(-1, 1)
    box.max.multiplyScalar(one).clampScalar(-1, 1)
  }
  return box
}
const boxOf = (g: T.BufferGeometry) =>
  (g.boundingBox ??= boxAt(placesOf(g), 0, g.attributes.position.count))
function cut(g: T.BufferGeometry, first: number, count: number): Cut[] {
  if (count <= 2 * longest) return [{ start: 0, count, box: boxOf(g) }]
  const places = placesOf(g)
  const list: Cut[] = []
  for (let start = 0; start < count; start += longest) {
    const n = Math.min(longest, count - start)
    list.push({ start, count: n, box: boxAt(places, first + start, first + start + n, g.index?.array) })
  }
  return list
}
// As many pieces as the full shape will have. Until then the first draws the light one.
function cutsFor(corners: number, light: number, box: T.Box3): Cut[] {
  const many = corners <= 2 * longest ? 1 : Math.ceil(corners / longest)
  return Array.from({ length: many }, (_, k) => ({ start: 0, count: k ? 0 : light, box }))
}
// Directions in short numbers, unless they hold something else.
function shortNormals(shapes: [T.BufferGeometry, Place][], vertices: number) {
  const data = new Int16Array(vertices * 4)
  for (const [g, { base, vertices: n }] of shapes) {
    const { array } = g.attributes.normal
    for (let i = 0; i < n; i++)
      for (let k = 0; k < 3; k++) {
        const v = array[i * 3 + k]
        if (!(Math.abs(v) < 1.0001)) return
        data[(base + i) * 4 + k] = Math.round(Math.max(-1, Math.min(1, v)) * 32767)
      }
  }
  return data
}
const layoutOf = (g: T.BufferGeometry) =>
  vertexNames(g)
    .map((k) => k + kind(g.attributes[k]))
    .join()
function join(members: Part[], fine: boolean) {
  const [first] = members[0].shapes
  const shapes = new Map<T.BufferGeometry, Place>()
  // Several shells may share the same vertices and corners.
  const known: [T.BufferGeometry, Place][] = []
  const same = (a: T.BufferGeometry, b: T.BufferGeometry) =>
    a.index === b.index &&
    a.drawRange.start === b.drawRange.start &&
    a.drawRange.count === b.drawRange.count &&
    names.every((k) => a.attributes[k] === b.attributes[k])
  const names = vertexNames(first)
  const byPosition = new Map<unknown, typeof known>()
  const geometry = new T.BufferGeometry()
  let vertices = 0,
    corners = 0
  const waiting: Place[] = []
  const makers = new Map(members.flatMap((m) => m.shapes.map((g) => [g, m] as const)))
  for (const g of makers.keys()) {
    if (shapes.has(g)) continue
    const alike = byPosition.get(g.attributes.position) ?? []
    byPosition.set(g.attributes.position, alike)
    const twin = alike.find(([other]) => same(g, other))
    const note = laterOf(g)
    // A light version has a place of its own, as it will move to the full shape.
    const put = (place: Place) => {
      if (!note) return void shapes.set(g, place)
      const cuts = cutsFor(note.corners, place.count, boxOf(g))
      const rest = names.map((name): [string, Format] => [name, formatOf(g, name)])
      const wait: Wait = { note, start: 0, base: 0, geometry, formats: rest, users: [] }
      const own = { ...place, cuts, spare: undefined, wait }
      waiting.push(own)
      shapes.set(g, own)
    }
    if (twin) {
      put(twin[1])
      continue
    }
    const size = g.attributes.position.count
    const whole = (g.index ?? g.attributes.position).count
    const from = Math.max(0, g.drawRange.start),
      count = Math.min(whole, g.drawRange.start + g.drawRange.count) - from
    const place: Place = {
      start: corners,
      count,
      vertices: size,
      base: vertices,
      cuts: cut(g, from, count),
    }
    corners += count
    if (fine && count >= 3 * smallest && !(count % 3) && g.attributes.position.itemSize === 3) {
      const room = 3 * Math.ceil(count * 0.4)
      const scale = e.fromArray(makers.get(g)!.matrix).getMaxScaleOnAxis() || 1
      place.spare = { start: corners, room, g, from, scale }
      corners += room
    }
    put(place)
    alike.push([g, place])
    known.push([g, place])
    vertices += size
  }
  // Room for what comes later lies behind everything that is there.
  const room = { vertices: 0, corners: 0 }
  for (const { wait } of waiting) {
    wait!.start = corners + room.corners
    wait!.base = vertices + room.vertices
    room.corners += wait!.note.corners
    room.vertices += wait!.note.vertices
  }
  for (const name of names) {
    const a = first.attributes[name]
    // One format for as many shapes as can be, so that they share pipelines.
    if (name === 'normal' && a.array instanceof Float32Array && a.itemSize === 3) {
      const data = shortNormals(known, vertices)
      if (data) {
        geometry.setAttribute(name, new T.BufferAttribute(data, 4, true))
        continue
      }
    }
    const type = a.array.constructor as Float32ArrayConstructor
    // Three short numbers take the room of four. Cards read them faster so.
    const size = type.BYTES_PER_ELEMENT < 4 && a.itemSize === 3 ? 4 : a.itemSize
    const data = new type(vertices * size)
    for (const [g, { base, vertices: n }] of known) {
      const own = g.attributes[name] as T.BufferAttribute
      const { array } = own
      // A coarser version can hold its paint in bytes where the full one has fractions.
      if (kind(own) !== kind(a))
        data.set(inFormat(g, name, { ...formatOf(first, name), size }, 0, n), base * size)
      else if (size === a.itemSize) data.set(array.subarray(0, n * size), base * size)
      else
        for (let i = 0; i < n; i++)
          for (let k = 0; k < 3; k++) data[(base + i) * 4 + k] = array[i * 3 + k]
    }
    const Kind = a instanceof T.Float16BufferAttribute ? T.Float16BufferAttribute : T.BufferAttribute
    geometry.setAttribute(name, new Kind(data, size, a.normalized))
  }
  const index = new Uint32Array(corners)
  for (const [g, { start, count, base }] of known) {
    const from = Math.max(0, g.drawRange.start)
    const own = g.index?.array
    if (own) for (let i = 0; i < count; i++) index[start + i] = base + own[from + i]
    else for (let i = 0; i < count; i++) index[start + i] = base + from + i
  }
  geometry.setIndex(new T.BufferAttribute(index, 1))
  if (waiting.length) {
    rooms.set(geometry.index!, room.corners)
    for (const name of names)
      rooms.set(geometry.attributes[name], room.vertices * geometry.attributes[name].itemSize)
    for (const { wait } of waiting)
      for (const [name, format] of wait!.formats)
        Object.assign(format, kindOf(geometry.attributes[name]))
  }
  // The card keeps the only copy.
  for (const a of [geometry.index!, ...Object.values(geometry.attributes)])
    (a as T.BufferAttribute).onUpload(function (this: T.BufferAttribute) {
      this.array = new (this.array.constructor as Uint8ArrayConstructor)(0)
    })
  // Three binds everything for a draw of nothing. The pieces follow.
  geometry.setDrawRange(0, 0)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1e5)
  return { geometry, shapes }
}

// Houses and their shade differ in how they are drawn, not in shape. A set whose
// shapes are all in another uses the lists of that one.
function joinAll(sets: Part[][], fine: boolean) {
  const made = new Map<Part[], ReturnType<typeof join>>()
  const like = new Map<string, ReturnType<typeof join>[]>()
  const all = sets.map((members) => {
    const shapes = [...new Set(members.flatMap((m) => m.shapes))]
    const { attributes } = shapes[0]
    return {
      members,
      shapes,
      size: shapes.reduce((n, g) => n + g.attributes.position.count, 0),
      key: vertexNames(shapes[0])
        .map((k) => k + kind(attributes[k]))
        .join(),
    }
  })
  for (const { members, shapes, key } of all.sort((a, b) => b.size - a.size)) {
    const others = like.get(key) ?? []
    like.set(key, others)
    const found = others.find((other) => shapes.every((g) => other.shapes.has(g)))
    if (!found) {
      const own = join(members, fine)
      others.push(own)
      made.set(members, own)
      continue
    }
    const geometry = new T.BufferGeometry()
    for (const name of vertexNames(found.geometry))
      geometry.setAttribute(name, found.geometry.attributes[name])
    geometry.setIndex(found.geometry.index)
    geometry.setDrawRange(0, 0)
    geometry.boundingSphere = found.geometry.boundingSphere
    made.set(members, { geometry, shapes: found.shapes })
  }
  return made
}

// How an attribute lies on the card, and what a shape has there that lacks it.
type Format = {
  type: Float32ArrayConstructor
  size: number
  normalized: boolean
  half: boolean
  plain: number[]
}
const kindOf = (a: T.BufferAttribute | T.InterleavedBufferAttribute) => ({
  type: a.array.constructor as Float32ArrayConstructor,
  size: a.itemSize,
  normalized: a.normalized,
  half: a instanceof T.Float16BufferAttribute,
})
export function formatOf(g: T.BufferGeometry, name: string): Format {
  const a = g.attributes[name]
  return { ...kindOf(a), plain: Array.from({ length: a.itemSize }, (_, k) => a.getComponent(0, k)) }
}
/** A stretch of an attribute of `g` in some format. */
export function inFormat(g: T.BufferGeometry, name: string, format: Format, from: number, to: number) {
  const { type, size, normalized, half, plain } = format
  const a = g.attributes[name] as T.BufferAttribute | undefined
  if (a && kind(a) === type.name + size + normalized + half)
    return a.array.subarray(from * size, to * size)
  const out = new type((to - from) * size)
  // Three short numbers take the room of four, and the fourth stays empty.
  const width = Math.min(size, a?.itemSize ?? plain.length)
  const one = normalized ? T.MathUtils.normalize(1, out) : 1
  for (let i = from; i < to; i++)
    for (let k = 0; k < width; k++) {
      let v = a ? a.getComponent(i, k) : plain[k]
      if (half) v = T.DataUtils.toHalfFloat(v)
      else if (normalized)
        v = Math.round(Math.max(out instanceof Uint8Array ? 0 : -1, Math.min(1, v)) * one)
      out[(i - from) * size + k] = v
    }
  return out
}
// How many more numbers a list has room for than it has.
const rooms = new WeakMap<object, number>()

// Sends the shapes of some groups to the card a part at a time. Three would send
// each list whole when it is first drawn, all in one frame.
function parcelOf(gl: WebGL2RenderingContext, groups: Group[]) {
  type List = { from: T.BufferAttribute; to: T.GLBufferAttribute; target: number; left: number }
  let lists: List[] | undefined
  function begin() {
    const types = new Map<unknown, number>([
      [Float32Array, gl.FLOAT],
      [Uint32Array, gl.UNSIGNED_INT],
      [Uint16Array, gl.UNSIGNED_SHORT],
      [Int16Array, gl.SHORT],
      [Uint8Array, gl.UNSIGNED_BYTE],
      [Uint8ClampedArray, gl.UNSIGNED_BYTE],
      [Int8Array, gl.BYTE],
    ])
    const known = new Map<T.BufferAttribute, List>()
    const listOf = (from: T.BufferAttribute, target: number) => {
      let list = known.get(from)
      if (!list) {
        const { array, itemSize, count, normalized } = from
        const buffer = gl.createBuffer()!
        gl.bindBuffer(target, buffer)
        const more = rooms.get(from) ?? 0
        gl.bufferData(target, array.byteLength + more * array.BYTES_PER_ELEMENT, gl.STATIC_DRAW)
        const type =
          from instanceof T.Float16BufferAttribute ? gl.HALF_FLOAT : types.get(array.constructor)!
        const size = array.BYTES_PER_ELEMENT as 1 | 2 | 4
        const to = new T.GLBufferAttribute(
          buffer,
          type,
          itemSize,
          size,
          count + more / itemSize,
          normalized,
        )
        known.set(from, (list = { from, to, target, left: array.byteLength }))
      }
      return list.to
    }
    for (const { geometry } of groups.map(({ mesh }) => mesh)) {
      for (const [name, a] of Object.entries(geometry.attributes))
        if (!(a instanceof T.InstancedBufferAttribute))
          geometry.setAttribute(name, listOf(a as T.BufferAttribute, gl.ARRAY_BUFFER) as never)
      geometry.setIndex(listOf(geometry.index!, gl.ELEMENT_ARRAY_BUFFER) as never)
    }
    return [...known.values()]
  }
  // With 0, only tells how much is left of what was begun.
  return (bytes: number) => {
    if (lists ? !lists.length : !bytes) return 0
    // The list of corners belongs to whatever was drawn last. Leave that alone.
    const last = gl.getParameter(gl.VERTEX_ARRAY_BINDING)
    gl.bindVertexArray(null)
    lists ??= begin()
    for (const list of lists) {
      if (bytes <= 0) break
      const { from, to, target, left } = list
      const each = from.array.BYTES_PER_ELEMENT
      const n = Math.min(left / each, Math.ceil(bytes / each))
      const done = from.array.length - left / each
      gl.bindBuffer(target, to.buffer)
      gl.bufferSubData(target, done * each, from.array as Uint8Array, done, n)
      list.left -= n * each
      bytes -= n * each
      if (!list.left) from.onUploadCallback()
    }
    gl.bindVertexArray(last)
    lists = lists.filter(({ left }) => left)
    return lists.reduce((sum, list) => sum + list.left, 0)
  }
}

// The shapes as they were built are not needed again once they are joined, unless
// something that is drawn by itself uses them too, or will (`scene.userData.later`).
function forget(scene: T.Scene, shapes: Iterable<T.BufferGeometry>) {
  const kept = new Set<unknown>()
  const keep = (geometry?: T.BufferGeometry) => {
    if (geometry)
      for (const a of [geometry.index, ...Object.values(geometry.attributes)]) if (a) kept.add(a.array)
  }
  scene.traverse((o) => keep((o as T.Mesh).geometry))
  ;((scene.userData.later ?? []) as T.BufferGeometry[]).forEach(keep)
  for (const { index, attributes } of shapes)
    for (const a of [index, ...Object.values(attributes)])
      if (
        a instanceof T.BufferAttribute &&
        !(a instanceof T.InstancedBufferAttribute) &&
        !kept.has(a.array)
      )
        a.array = new (a.array.constructor as Uint8ArrayConstructor)(0)
}

// Take a mesh out of the scene. What hangs from it stays.
function retire(mesh: T.Mesh) {
  const { parent } = mesh
  if (mesh.children.length && parent) {
    const stand = new T.Object3D()
    stand.matrixAutoUpdate = false
    stand.matrix.copy(mesh.matrix)
    parent.add(stand)
    stand.add(...mesh.children)
    stand.updateMatrixWorld(true)
  }
  mesh.removeFromParent()
}

const joins = new WeakMap<T.Scene, ReturnType<typeof joinParts>>()
export const joinedIn = (scene: T.Scene) => joins.get(scene)

// Join everything in the scene. With `more`, places are added later, so the shapes
// as they were built stay until `forget`.
export function joinParts(renderer: T.WebGLRenderer, scene: T.Scene, fine = false, more = false) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const multi = gl.getExtension('WEBGL_multi_draw')
  const groups: Group[] = []
  const table: Table = { value: null, order: { value: orderOf(1) } }
  // The card takes as long over a piece that is left out as over a small one that
  // is drawn, and most of the fair is out of view. So a view gets lists of its own
  // that hold only what is drawn, for all groups together. Their places go to the
  // card before the first draw, as a card stops and starts again when something is
  // sent in the middle. The sun and whatever else chooses while it draws take
  // stretches of the full lists instead.
  let lists = { counts: new Int32Array(0), starts: new Int32Array(0), copies: new Int32Array(0) }
  function pack() {
    const room = [...shown].reduce((n, { counts }) => n + counts.length, 0)
    if (lists.counts.length < room) {
      const [counts, starts, copies] = [0, 0, 0].map(() => new Int32Array(room))
      lists = { counts, starts, copies }
      table.order.value.dispose()
      table.order.value = orderOf(room)
    }
    const order = table.order.value
    const bases = order.image.data as Float32Array
    const places = (table.value as T.DataTexture).image.data as Float32Array
    let n = 0
    for (const group of shown) {
      const { colour } = group
      const at = n
      group.packed = undefined
      if (!colour.triangles) continue
      const first = group.mesh.geometry.attributes.joinedFirst.getX(0)
      const { counts, starts, copies, used, many } = colour
      for (let k = 0; k < many; k++) {
        const i = used[k],
          count = counts[i]
        if (!count) continue
        const base = places[first + i]
        // Neighbours in one shape are one piece to the card.
        const last = n - 1
        if (
          last >= at &&
          bases[last] === base &&
          lists.copies[last] === copies[i] &&
          lists.starts[last] + 4 * lists.counts[last] === starts[i]
        ) {
          lists.counts[last] += count
          continue
        }
        lists.counts[n] = count
        lists.starts[n] = starts[i]
        lists.copies[n] = copies[i]
        bases[n++] = base
      }
      group.packed = { of: colour, at, count: n - at }
    }
    if (!n) return
    order.clearUpdateRanges()
    // Three sends a stretch of one row at a time.
    for (let from = 0; from < n; from += 4 * width)
      order.addUpdateRange(from, Math.min(4 * width, n - from))
    order.needsUpdate = true
    renderer.initTexture(order)
  }
  const shifts = new WeakMap<WebGLProgram, WebGLUniformLocation | null>()
  function shiftOf(used: T.Material) {
    const { program } = (renderer.properties.get(used) as { currentProgram: { program: WebGLProgram } })
      .currentProgram
    if (!shifts.has(program)) shifts.set(program, gl.getUniformLocation(program, 'joinedShift'))
    return shifts.get(program)!
  }
  const [depth, depthAlone] = [true, false].map((copied) => {
    const material = new T.MeshDepthMaterial()
    Object.assign(material, { extensions: { multiDraw: true } })
    material.customProgramCacheKey = () => 'joined'
    material.onBeforeCompile = (shader) => placed(shader, table, copied)
    return material
  })

  // Sets that choose between meshes with distance. Three asks them while it draws,
  // which is after the pieces are chosen.
  const swaps = new Set<T.LOD>()
  // The groups in the scene. Those of a place that is still on its way are not.
  const shown = new Set<Group>()
  const joint = new WeakSet<T.Mesh>()
  // Finishes by what they need to know, so that a later place has nothing to compile.
  const finishes = new Map<string, T.Material>()
  const finishOf = (key: string, make: () => T.Material) => {
    const finish = finishes.get(key) ?? make()
    finishes.set(key, finish)
    return finish
  }
  // What has to be on the card before the next view.
  const unsent: (() => void)[] = []
  // Shapes whose light version is drawn.
  const waits: Wait[] = []
  // The shapes as they were built.
  const built = new Set<T.BufferGeometry>()
  // How much of the table is taken.
  let slots = 0
  // Whether the card has the table. Parts of it can only follow the whole.
  let sent = false
  // Take room in the table, in a larger one if this is full.
  function reserve(count: number) {
    const at = slots
    slots += Math.ceil(count / 4) * 4
    const old = table.value as T.DataTexture | null
    const line = width * 4
    if (old && slots <= old.image.data!.length) return at
    const spare = (fine ? spareSlots : 0) + (old || more ? slots : 0)
    const height = Math.ceil((slots + spare) / line)
    const data = new Float32Array(line * height)
    if (old) data.set(old.image.data as Float32Array)
    old?.dispose()
    const texture = new T.DataTexture(data, width, height, T.RGBAFormat, T.FloatType)
    texture.needsUpdate = true
    texture.onUpdate = () => (sent = true)
    sent = false
    table.value = texture
    return at
  }

  // Join what is under one object and not joined yet.
  function take(root: T.Object3D) {
    const origin = slots
    const added: Group[] = []
    const sets = new Map<string, Part[]>()
    const add = (part: Part) => {
      const { mesh, shapes } = part
      const { attributes } = shapes[0]
      const key = [
        (mesh.material as T.Material).uuid,
        part.copied,
        mesh.customDepthMaterial?.uuid,
        mesh.matrixWorld.determinant() < 0,
        mesh.castShadow,
        mesh.receiveShadow,
        mesh.renderOrder,
        !!part.colour,
        part.own && part.own.name + part.own.size,
        ...vertexNames(shapes[0]).map((k) => k + kind(attributes[k])),
      ].join()
      const set = sets.get(key)
      if (set) set.push(part)
      else sets.set(key, [part])
    }
    if (multi)
      root.traverse((mesh) => {
        if (versioned(mesh)) mesh.takeParts().forEach(add)
        else if (eligible(mesh)) add(carried(mesh))
      })
    const rows: number[] = []
    const pieces: { base: number; wide: boolean }[] = []
    const made = joinAll([...sets.values()], fine)
    // Finishes that differ in a few lines share a shader.
    const shared = share(
      new Map(
        [...sets].map(([key, [{ mesh, shapes, copied, colour, own }]]) => [
          key,
          {
            material: mesh.material as T.MeshStandardMaterial,
            geometry: shapes[0],
            layout: layoutOf(made.get(sets.get(key)!)!.geometry),
            copied,
            colour: !!colour,
            apart: [own && own.name + own.size, mesh.receiveShadow].join(),
          },
        ]),
      ),
      renderer,
    )
    for (const [key, members] of sets) {
      const { geometry, shapes } = made.get(members)!
      const boxes: T.Box3[] = [],
        items: Item[] = []
      const counts: number[] = [],
        starts: number[] = [],
        copies: number[] = []
      const firstPiece = pieces.length
      for (const part of members) {
        const { mesh, matrix, colour, cells, own } = part
        const whole = part.shapes.map((g) => shapes.get(g)!)
        const [{ start, count, base }] = whole
        const from = boxes.length
        const box = new T.Box3()
        const spheres: number[] = []
        const row = rows.length
        // The copies that are drawn in pieces.
        const split: number[] = []
        for (const run of runs(part, (whole[0].wait?.note.corners ?? count) / 3)) {
          pieces.push({ base: rows.length / 4, wide: rowsFor(own) > 4 })
          for (const i of run.copies) {
            const at = rows.length
            for (let k = 0; k < 4 * rowsFor(own); k++) rows.push(0)
            // DELZA's shade is a list that runs on with the number of the corner.
            writeCopy(rows, at, i, matrix, colour, own, own?.name === 'lightOffset' ? -base : 0)
          }
          if (cells) {
            const [g] = part.shapes
            if (!g.boundingSphere) g.computeBoundingSphere()
            if (run.copies.length > 1) run.box.getBoundingSphere(ball)
            else ball.copy(g.boundingSphere!).applyMatrix4(e.fromArray(matrix, run.copies[0] * 16))
            spheres.push(...ball.center.toArray(), ball.radius)
          }
          // The cuts of one shape stand in the same place. A set that is filled again
          // has no place yet, even with room for a single plant.
          const { cuts } = whole[0]
          const single = run.copies.length === 1 && cuts.length > 1 && !cells && !part.refills
          if (single) split.push(run.copies[0])
          for (const [k, piece] of (single ? cuts : [{ start: 0, count, box: run.box }]).entries()) {
            if (k) pieces.push(pieces[pieces.length - 1])
            const bounds = single ? copyBox(piece.box, matrix, run.copies[0]) : piece.box
            box.union(bounds.expandByScalar(0.005))
            boxes.push(bounds)
            counts.push(piece.count)
            starts.push((start + piece.start) * 4)
            copies.push(run.copies.length)
          }
        }
        if (mesh.parent instanceof T.LOD) swaps.add(mesh.parent)
        const chain: T.Object3D[] = []
        for (let o: T.Object3D | null = mesh; o && o !== scene; o = o.parent) chain.push(o)
        const item: Item = {
          mesh,
          chain,
          box,
          from,
          to: boxes.length,
          share: part.share,
          tell: watching.get(mesh),
          whole: whole[0],
          fixed: !part.share && !part.refills && !moves(mesh) && own?.name !== 'lightOffset',
          carried: chain.some((o) => moving.has(o))
            ? { row, world: new T.Matrix4().fromArray(matrix), cuts: whole[0].cuts.map((c) => c.box) }
            : undefined,
          refill: part.refills
            ? {
                set: mesh as Several,
                row,
                held: -1,
                own: own && (mesh.geometry.attributes[own.name] as T.BufferAttribute),
              }
            : undefined,
          versions: cells && {
            starts: whole.map((w) => w.start * 4),
            counts: whole.map((w) => w.count),
            cells,
            spheres: Float32Array.from(spheres),
            vanishes: part.vanishes,
          },
        }
        items.push(item)
        const places = split.map((i) => Float32Array.from({ length: 16 }, (_, k) => matrix[i * 16 + k]))
        whole.forEach(({ wait }, v) => {
          if (wait && (cells || !v)) wait.users.push((place) => arrive(group, item, place, v, places))
        })
      }
      const [{ mesh: model }] = members
      const material = model.material as T.Material
      const { copied, colour, own } = members[0]
      const finish = finishOf(key, () => finishFrom(material, table, copied, own, shared.get(key)))
      geometry.setAttribute(
        'joinedFirst',
        // One number for all the copies there will ever be.
        new T.InstancedBufferAttribute(new Float32Array([origin + firstPiece]), 1, false, 1 << 30),
      )
      let mesh = new T.Mesh(geometry, finish)
      if (copied) {
        const set = (mesh = new T.InstancedMesh(geometry, finish, 1))
        if (colour) set.instanceColor = new T.InstancedBufferAttribute(new Float32Array([1, 1, 1]), 3)
      }
      // Only tells which way round the triangles go.
      if (model.matrixWorld.determinant() < 0) mesh.scale.x = -1
      mesh.name = 'joined ' + (material.name || material.customProgramCacheKey().slice(-40))
      mesh.castShadow = model.castShadow
      mesh.receiveShadow = model.receiveShadow
      mesh.renderOrder = model.renderOrder
      mesh.frustumCulled = false
      mesh.updateMatrix()
      mesh.matrixAutoUpdate = false
      mesh.layers.enableAll()
      mesh.layers.disable(sunOnly)
      mesh.customDepthMaterial = model.customDepthMaterial
        ? finishOf(key + 'depth', () => finishFrom(model.customDepthMaterial!, table, copied, own))
        : copied
          ? depth
          : depthAlone
      const choice = () => ({
        counts: new Int32Array(counts.length),
        starts: Int32Array.from(starts),
        copies: Int32Array.from(copies),
        used: [],
        many: 0,
        triangles: 0,
      })
      const group: Group = {
        mesh,
        items,
        boxes,
        counts: Int32Array.from(counts),
        starts: Int32Array.from(starts),
        copies: Int32Array.from(copies),
        colour: choice(),
        shadow: choice(),
      }
      groups.push(group)
      joint.add(group.mesh)
      added.push(group)
      const draw = (choice: Choice, used: T.Material) => {
        const { counts, starts, copies, triangles, used: pieces, many } = choice
        if (!triangles) return
        const shift = shiftOf(used)
        const { packed } = group
        if (packed?.of === choice) {
          const { at, count } = packed
          gl.uniform1i(shift, -1 - at)
          multi!.multiDrawElementsInstancedWEBGL(
            gl.TRIANGLES,
            lists.counts,
            at,
            gl.UNSIGNED_INT,
            lists.starts,
            at,
            lists.copies,
            at,
            count,
          )
          renderer.info.render.calls++
          renderer.info.render.triangles += triangles
          return
        }
        for (let k = 0; k < many;) {
          const from = pieces[k]
          let to = from
          while (k < many && pieces[k] - to <= gap) to = pieces[k++]
          gl.uniform1i(shift, from)
          multi!.multiDrawElementsInstancedWEBGL(
            gl.TRIANGLES,
            counts,
            from,
            gl.UNSIGNED_INT,
            starts,
            from,
            copies,
            from,
            to + 1 - from,
          )
          renderer.info.render.calls++
        }
        renderer.info.render.triangles += triangles
      }
      mesh.onBeforeRender = (_renderer, _scene, camera) => {
        if (camera === chosen) return
        group.packed = undefined
        choose(group, group.colour, camera, look(camera))
      }
      mesh.onAfterRender = (_renderer, _scene, _camera, _geometry, used) => {
        const culls = used === finish && material.side === T.FrontSide
        // Through three's own record, or it takes later backs for hidden.
        if (culls) renderer.state.enable(gl.CULL_FACE)
        draw(group.colour, used)
        settle(group)
      }
      mesh.onBeforeShadow = (_renderer, _object, eye, sun, _geometry, material) => {
        ;(material as T.MeshDepthMaterial).map = null
        // Three reads the layers of the sun's own camera, if it has any.
        // The width of a dot of its map, in metres.
        const texel =
          2 / (sun.projectionMatrix.elements[5] * (renderer.getRenderTarget()?.height ?? 2048))
        choose(
          group,
          group.shadow,
          sun.layers.mask & ~1 ? sun : eye,
          look(sun),
          elsewhere.get(sun),
          texel,
        )
      }
      mesh.onAfterShadow = (_renderer, _object, _eye, _sun, _geometry, used) => {
        draw(group.shadow, used)
        settle(group)
      }
      for (const { mesh } of members) retire(mesh)
      mesh.updateMatrixWorld(true)
    }

    if (added.length) {
      // The pieces come first, then the copies.
      const head = Math.ceil(pieces.length / 4) * 4
      reserve(head + rows.length)
      const texture = table.value as T.DataTexture
      const data = texture.image.data as Float32Array
      const first = origin + head
      pieces.forEach(({ base, wide }, i) => (data[origin + i] = (wide ? -1 : 1) * (first / 4 + base)))
      data.set(rows, first)
      renew(texture, origin, head + rows.length)
      for (const { items } of added)
        for (const { refill, carried } of items) {
          if (refill) refill.row += first
          if (carried) carried.row += first
        }
    }
    for (const set of sets.values()) for (const { shapes } of set) for (const g of shapes) built.add(g)
    const parcel = parcelOf(gl, added)
    const own = [...new Set([...made.values()].flatMap(({ shapes }) => [...shapes.values()]))].flatMap(
      ({ wait }) => wait ?? [],
    )
    waits.push(...own)
    const finish = () => void (parcel(0) && parcel(Infinity))
    // Three would send it by itself, without room for what comes later.
    if (own.length) unsent.push(() => parcel(Infinity))
    return {
      groups: added,
      finish,
      // Put up to so many bytes on the card. Tells how many are left.
      send(bytes: number) {
        const left = parcel(bytes)
        if (!left && table.value) renderer.initTexture(table.value)
        return left
      },
      // Draw it from the next frame on.
      show() {
        finish()
        for (const group of added) {
          shown.add(group)
          scene.add(group.mesh)
        }
      },
    }
  }

  // Draw the full shape from now on. `split` has the copies that go in pieces.
  function arrive(group: Group, item: Item, place: Place, v: number, split: Float32Array[]) {
    const { start, count, cuts } = place
    if (item.versions) {
      item.versions.starts[v] = start * 4
      item.versions.counts[v] = count
      return
    }
    for (let i = item.from; i < item.to; i++) {
      const k = i - item.from
      const piece = split.length ? cuts[k % cuts.length] : { start: 0, count }
      group.counts[i] = piece.count
      for (const { starts } of [group, group.colour, group.shadow]) starts[i] = (start + piece.start) * 4
      if (split.length)
        group.boxes[i]
          .copy(copyBox(cuts[k % cuts.length].box, split[Math.floor(k / cuts.length)], 0))
          .expandByScalar(0.005)
    }
    if (item.carried && split.length) {
      item.carried.cuts = cuts.map(({ box }) => box)
      // It may have moved since.
      item.carried.world.elements.fill(0)
    }
    item.whole = place
  }

  const frustum = new T.Frustum(),
    clip = new T.Matrix4()
  function look(camera: T.Camera) {
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    return frustum.setFromProjectionMatrix(clip, camera.coordinateSystem, camera.reversedDepth)
  }
  // Copy a set into the table again if it has changed.
  function refill(to: NonNullable<Item['refill']>) {
    const { set, row, own } = to
    const { count, instanceMatrix, instanceColor } = set
    if (to.held === instanceMatrix.version || !count) return count
    to.held = instanceMatrix.version
    const texture = table.value as T.DataTexture
    const data = texture.image.data as Float32Array
    const start = row
    const carries = own && { name: '', size: own.itemSize, values: numbers(own, count) }
    const colours = instanceColor ? numbers(instanceColor, count) : undefined
    const length = 4 * rowsFor(carries)
    for (let i = 0; i < count; i++)
      writeCopy(data, start + i * length, i, instanceMatrix.array, colours, carries)
    renew(texture, start, count * length)
    return count
  }
  // Write the place of a mesh again when what it hangs from has moved.
  function follow({ mesh, chain, box, from, carried }: Item, boxes: T.Box3[]) {
    const { row, world, cuts } = carried!
    e.multiplyMatrices(chain[1].matrixWorld, mesh.matrix)
    if (e.equals(world)) return
    world.copy(e)
    const texture = table.value as T.DataTexture
    writeCopy(texture.image.data as Float32Array, row, 0, world.elements)
    renew(texture, row, 16)
    box.makeEmpty()
    cuts.forEach((cut, k) =>
      box.union(boxes[from + k].copy(cut).applyMatrix4(world).expandByScalar(0.005)),
    )
  }
  // Send a part of the table up again. Each line goes by itself.
  function renew(texture: T.DataTexture, start: number, length: number) {
    texture.needsUpdate = true
    if (!sent) return
    const line = width * 4
    for (let from = start; from < start + length;) {
      const to = Math.min(start + length, (Math.floor(from / line) + 1) * line)
      texture.addUpdateRange(from, to - from)
      from = to
    }
  }
  const sides = Array.from({ length: 6 }, () => new T.Plane())
  // The pieces of one copy that are in view, each as fine as its distance needs.
  function step(
    { items }: Group,
    to: Choice,
    { shape, copies }: NonNullable<Item['steps']>,
    copy: NonNullable<Item['steps']>['copies'][0],
    at: ArrayLike<number>,
    focal: number,
    view: T.Frustum,
    mesh: T.Mesh,
    hidden?: Hidden,
    texel = 0,
  ) {
    const { box, place: m, back, most, least } = copy
    if ((copies.length > 1 || items.length > 1) && !view.intersectsBox(box)) return
    if (copies.length > 1 && hidden?.(box, mesh)) return
    // The sides of the view, in the space of the shape. Lengths stay in metres.
    view.planes.forEach(({ normal: { x, y, z }, constant }, i) => {
      sides[i].normal.set(
        x * m[0] + y * m[1] + z * m[2],
        x * m[4] + y * m[5] + z * m[6],
        x * m[8] + y * m[9] + z * m[10],
      )
      sides[i].constant = x * m[12] + y * m[13] + z * m[14] + constant
    })
    const { ball: balls, first, count } = shape
    const many = first.length > 8
    let i = copy.at
    middle.set(at[12], at[13], at[14])
    let slope = (error * least) / (most * focal)
    if (texel) {
      // The sun is equally far from everything. A fifth of a dot of its map is the
      // measure: the shape that is lit is finer, and must not stand in its own shade.
      middle.addVectors(box.min, box.max).multiplyScalar(0.5)
      middle.y += 1e4
      slope = (0.2 * texel * least) / (1e4 * most)
    }
    middle.applyMatrix4(back)
    cutTo(shape, middle.x, middle.y, middle.z, slope, (k) => {
      if (many) {
        const x = balls[4 * k],
          y = balls[4 * k + 1],
          z = balls[4 * k + 2],
          r = balls[4 * k + 3] * most
        for (const { normal, constant } of sides)
          if (normal.x * x + normal.y * y + normal.z * z + constant < -r) return
        if (hidden) {
          ball.center.set(
            m[0] * x + m[4] * y + m[8] * z + m[12],
            m[1] * x + m[5] * y + m[9] * z + m[13],
            m[2] * x + m[6] * y + m[10] * z + m[14],
          )
          ball.radius = r
          if (hidden(ball.getBoundingBox(round), mesh)) return
        }
      }
      to.starts[i] = first[k] * 4
      to.used[to.many++] = i
      to.counts[i++] = count[k]
      to.triangles += count[k] / 3
    })
  }
  function writeBox(list: Float32Array, at: number, { min, max }: T.Box3) {
    list[at] = min.x
    list[at + 1] = min.y
    list[at + 2] = min.z
    list[at + 3] = max.x
    list[at + 4] = max.y
    list[at + 5] = max.z
  }
  function boundsOf(items: Item[]) {
    const list = new Float32Array(6 * items.length)
    items.forEach(({ box }, n) => writeBox(list, 6 * n, box))
    return { list, carried: [...items.keys()].filter((n) => items[n].carried) }
  }
  // The six sides of the view.
  const planes = new Float64Array(24)
  // As Frustum.intersectsBox, for a box in a list.
  function outside(list: Float32Array, at: number) {
    for (let i = 0; i < 24; i += 4) {
      const x = planes[i],
        y = planes[i + 1],
        z = planes[i + 2]
      const far =
        x * list[x > 0 ? at + 3 : at] +
        y * list[y > 0 ? at + 4 : at + 1] +
        z * list[z > 0 ? at + 5 : at + 2]
      if (far + planes[i + 3] < 0) return true
    }
    return false
  }
  function choose(group: Group, to: Choice, eye: T.Camera, view: T.Frustum, hidden?: Hidden, texel = 0) {
    const { items, boxes, counts, copies } = group
    const focal = (eye.projectionMatrix.elements[5] * viewHeight) / 2
    const at = eye.matrixWorld.elements
    for (let k = 0; k < to.many; k++) to.counts[to.used[k]] = 0
    to.many = 0
    to.triangles = 0
    const { list, carried } = (group.bounds ??= boundsOf(items))
    for (const n of carried) {
      follow(items[n], boxes)
      writeBox(list, 6 * n, items[n].box)
    }
    view.planes.forEach(({ normal, constant }, i) => {
      planes[4 * i] = normal.x
      planes[4 * i + 1] = normal.y
      planes[4 * i + 2] = normal.z
      planes[4 * i + 3] = constant
    })
    for (let n = 0; n < items.length; n++) {
      if (outside(list, 6 * n)) continue
      const item = items[n]
      const { mesh, chain, box, from, to: end, versions, share } = item
      if (!mesh.visible || !mesh.layers.test(eye.layers)) continue
      if (!chain.every((o) => o.visible) || hidden?.(box, mesh)) continue
      if (to === group.colour) item.tell?.(eye)
      if (item.steps) {
        for (const copy of item.steps.copies)
          step(group, to, item.steps, copy, at, focal, view, mesh, hidden, texel)
        continue
      }
      if (versions) {
        const { spheres, cells } = versions
        for (let i = from, k = 0; i < end; i++, k += 4) {
          ball.center.set(spheres[k], spheres[k + 1], spheres[k + 2])
          ball.radius = spheres[k + 3]
          if (!view.intersectsSphere(ball)) continue
          const d = Math.hypot(spheres[k] - at[12], spheres[k + 1] - at[13], spheres[k + 2] - at[14])
          const away = d - ball.radius
          if (versions.vanishes && ball.radius * focal < 0.75 * away) continue
          if (hidden?.(ball.getBoundingBox(round), mesh)) continue
          // A dropped feature may span nine tenths of a pixel.
          let v = cells.length - 1
          while (v && away <= (cells[v] * 0.5 * focal) / 0.9) v--
          to.starts[i] = versions.starts[v]
          to.used[to.many++] = i
          to.counts[i] = versions.counts[v]
          to.triangles += (versions.counts[v] / 3) * copies[i]
        }
        continue
      }
      if (item.refill) {
        to.used[to.many++] = from
        to.counts[from] = counts[from]
        to.copies[from] = refill(item.refill)
        to.triangles += (counts[from] / 3) * to.copies[from]
        continue
      }
      const one = end - from === 1
      // The triangles left after the pieces before this one.
      let left = Infinity
      if (share) {
        const total = counts.subarray(from, end).reduce((a, b) => a + b, 0)
        left =
          3 *
          Math.ceil(
            (total / 3) *
              share(box.getCenter(middle).distanceTo(ball.center.set(at[12], at[13], at[14]))),
          )
      }
      for (let i = from; i < end; i++) {
        const n = Math.min(counts[i], Math.max(0, left))
        left -= counts[i]
        if (!n) {
          if (left <= 0) break
          // Kept free for a shape that is still on its way.
          continue
        }
        if (!one && (!view.intersectsBox(boxes[i]) || hidden?.(boxes[i], mesh))) continue
        to.used[to.many++] = i
        to.counts[i] = n
        to.triangles += (n / 3) * copies[i]
      }
    }
  }
  // Exchange the shapes of a group for their pieces. The finest pieces hold the
  // corners of the whole shape in another order, so they take its place.
  function exchange(group: Group, found: Map<Place, Clusters>) {
    const texture = table.value as T.DataTexture
    const data = texture.image.data as Float32Array
    const start = group.mesh.geometry.attributes.joinedFirst.getX(0)
    const parts: NonNullable<Group['pending']>['parts'] = []
    const finest = new Map<Place, number>()
    for (const [place, shape] of found) {
      const { index, step, first, count } = shape
      // The finest pieces come first.
      let n = 0
      while (step[n] < 0) n++
      finest.set(place, n)
      if (laid.has(shape)) continue
      laid.add(shape)
      const corners = index.map((v) => v + place.base)
      const level = first[n] ?? index.length
      parts.push({ at: place.start, corners: corners.subarray(0, level) })
      if (level < index.length) parts.push({ at: place.spare!.start, corners: corners.subarray(level) })
      for (let i = 0; i < count.length; i++) first[i] += i < n ? place.start : place.spare!.start - level
      shape.index = new Uint32Array(0)
    }
    const boxes: T.Box3[] = [],
      counts: number[] = [],
      starts: number[] = [],
      copies: number[] = [],
      bases: number[] = []
    const items = group.items.map((item): Item => {
      const from = boxes.length
      const shape = found.get(item.whole)
      if (!shape) {
        for (let i = item.from; i < item.to; i++) {
          boxes.push(group.boxes[i])
          counts.push(group.counts[i])
          starts.push(group.starts[i])
          copies.push(group.copies[i])
          bases.push(data[start + i])
        }
        return { ...item, from, to: boxes.length }
      }
      const placed: NonNullable<Item['steps']>['copies'] = []
      const each = item.versions ? 1 : item.whole.cuts.length
      for (let i = item.from; i < item.to; i += each) {
        const box = group.boxes[i].clone()
        for (let k = 1; k < each; k++) box.union(group.boxes[i + k])
        const base = data[start + i]
        const at = Math.abs(base) * 4
        const place = new T.Matrix4().set(
          ...(Array.from(data.subarray(at, at + 12)) as Parameters<T.Matrix4['set']>),
        )
        place.elements[3] = place.elements[7] = place.elements[11] = 0
        place.elements[15] = 1
        const sides = corner.setFromMatrixScale(place)
        placed.push({
          at: boxes.length,
          box,
          place: place.elements,
          back: place.clone().invert(),
          most: Math.max(sides.x, sides.y, sides.z),
          least: Math.min(sides.x, sides.y, sides.z),
        })
        for (let k = 0; k < finest.get(item.whole)!; k++) {
          boxes.push(box)
          counts.push(0)
          starts.push(0)
          copies.push(1)
          bases.push(base)
        }
      }
      return { ...item, from, to: boxes.length, versions: undefined, steps: { shape, copies: placed } }
    })
    const at = reserve(bases.length)
    const now = table.value as T.DataTexture
    ;(now.image.data as Float32Array).set(bases, at)
    // The table is sent in fours.
    renew(now, at, slots - at)
    const choice = (): Choice => ({
      counts: new Int32Array(counts.length),
      starts: Int32Array.from(starts),
      copies: Int32Array.from(copies),
      used: [],
      many: 0,
      triangles: 0,
    })
    const then = () => {
      Object.assign(group, {
        items,
        boxes,
        counts: Int32Array.from(counts),
        starts: Int32Array.from(starts),
        copies: Int32Array.from(copies),
        colour: choice(),
        shadow: choice(),
        bounds: undefined,
      })
      const from = group.mesh.geometry.attributes.joinedFirst as T.BufferAttribute
      from.setX(0, at)
      from.needsUpdate = true
    }
    group.pending = { parts, then }
  }
  // Shapes whose corners are in the lists.
  const laid = new WeakSet<Clusters>()
  // Called right after a group is drawn, while its lists are bound. While people
  // walk, one a frame.
  let settled = false,
    atOnce = false
  function settle(group: Group) {
    const { pending } = group
    if (!pending || settled) return
    settled = !atOnce
    for (const { at, corners } of pending.parts)
      gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, at * 4, corners)
    group.pending = undefined
    pending.then()
  }
  // The camera that the present choice was made for.
  let chosen: T.Camera | undefined
  const overrides = new Map<string, T.Material>()
  const start = take(scene)
  start.show()
  const joined = {
    groups,
    // Put the first shapes on the card ahead of the first view, a part at a time.
    send: start.send,
    // Join a place that came later. Its finishes, light and matrices must be ready.
    // It is drawn once it is shown.
    add(root: T.Object3D) {
      const { groups, send, show } = take(root)
      return { groups, send, show }
    },
    /** Shapes that are drawn as light versions, each with room for the full one. */
    waits,
    /** Puts a full shape on the card, a part at a time. Gives what draws it. */
    async fill(
      { start, base, geometry, formats, users, note }: Wait,
      full: T.BufferGeometry,
      pause: () => Promise<unknown>,
    ) {
      const { count: vertices } = full.attributes.position
      const corners = (full.index ?? full.attributes.position).count
      if (vertices !== note.vertices || corners !== note.corners)
        throw Error('Another shape than expected')
      const put = (
        target: number,
        to: unknown,
        at: number,
        list: ArrayBufferView & { BYTES_PER_ELEMENT: number },
      ) => {
        const last = gl.getParameter(gl.VERTEX_ARRAY_BINDING)
        gl.bindVertexArray(null)
        gl.bindBuffer(target, (to as T.GLBufferAttribute).buffer)
        gl.bufferSubData(target, at * list.BYTES_PER_ELEMENT, list)
        gl.bindVertexArray(last)
      }
      const most = 1 << 17
      for (const [name, format] of formats)
        for (let from = 0; from < vertices; from += most) {
          const list = inFormat(full, name, format, from, Math.min(vertices, from + most))
          put(
            gl.ARRAY_BUFFER,
            geometry.attributes[name],
            (base + from) * format.size,
            list as Uint8Array,
          )
          await pause()
        }
      const own = full.index?.array
      for (let from = 0; from < corners; from += 4 * most) {
        const list = new Uint32Array(Math.min(corners - from, 4 * most))
        for (let i = 0; i < list.length; i++) list[i] = base + (own ? own[from + i] : from + i)
        put(gl.ELEMENT_ARRAY_BUFFER, geometry.index, start + from, list)
        await pause()
      }
      const place: Place = { start, base, vertices, count: corners, cuts: cut(full, 0, corners) }
      return () => users.forEach((use) => use(place))
    },
    // Let go of the shapes as they were built, once nothing more is to come.
    forget() {
      forget(scene, built)
      built.clear()
    },
    // Choose for a whole pass. Without a shadow to refresh, what shows nothing
    // leaves the pass altogether.
    prepare(camera: T.Camera, hidden: Hidden | undefined, casting: boolean) {
      settled = false
      start.finish()
      for (const send of unsent.splice(0)) send()
      const view = look(camera)
      for (const lod of swaps) if (lod.autoUpdate) lod.update(camera)
      for (const group of shown) {
        choose(group, group.colour, camera, view, hidden)
        group.mesh.visible = casting || group.colour.triangles > 0
      }
      if (probe?.loose) for (const group of shown) group.packed = undefined
      else pack()
      chosen = camera
    },
    // Cut the shapes into pieces that follow the distance, one group at a time.
    async refine(cut: Cutter, together = false) {
      atOnce = together
      const fixed = new Map<Place, boolean>()
      for (const { whole, fixed: still } of groups.flatMap(({ items }) => items))
        if (whole.spare) fixed.set(whole, still && fixed.get(whole) !== false)
      const shapes = new Map<Place, Promise<Clusters | undefined>>()
      for (const [place, still] of fixed) {
        const { g, from, scale } = place.spare!
        if (still) shapes.set(place, cut(jobOf(g, from, place.count, scale)))
      }
      await Promise.all(
        groups.map(async (group) => {
          const found = new Map<Place, Clusters>()
          for (const place of new Set(group.items.map(({ whole }) => whole))) {
            const shape = await shapes.get(place)
            if (!shape) continue
            // A second group with the same shape finds its corners sent already.
            if (laid.has(shape) || shape.index.length <= place.count + place.spare!.room)
              found.set(place, shape)
          }
          if (found.size) exchange(group, found)
        }),
      )
      for (const { whole } of groups.flatMap(({ items }) => items)) whole.spare = undefined
      if (!more) joined.forget()
    },
    // Draw the scene with one finish for everything.
    override(camera: T.Camera, material: T.Material) {
      const { overrideMaterial } = scene
      const { autoClear } = renderer
      const others = scene.children
      try {
        for (const { mesh } of shown) mesh.visible = false
        scene.overrideMaterial = material
        renderer.render(scene, camera)
        renderer.autoClear = false
        for (const copied of [true, false]) {
          joined.prepare(camera, undefined, false)
          scene.children = [...shown].map(({ mesh }) => mesh).filter((mesh) => several(mesh) === copied)
          const key = material.uuid + copied
          scene.overrideMaterial = overrides.get(key) ?? finishFrom(material, table, copied)
          overrides.set(key, scene.overrideMaterial)
          renderer.render(scene, camera)
        }
      } finally {
        scene.children = others
        renderer.autoClear = autoClear
        scene.overrideMaterial = overrideMaterial
        joined.done()
      }
    },
    // Whether this mesh stands for many joined ones.
    draws: (mesh: T.Mesh) => joint.has(mesh),
    done() {
      chosen = undefined
      for (const { mesh } of groups) mesh.visible = true
    },
  }
  if (!fine && !more) joined.forget()
  joins.set(scene, joined)
  return joined
}

// Draw the whole scene with one finish.
export function renderWith(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
  material: T.Material,
) {
  const joined = joins.get(scene)
  if (joined) return joined.override(camera, material)
  const { overrideMaterial } = scene
  try {
    scene.overrideMaterial = material
    renderer.render(scene, camera)
  } finally {
    scene.overrideMaterial = overrideMaterial
  }
}
