import * as T from 'three'
import { roundTheEye } from './roundTheEye.ts'
import { allowanceOf } from './allowance.ts'
import { renewals } from './renewals.ts'
import { budgetOf } from './budget.ts'
import { gapsWait, offInShade, waiting, weightOf, yieldsInShade } from './ranks.ts'
import { atOnce as inOneGo, inTurns, resting, type Turns } from './turns.ts'
import { unlaced } from './unlaced.ts'
import { cornered, dull, probe } from './switches.ts'
import type { Repeats } from './again.ts'
import {
  aim,
  boxMoved,
  boxOfCopies,
  inView,
  placedAt,
  stretchOf,
  type Bends,
  type Placed,
  type Stood,
  type View,
} from './aim.ts'
import { chooserOf, type Chooser, type Learnt, type Still } from './chooser.ts'
import type { Balls, Card } from './gl.ts'
import { layerOf, packUp } from './packed.ts'
import { listsOf as piecesOf, own as cornerBits, slotTable, type Lists } from './lists.ts'
import { fitsOne, isEmptied } from './apart.ts'
import { readyIn, type Ready } from './ready.ts'
import { jobOf, layersOf, smallest, type Cutter, type Job, type Packed } from './shape.ts'
import { across, lookUp, nameOf, sheetOf, type Layout, type Sheet } from './sheet.ts'
import type { Known } from './first.ts'
import { everywhereOf, offWithout, storeOf, type Everywhere, type Shape } from './store.ts'
import { share, useShared, type Shared } from './blend.ts'
import { roster } from './roster.ts'
import { castsInto, sharpestTwo } from './shadeSides.ts'

// Every object that Three draws by itself costs a Mac 10 to 20 microseconds,
// however small it is. A piece of a joined object costs about one, and a million
// triangles about a thousand (tools/drawCost.mjs). So keep the parts as they were
// modelled, but draw all that share a finish at once: one set of
// vertices, one list of corners, and a table that says where each part stands.
// The frame then only chooses which pieces to draw. See ENGINE.md, "Joined
// drawing".

// What Three works out anew when a camera moves. Whatever else changes is found by itself.
const withCamera = [
  'viewMatrix',
  'projectionMatrix',
  'cameraPosition',
  'modelViewMatrix',
  'normalMatrix',
  'directionalLights[0].direction',
  'hemisphereLights[0].direction',
  // Where the picture lies in the window, and how large it is (dots.ts).
  'dotView',
]

/** Where the copies of a shape stand: its own middle and reach, each of them, and all in one box. */
type Spot = {
  middle: T.Vector3
  reach: number
  at?: number[]
  few: number[]
  round: T.Box3
  /** In which go it was asked last whether any is close, and the answer. */
  asked: number
  close: boolean
}

// A finish that draws copies reads instanceMatrix. Any other reads modelMatrix.
type Several = T.Mesh & Pick<T.InstancedMesh, 'instanceMatrix' | 'instanceColor' | 'count'>
// A part as modelled.
export type Part = {
  mesh: T.Mesh
  // Drawn with a finish that knows of copies.
  copied: boolean
  shape: T.BufferGeometry
  matrix: ArrayLike<number>
  colour?: ArrayLike<number>
  // Up to four numbers that each copy carries, by the name its finish knows.
  own?: { name: string; size: number; values: ArrayLike<number> }
  count: number
  // Whether its copies change as the visitor walks.
  refills?: boolean
}
type Item = {
  mesh: T.Mesh
  // The part and what it hangs from. Any of them may be put away.
  chain: T.Object3D[]
  box: T.Box3
  from: number
  to: number
  // Of a set that is filled again: where its rows are, and which filling they hold.
  refill?: { set: Several; row: number; held: number; count?: number; own?: T.BufferAttribute }
  // Of a mesh that moves with what it hangs from.
  carried?: { row: number; world: T.Matrix4; cuts: T.Box3[] }
  tell?: (camera: T.Camera) => void
  // Taken out again.
  gone?: boolean
  // What the store has of it.
  held?: Shape
  // The shape in the joined lists, and whether it may be cut in pieces.
  whole: Place
  fixed: boolean
  // Of a shape in pieces that each follow the distance.
  steps?: Placed[]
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
  // Where its pieces begin in the table.
  first: number
  // Its vertices, if the shader looks them up itself.
  sheet?: Sheet
  // Of a group in pieces: the lists of each camera, and those that were chosen last.
  views?: Map<T.Camera, { lists: Lists; used: number }>
  seen?: { colour?: Lists; shadow?: Lists }
  // Its number where the card chooses the pieces.
  number?: number
  // For timing: what it draws while nothing is drawn in pieces.
  all?: Item[]
  whole?: boolean
  // The shapes in its lists, which other groups may share.
  shapes: Map<T.BufferGeometry, Place>
  // Whether the backs of its faces are left out.
  culls: boolean
  // Whether nothing can be seen through it, and its shader moves no vertex.
  solid: boolean
  // Its finish leaves every vertex where the shape has it.
  still: boolean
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
}
export type Hidden = (box: T.Box3, mesh: T.Mesh) => boolean | undefined

// Told by the camera of a shadow map: what falls only where another map decides.
const elsewhere = new WeakMap<T.Camera, Hidden>()
export const leavesOut = (sun: T.Camera, test: Hidden) => void elsewhere.set(sun, test)

const several = (mesh: T.Mesh): mesh is Several => !!(mesh as T.InstancedMesh).isInstancedMesh
const plain = T.Object3D.prototype
const identity = new T.Matrix4()

// Sets that hand in their parts themselves.
export interface Versioned extends T.Object3D {
  takeParts(): Part[]
}
const versioned = (o: T.Object3D): o is Versioned => 'takeParts' in o
// Told which camera looks, whenever one does that could see a mesh, also if the mesh is
// not in the picture: whoever stands with their back to a door still wants it open.
const watching = new WeakMap<T.Object3D, (camera: T.Camera) => void>()
export const isWatched = (mesh: T.Object3D) => watching.has(mesh)
export function whenLooking(mesh: T.Object3D, tell: (camera: T.Camera) => void) {
  watching.set(mesh, tell)
  mesh.frustumCulled = false
  mesh.onBeforeRender = (_renderer, _scene, camera) => tell(camera)
}
// A mesh with copies that tells the ball each of them stays in, whatever its shader does to it.
// Copies hidden behind other things are then not drawn at all. Balls that are too small lose
// what is in plain sight, balls that are too large only cost time.
export function staysIn(mesh: T.InstancedMesh, balls: Balls) {
  mesh.onBeforeRender = (renderer) =>
    (renderer.getContext().getExtension('MARQUETRY_card') as Card | null)?.stays(balls)
}
// What moves by itself after the scene is built.
const moving = new WeakSet<T.Object3D>()
export const movesAlone = (object: T.Object3D) => void moving.add(object)
// Numbers of their own that change from frame to frame.
const moves = (o: T.Object3D | null): boolean => !!o && (moving.has(o) || moves(o.parent))

const width = 1024
// Stands for a draw of pieces that stay on the card.
const kept = -(1 << 30)
const lookup = `
  uniform highp sampler2D joinedTable;
  // The first drawn piece in the table. Below nought, the lists hold only what is
  // drawn, and joinedOrder tells where each piece has its places.
  uniform int joinedShift;
  uniform highp sampler2D joinedOrder;
  mat4 joinedMatrix;
  vec3 joinedColor;
  mat3 joinedNormal;
  vec4 joinedOwn;
  #ifdef USE_NORMALMAP_OBJECTSPACE
    varying mat3 joinedTurn;
  #endif
  vec4 joinedRow(int i){ return texelFetch(joinedTable,ivec2(i&${width - 1},i>>10),0); }
  void joinedPlace(){
    // Below nought, every copy has a fifth row for what it carries.
    float base;
    #ifdef JOINED_SHEET
      joinedVertex=gl_VertexID;
      joinedFirst=0;
      if(joinedShift==${kept}){
        // The corner names a slot, which has a piece and its place.
        int slot=gl_VertexID>>${cornerBits};
        vec4 held=texelFetch(joinedSlots,ivec2(slot&${width - 1},slot>>10),0);
        base=held.x;
        joinedFirst=4*int(held.y);
        joinedVertex=gl_VertexID&${(1 << cornerBits) - 1};
        #ifdef JOINED_SAMPLES
          joinedMixed=joinedFirst+int(held.z)+(int(held.w)+7)/8+joinedVertex;
        #endif
        // Nobody is in it any more.
        if(base==0.){
          joinedMatrix=mat4(0.);
          joinedColor=vec3(0.);
          joinedOwn=vec4(0.);
          return;
        }
      }else
    #endif
    if(joinedShift<0){
      int slot=gl_DrawID-1-joinedShift;
      int at=slot>>2;
      base=texelFetch(joinedOrder,ivec2(at&${width - 1},at>>10),0)[slot&3];
    }else{
      int piece=joinedShift+gl_DrawID;
      base=joinedRow(piece>>2)[piece&3];
    }
    int at=int(abs(base))+(base<0. ? 5 : 4)*gl_InstanceID;
    #ifdef JOINED_SAMPLES
      joinedCopy=at;
    #endif
    vec4 a=joinedRow(at),b=joinedRow(at+1),c=joinedRow(at+2);
    joinedMatrix=mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);
    vec4 last=joinedRow(at+3);
    joinedColor=last.rgb;
    joinedOwn=base<0. ? joinedRow(at+4) : last.aaaa;
  }
`
// For finishes that look their vertices up themselves.
const sheetLookup = `
  #define JOINED_SHEET
  uniform highp usampler2D joinedCorners;
  uniform highp sampler2D joinedSlots;
  // How many texels each vertex takes.
  uniform int joinedStride;
  int joinedVertex,joinedFirst;
  uvec4 joinedCorner(int vertex,int k){
    int i=joinedFirst+vertex*joinedStride+k;
    return texelFetch(joinedCorners,ivec2(i&${across - 1},i/${across}),0);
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
type Table = {
  value: T.Texture | null
  order: { value: T.DataTexture }
  slots: { value: T.DataTexture }
  // Any sheet. Each draw names its own.
  corners: { value: T.Texture }
}
// The name and size of what each copy carries.
type Own = Pick<NonNullable<Part['own']>, 'name' | 'size'>
const rowsFor = (own?: Own) => (own && own.size > 1 ? 5 : 4)
type Code = { vertexShader: string; fragmentShader: string; uniforms: object }
function placed(shader: Code, table: Table, copied: boolean, own?: Own, layout?: Layout) {
  Object.assign(shader.uniforms, { joinedTable: table, joinedOrder: table.order })
  if (layout) Object.assign(shader.uniforms, { joinedSlots: table.slots, joinedCorners: table.corners })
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
  const found = layout && lookUp(shader.vertexShader, layout)
  if (found) shader.vertexShader = found.text
  const start =
    '$&\n joinedPlace();' +
    (found ? 'joinedLoad();' : '') +
    (copied
      ? ''
      : `
      joinedNormal=transpose(inverse(mat3(viewMatrix*joinedMatrix)));
      #ifdef USE_NORMALMAP_OBJECTSPACE
        joinedTurn=joinedNormal;
      #endif`)
  shader.vertexShader =
    (found ? sheetLookup : '') +
    lookup +
    (found ? `${found.head}\nvoid joinedLoad(){\n${found.load}}\n` : '') +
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
function finishFrom(
  material: T.Material,
  table: Table,
  copied: boolean,
  own?: Own,
  shared?: Shared,
  layout?: Layout,
) {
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
  const more = '-joined' + (own ? own.name + own.size : '') + (layout ? nameOf(layout) : '')
  joined.customProgramCacheKey = () => key() + more
  joined.onBeforeCompile = (shader, renderer) => {
    material.onBeforeCompile(shader, renderer)
    blend?.(shader)
    // A shared shader has the tone from three, so a finish in it must not declare it as well.
    // With a sheet nobody declares it.
    if (blend && !layout)
      shader.vertexShader = shader.vertexShader.replace(/\battribute vec[34] color;/, '')
    placed(shader, table, copied, own, layout)
  }
  return joined
}

// Whether a finish places a copy only as part of the whole move to the world, so
// that a set which has been moved can be taken as copies placed there directly.
const uses = new Map<T.Material, { movable: boolean; counts: boolean; still: boolean; solid: boolean }>()
function useOf(m: T.Material) {
  let use = uses.get(m)
  if (!use) {
    const { vertexShader, fragmentShader } =
      m instanceof T.MeshBasicMaterial ? T.ShaderLib.basic : T.ShaderLib.standard
    const shader = { vertexShader, fragmentShader, uniforms: {}, defines: {} }
    m.onBeforeCompile(shader as never, undefined as never)
    // Sizes stay as they are, and a pattern may start from another place.
    const fine =
      /modelMatrix\s*\*\s*instanceMatrix|length\(instanceMatrix\[\d\]\.xyz\)|instanceMatrix\[3\]/g
    // Every vertex stands where the shape has it.
    const still = !/\b(transformed|mvPosition|gl_Position)\b[\w.[\]]*\s*[-+*/]?=[^=]/.test(
      shader.vertexShader,
    )
    use = {
      still,
      movable: !shader.vertexShader.replace(fine, '').includes('instanceMatrix'),
      // Copies are counted from the start of a piece here.
      counts: shader.vertexShader
        .replace(/#ifdef (\w+)\n([^#]*)#(else|endif)/g, (all, name) =>
          name in { ...m.defines, ...shader.defines } ? all : '',
        )
        .includes('gl_InstanceID'),
      // Without holes too.
      solid: still && !m.transparent && !m.alphaToCoverage && !/\bdiscard\b/.test(shader.fragmentShader),
    }
    uses.set(m, use)
  }
  return use
}

const refilled = (mesh: T.Mesh) => several(mesh) && mesh.instanceMatrix.usage !== T.StaticDrawUsage

/** Why a mesh can't be drawn in pieces and has to be drawn by itself, or nothing if it can. */
export function whyApart(mesh: T.Mesh): string | undefined {
  const { material: m, geometry: g } = mesh
  if (Array.isArray(m)) return 'several finishes'
  if (!(m instanceof T.MeshStandardMaterial || m instanceof T.MeshBasicMaterial))
    return 'a finish of its own kind'
  // What lies flat on something looks the same in any order.
  if (m.transparent && !mesh.userData.anyOrder) return 'see-through'
  if (m.alphaTest > 0 || m.alphaHash) return 'cut out by a picture'
  if (!m.visible || !m.colorWrite) return 'without colour'
  // Such a finish covers part of a dot. Its shadow has holes, which pieces do not know.
  if (m.alphaToCoverage && mesh.castShadow) return 'soft edges that cast a shadow'
  if (!(mesh.frustumCulled || refilled(mesh) || watching.has(mesh))) return 'never out of view'
  if (mesh.morphTargetInfluences || mesh instanceof T.SkinnedMesh) return 'bends'
  let moves = false
  mesh.traverseAncestors((o) => void (moves ||= moving.has(o)))
  if (moving.has(mesh) || (moves && several(mesh))) return 'moves'
  if (several(mesh)) {
    if (useOf(m).counts) return 'counts its copies'
    // A set that is filled again as the visitor walks says how far it reaches.
    if (refilled(mesh) ? !(mesh as T.InstancedMesh).boundingSphere : !mesh.count)
      return 'filled again without a reach'
    if (!mesh.matrixWorld.equals(identity) && (refilled(mesh) || !useOf(m).movable))
      return 'copies under a place of their own'
  }
  const hooks = [mesh.onBeforeRender, mesh.onAfterRender, mesh.onBeforeShadow, mesh.onAfterShadow]
  if (
    !hooks.every(
      (h) => (h === mesh.onBeforeRender && watching.has(mesh)) || Object.values(plainHooks).includes(h),
    )
  )
    return 'does something of its own when drawn'
  if (g instanceof T.InstancedBufferGeometry || !g.attributes.position) return 'a shape of its own kind'
  const numbers = Object.values(g.attributes)
  const owned = numbers.filter((a) => a instanceof T.InstancedBufferAttribute).length
  const plain = numbers.every(
    (a) =>
      a instanceof T.BufferAttribute &&
      (a instanceof T.InstancedBufferAttribute
        ? a.itemSize <= 4 && a.meshPerAttribute === 1
        : a.usage === T.StaticDrawUsage),
  )
  return owned > 1 || !plain ? 'numbers of its own kind' : undefined
}
const eligible = (mesh: T.Object3D): mesh is T.Mesh => mesh instanceof T.Mesh && !whyApart(mesh)
// What each copy of a mesh carries, as plain numbers.
// The numbers of an attribute as the card reads them. Three's own way, one call
// for each number, takes seconds for a large scene.
function numbers(a: T.BufferAttribute, count: number) {
  const { itemSize: n, array } = a
  if (!a.isBufferAttribute)
    return Float32Array.from({ length: count * n }, (_, i) => a.getComponent(Math.floor(i / n), i % n))
  // Nobody writes in what is read here.
  if (array instanceof Float32Array && !a.normalized && array.length === count * n) return array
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
      shape: geometry,
      matrix: matrixWorld.toArray(),
      count: 1,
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
    shape: geometry,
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

type Listed = T.BufferAttribute | T.InterleavedBufferAttribute
const oneOf = ({ array, normalized }: Listed) =>
  normalized ? 2 ** (8 * array.BYTES_PER_ELEMENT - +/^Int/.test(array.constructor.name)) - 1 : 1
// What a list means by a number, and what it writes for one.
const readerOf = (a: Listed) =>
  a instanceof T.Float16BufferAttribute ? T.DataUtils.fromHalfFloat : (v: number) => v / oneOf(a)
const writerOf = (a: Listed) =>
  a instanceof T.Float16BufferAttribute
    ? T.DataUtils.toHalfFloat
    : (v: number) => (a.normalized ? Math.round(v * oneOf(a)) : v)

const e = new T.Matrix4(),
  ball = new T.Sphere(),
  round = new T.Box3(),
  nowhere = new T.Box3(),
  both = new T.Box3(),
  middle = new T.Vector3()
function copyBox(shape: T.Box3, array: ArrayLike<number>, i: number) {
  return boxMoved(shape, e.fromArray(array, i * 16), new T.Box3())
}

// Divide the copies of a part into pieces that are chosen together. A larger part
// is a piece by itself. Small ones go in runs of neighbours.
function runs({ mesh, shape, matrix, count, refills }: Part, triangles: number) {
  if (refills) {
    const box = (mesh as T.InstancedMesh).boundingSphere!.getBoundingBox(new T.Box3())
    return [{ copies: Array.from({ length: count }, (_, i) => i), box }]
  }
  const own = boxOf(shape)
  // What comes in pieces is taken copy by copy later (`exchange`), so until then all of them are one.
  if (triangles === Infinity) {
    const copies: number[] = []
    for (let i = 0; i < count; i++) if (matrix[i * 16 + 15]) copies.push(i)
    return copies.length ? [{ copies, box: boxOfCopies(own, matrix, copies) }] : []
  }
  // Things in their thousands go in wider runs.
  const most = triangles >= 200 ? 1 : Math.min(64, Math.max(16, count >> 7))
  // There are hundreds of thousands of copies, so none gets an object of its own.
  const corners = new Float64Array(6 * count),
    squares = new Float64Array(count)
  const copies: number[] = []
  for (let i = 0; i < count; i++) {
    // A copy without a size is not there.
    if (!matrix[i * 16 + 15]) continue
    copies.push(i)
    const { min, max } = boxMoved(own, e.fromArray(matrix, i * 16), round)
    corners[6 * i] = min.x
    corners[6 * i + 1] = min.y
    corners[6 * i + 2] = min.z
    corners[6 * i + 3] = max.x
    corners[6 * i + 4] = max.y
    corners[6 * i + 5] = max.z
    squares[i] = Math.floor(min.x / 8) * 4096 + Math.floor(min.z / 8)
  }
  if (most > 1) copies.sort((a, b) => squares[a] - squares[b] || a - b)
  const list: { copies: number[]; box: T.Box3 }[] = []
  const size = new T.Vector3()
  let last: (typeof list)[0] | undefined
  for (const i of copies) {
    round.min.fromArray(corners, 6 * i)
    round.max.fromArray(corners, 6 * i + 3)
    if (last && last.copies.length < most) {
      both.copy(last.box).union(round)
      if (both.getSize(size).length() < most) {
        last.box.copy(both)
        last.copies.push(i)
        continue
      }
    }
    list.push((last = { copies: [i], box: round.clone() }))
  }
  return list
}

const inCuts = ({ refills }: Part, copies: number[], cuts: Cut[]) =>
  copies.length === 1 && cuts.length > 1 && !refills

// The rows of one copy: its place, its colour and what it carries.
function writeCopy(
  to: Float32Array,
  at: number,
  i: number,
  m: ArrayLike<number>,
  colour?: ArrayLike<number>,
  own?: Part['own'],
) {
  for (let k = 0; k < 12; k++) to[at + k] = m[i * 16 + (k & 3) * 4 + (k >> 2)]
  for (let k = 0; k < 3; k++) to[at + 12 + k] = colour ? colour[i * 3 + k] : 1
  if (!own) return
  if (own.size === 1) to[at + 15] = own.values[i]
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
  // What it was made from, if it can be cut in pieces.
  source?: { g: T.BufferGeometry; from: number; scale: number }
  // Or the pieces, if it was cut before the page opened.
  ready?: Ready
  // How far the shader carries a vertex at most, if every shape that shares this place says so.
  moves?: number
  // How far it bends each part of the shape.
  bends?: Bends
  // Whether it is made of many small loose parts, as leaves are.
  massed?: boolean
  /** Whether its lists are of loose triangles (pairs.ts). Such shapes have groups of their own. */
  loose?: boolean
  // Copies of it stand everywhere, so it is there and stays wherever one goes.
  everywhere?: Everywhere
  // How many times as far off as others it may be, if all that share this place say so.
  rough?: number
}
// How wide a mass of leaves is, for the store.
const massOf = ({ massed, cuts }: Place) => {
  if (!massed) return
  const { x, y, z } = cuts
    .reduce((all, { box }) => all.union(box), new T.Box3())
    .getSize(new T.Vector3())
  return Math.max(x, y, z)
}
const longest = 3 * 2048
// A shorter stretch of pieces left out costs less than another call.
const gap = 512
// How far off a piece may be drawn, in pixels of a window of the height that is asked for. It is the same
// at rest and in motion, so nothing changes its shape as one stops or sets off.
const usual = 0.75
// Of a shape with no more copies than this every step is looked at where it stands (`stays`).
const fewCopies = 4
// So many milliseconds at most for what every picture takes in alike (`each`).
const eachLong = 2
// Cameras whose picture is not looked at as closely as the view itself, and how many times
// larger an error may be there.
export const softer = new WeakMap<T.Camera, number>()
/** How many times as wide as for others a thing may be that is left out in a camera's picture, if it isn't 1. */
export const sparser = new WeakMap<T.Camera, number>()
/**
 * Cameras that will draw again, though they may pause for long. What they draw with stays ready, or it would all
 * be set up again in the one picture in which they come back.
 */
export const lasting = new WeakSet<T.Camera>()
/**
 * Two planes for a camera whose picture is only looked at through an opening, such as water between its banks:
 * what lies behind one of them can't show. They take the place of its near and far side.
 */
export const openings = new WeakMap<T.Camera, [T.Plane, T.Plane]>()
// Cameras of the sun whose map is drawn a part at a time. Each part is drawn until it has all
// that it lacks, and then lets go of its shapes. See `partOf`.
export const byParts = new WeakSet<T.Camera>()
// Three reads one number at a time, which takes seconds for a large scene.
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
// Directions in short numbers, unless they hold something else.
function shortNormals(shapes: [T.BufferGeometry, Place][], vertices: number) {
  const data = new Int16Array(Math.max(1, vertices) * 4)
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
const nameOfMesh = ({ name, parent, material }: T.Mesh) =>
  [name, parent?.name, (material as T.Material).name].filter(Boolean).join(', ')
const layoutOf = (g: T.BufferGeometry) =>
  vertexNames(g)
    .map((k) => k + kind(g.attributes[k]))
    .join()
const fitsShort = (shapes: T.BufferGeometry[]) =>
  shapes.every(({ attributes: { normal: a } }) => {
    if (!(a.array instanceof Float32Array) || a.itemSize !== 3) return false
    if (isEmptied(a as T.BufferAttribute)) return fitsOne(a as T.BufferAttribute)
    for (let i = 0; i < a.array.length; i++) if (!(Math.abs(a.array[i]) < 1.0001)) return false
    return true
  })
/**
 * The bytes that shapes may take on the card. What is near takes up to a gigabyte in the view alone,
 * and as much again behind one's back. A computer with 8 GB of memory or less, or one that doesn't
 * say, gets by with half, and sees some of it come when it turns.
 */
const roomFor = (chooses: boolean) => {
  const { deviceMemory = 8 } = navigator as { deviceMemory?: number }
  return (chooses ? (deviceMemory > 8 ? 2 : 1) : 0.5) * 2 ** 30
}
// The lists that a joined shape will have, without a number in them.
function formOf(first: T.BufferGeometry, names: string[], short: boolean) {
  const g = new T.BufferGeometry()
  for (const name of names) {
    const { array, itemSize, normalized } = first.attributes[name]
    const Kind = array.constructor as Float32ArrayConstructor
    const size = Kind.BYTES_PER_ELEMENT < 4 && itemSize === 3 ? 4 : itemSize
    const Of =
      first.attributes[name] instanceof T.Float16BufferAttribute
        ? T.Float16BufferAttribute
        : T.BufferAttribute
    g.setAttribute(
      name,
      name === 'normal' && short
        ? new T.BufferAttribute(new Int16Array(0), 4, true)
        : new Of(new Kind(0), size, normalized),
    )
  }
  return g
}
/** Finishes that have a program to themselves, for timing. */
const named = new WeakSet<T.Material>()
/** Finds the pieces of a shape that was cut before. `places` has every matrix it stands with. */
export type Find = (job: Job, places: () => number[]) => Ready | undefined
type Places = (g: T.BufferGeometry) => number[]
export type Options = {
  /** Ready for `refine`, which cuts shapes into pieces. */
  fine?: boolean
  /** Things will be added later, so shapes stay in memory. */
  more?: boolean
  find?: Find
  /** The height in dots that detail is chosen for, however large the window is. */
  height?: number
  /** How many of those dots a shape may be off (0.75). It never changes. */
  error?: number
  /**
   * How many dots of its map a shape may be off in a shadow, whatever is there. Then a shadow is the same
   * whoever came by before. Without it the finest is taken that is there, up to a fifth of a dot.
   */
  shade?: number
  /** The same for shapes that say how `rough` they may be, as views have them. */
  shadeRough?: number
  /** How many times as strict all views are with thin lines, such as strokes of letters, as with all else (1). */
  strict?: number
  /** What is less than so many of them wide is left out (0). */
  least?: number
  /** At most so many bytes on the card for shapes, where it would have room for more. */
  room?: number
  /**
   * What is needed from any place `within` (the least x, y, z and the largest) that is `from` metres or more away
   * comes by and by and stays. Then nobody who goes far or high has to wait, and only what is close still comes.
   */
  stays?: { from: number; within: number[] }
  /** Every picture takes in so many bytes of shapes, whatever the eye does. Without it that follows what is missed. */
  each?: number
  /** So many bytes of what went to the card are kept in memory as well. */
  recalls?: number
  /** Which camera is the visitor's own, not that of a mirror. The first one if not told. */
  isEye?: (camera: T.Camera) => boolean
  /**
   * How long a metre is in the scene, 1 if not told. Some things go by the size of whoever looks, such as what
   * is a step and what a leap. All else goes by what shows in the picture.
   */
  metre?: number
  /** A layer that joined things are not on, for a camera that only wants the shadows drawn. */
  sunLayer?: number
}
// What changes with what the finish hands it is drawn whole. So is what moves, unless the
// card chooses: it only has to hear where things stand now.
const stands = ({ mesh, refills }: Part, travels: boolean) => travels || !(refills || moves(mesh))
// With `least`, shapes of so many triangles or more may be cut in pieces. Those that
// `find` has in pieces already bring no vertices.
function* join(members: Part[], least?: number, find?: Find, standsAt?: Places, travels = false) {
  const fine = !!least
  const first = members[0].shape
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
  let vertices = 0,
    corners = 0
  const makers = new Map(members.map((m) => [m.shape, m] as const))
  // Those that will be cut in pieces come last, so that the room they take can go.
  const cuttable = (g: T.BufferGeometry) => {
    if (readyIn(g)) return true
    const { count } = g.index ?? g.attributes.position
    return Math.min(count, g.drawRange.count) >= 3 * least! && (travels || !makers.get(g)!.refills)
  }
  const scaleOf = (g: T.BufferGeometry) => e.fromArray(makers.get(g)!.matrix).getMaxScaleOnAxis() || 1
  const inPieces = (g: T.BufferGeometry, from: number, count: number) =>
    find && !restless.has(g)
      ? find(jobOf(g, from, count, scaleOf(g), form!), () => standsAt!(g))
      : undefined
  const restless = new Set(members.filter((m) => !stands(m, travels)).map((m) => m.shape))
  const short = !!find && names.includes('normal') && fitsShort([...makers.keys()])
  const form = find && sheetOf(formOf(first, names, short)).layout
  const order = [...makers.keys()]
  if (fine) order.sort((a, b) => +cuttable(a) - +cuttable(b))
  for (const g of order) {
    yield
    if (shapes.has(g)) continue
    const alike = byPosition.get(g.attributes.position) ?? []
    byPosition.set(g.attributes.position, alike)
    const twin = alike.find(([other, { ready }]) => same(g, other) && !(ready && restless.has(g)))
    if (twin) {
      shapes.set(g, twin[1])
      continue
    }
    const ready = readyIn(g)
    if (ready) {
      if (!fine) throw Error('A shape in pieces can only be drawn with ?core')
      const cuts = [{ start: 0, count: 0, box: g.boundingBox! }]
      shapes.set(g, { start: corners, count: 0, vertices: 0, base: vertices, cuts, ready })
      continue
    }
    const size = g.attributes.position.count
    const whole = (g.index ?? g.attributes.position).count
    const from = Math.max(0, g.drawRange.start),
      count = Math.min(whole, g.drawRange.start + g.drawRange.count) - from
    const mayCut = !!least && count >= 3 * least && !(count % 3) && g.attributes.position.itemSize >= 3
    const found = mayCut ? inPieces(g, from, count) : undefined
    if (found) {
      const cuts = [{ start: 0, count: 0, box: boxOf(g) }]
      const place = { start: corners, count: 0, vertices: 0, base: vertices, cuts, ready: found }
      shapes.set(g, place)
      alike.push([g, place])
      continue
    }
    probe?.whole?.(g)
    if (isEmptied(g.attributes.position as T.BufferAttribute))
      throw Error(
        `The numbers of a shape are needed that stayed behind: ${g.name || nameOfMesh(makers.get(g)!.mesh)}`,
      )
    const place: Place = {
      start: corners,
      count,
      vertices: size,
      base: vertices,
      cuts: cut(g, from, count),
    }
    corners += count
    if (mayCut) place.source = { g, from, scale: scaleOf(g) }
    shapes.set(g, place)
    alike.push([g, place])
    known.push([g, place])
    vertices += size
  }
  const told = new Set<Place>()
  for (const [g, place] of shapes) {
    const { userData } = g
    const moves: number | undefined = userData.moves
    place.moves = told.has(place) ? moves && place.moves && Math.max(moves, place.moves) : moves
    const rough: number = userData.rough ?? 1
    place.rough = told.has(place) ? Math.min(rough, place.rough!) : rough
    told.add(place)
    place.bends ??= userData.bends
    place.loose = !!userData.loose
    place.massed ||= !!userData.massed && !layersOf(userData.massed)
    place.everywhere = everywhereOf(place.everywhere, userData.everywhere)
  }
  const geometry = new T.BufferGeometry()
  for (const name of names) {
    const a = first.attributes[name]
    // One format for as many shapes as can be, so that they share pipelines.
    if (name === 'normal' && a.array instanceof Float32Array && a.itemSize === 3) {
      const data = find && !short ? undefined : shortNormals(known, vertices)
      if (data) {
        geometry.setAttribute(name, new T.BufferAttribute(data, 4, true))
        continue
      }
    }
    const type = a.array.constructor as Float32ArrayConstructor
    // Three short numbers take the room of four. Cards read them faster so.
    const size = type.BYTES_PER_ELEMENT < 4 && a.itemSize === 3 ? 4 : a.itemSize
    const data = new type(Math.max(1, vertices) * size)
    for (const [g, { base, vertices: n }] of known) {
      const own = g.attributes[name] as T.BufferAttribute
      const { array } = own
      // A coarser version can hold its paint in bytes where the full one has fractions.
      if (kind(own) !== kind(a)) {
        const read = readerOf(own),
          write = writerOf(a)
        for (let i = 0; i < n * own.itemSize; i++)
          data[(base + Math.floor(i / own.itemSize)) * size + (i % own.itemSize)] = write(read(array[i]))
      } else if (size === a.itemSize) data.set(array.subarray(0, n * size), base * size)
      else
        for (let i = 0; i < n; i++)
          for (let k = 0; k < 3; k++) data[(base + i) * 4 + k] = array[i * 3 + k]
      // With a fourth number three.js reads a tone's opacity, and there it is full.
      if (name === 'color' && size !== own.itemSize) {
        const signed = new type([-1])[0] < 0
        const full = a.normalized ? 2 ** (8 * type.BYTES_PER_ELEMENT - +signed) - 1 : 1
        for (let i = 0; i < n; i++) data[(base + i) * 4 + 3] = full
      }
    }
    const Kind = a instanceof T.Float16BufferAttribute ? T.Float16BufferAttribute : T.BufferAttribute
    geometry.setAttribute(name, new Kind(data, size, a.normalized))
  }
  const index = new Uint32Array(Math.max(3, corners))
  for (const [g, { start, count, base }] of known) {
    const from = Math.max(0, g.drawRange.start)
    const own = g.index?.array
    if (own) for (let i = 0; i < count; i++) index[start + i] = base + own[from + i]
    else for (let i = 0; i < count; i++) index[start + i] = base + from + i
  }
  geometry.setIndex(new T.BufferAttribute(index, 1))
  const layout = layoutOf(geometry)
  const sheet = fine ? sheetOf(geometry) : undefined
  // Three.js reads from the lists what a finish needs, so a short one stays.
  if (sheet)
    for (const name of names) {
      const { array, normalized } = geometry.attributes[name] as T.BufferAttribute
      // A tone that was given room for a fourth number has no opacity all the same.
      const { itemSize } = (name === 'color' ? first : geometry).attributes[name]
      geometry.setAttribute(name, new T.BufferAttribute(array.slice(0, itemSize), itemSize, normalized))
    }
  // The card keeps the only copy.
  for (const a of [geometry.index!, ...Object.values(geometry.attributes)])
    (a as T.BufferAttribute).onUpload(function (this: T.BufferAttribute) {
      this.array = new (this.array.constructor as Uint8ArrayConstructor)(0)
    })
  // Three binds everything for a draw of nothing. The pieces follow.
  geometry.setDrawRange(0, 0)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1e5)
  return { geometry, shapes, layout, sheet }
}

// Houses and their shade differ in how they are drawn, not in shape. A set whose
// shapes are all in another uses the lists of that one.
function* joinAll(sets: Part[][], least?: number, find?: Find, travels = false) {
  type One = ReturnType<typeof join> extends Turns<infer R> ? R : never
  const made = new Map<Part[], One>()
  const like = new Map<string, One[]>()
  const all = sets.map((members) => {
    const shapes = [...new Set(members.map((m) => m.shape))]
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
  // Every place where a shape stands, whichever set it is in.
  let stood: Map<unknown, number[]> | undefined
  const standsAt = ({ attributes: { position } }: T.BufferGeometry) => {
    if (!stood) {
      stood = new Map()
      for (const m of sets.flat()) {
        const { attributes } = m.shape
        const list = stood.get(attributes.position) ?? []
        stood.set(attributes.position, list)
        for (let i = 0; i < 16 * m.count; i++) list.push(m.matrix[i])
      }
    }
    return stood.get(position)!
  }
  for (const { members, shapes, key } of all.sort((a, b) => b.size - a.size)) {
    const others = like.get(key) ?? []
    like.set(key, others)
    const found = others.find((other) => shapes.every((g) => other.shapes.has(g)))
    if (!found) {
      const own = yield* join(members, least, find, standsAt, travels)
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
    made.set(members, { ...found, geometry })
  }
  return made
}

// Sends the shapes of some groups to the card a part at a time. Three would send
// each list whole when it is first drawn, all in one frame.
function parcelOf(
  gl: WebGL2RenderingContext,
  { state }: T.WebGLRenderer,
  shapes: { geometry: T.BufferGeometry; sheet?: Sheet }[],
) {
  // What is sent, how many of its numbers go together, and how many are left.
  type List = {
    from: Uint8Array
    step: number
    left: number
    send: (at: number, count: number) => void
    done: () => void
  }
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
    const known = new Map<unknown, List>()
    const made = new Map<T.BufferAttribute, T.GLBufferAttribute>()
    const listOf = (from: T.BufferAttribute, target: number) => {
      let to = made.get(from)
      if (!to) {
        const { array, itemSize, count, normalized } = from
        const buffer = gl.createBuffer()!
        gl.bindBuffer(target, buffer)
        gl.bufferData(target, array.byteLength, gl.STATIC_DRAW)
        const type =
          from instanceof T.Float16BufferAttribute ? gl.HALF_FLOAT : types.get(array.constructor)!
        const size = array.BYTES_PER_ELEMENT as 1 | 2 | 4
        to = new T.GLBufferAttribute(buffer, type, itemSize, size, count, normalized)
        made.set(from, to)
        known.set(from, {
          from: array as Uint8Array,
          step: 1,
          left: array.length,
          send(at, count) {
            gl.bindBuffer(target, buffer)
            gl.bufferSubData(target, at * size, array as Uint8Array, at, count)
          },
          done: () => from.onUploadCallback(),
        })
      }
      return to
    }
    for (const { sheet } of shapes) {
      if (!sheet || sheet.texture) continue
      const { data } = sheet
      const texture = gl.createTexture()!
      // One row need not be a whole one, and most hold nothing once their shapes are in pieces.
      const wide = Math.max(1, Math.min(across, data.length / 4))
      const step = 4 * wide
      state.bindTexture(gl.TEXTURE_2D, texture)
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, wide, Math.max(1, data.length / step))
      for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
        gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST)
      sheet.texture = new T.ExternalTexture(texture)
      known.set(sheet, {
        from: data as unknown as Uint8Array,
        step,
        left: data.length,
        send(at, count) {
          state.bindTexture(gl.TEXTURE_2D, texture)
          state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
          state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
          state.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
          const { RGBA_INTEGER, UNSIGNED_INT } = gl
          gl.texSubImage2D(
            gl.TEXTURE_2D,
            0,
            0,
            at / step,
            wide,
            count / step,
            RGBA_INTEGER,
            UNSIGNED_INT,
            data,
            at,
          )
        },
        done() {},
      })
    }
    for (const { geometry, sheet } of shapes) {
      for (const [name, a] of Object.entries(geometry.attributes))
        if (!sheet && !(a instanceof T.InstancedBufferAttribute))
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
      const { from, step, left } = list
      const each = from.BYTES_PER_ELEMENT
      const n = Math.min(left, step * Math.ceil(bytes / each / step))
      list.send(from.length - left, n)
      list.left -= n
      bytes -= n * each
      if (!list.left) list.done()
    }
    gl.bindVertexArray(last)
    lists = lists.filter(({ left }) => left)
    return lists.reduce((sum, { left, from }) => sum + left * from.BYTES_PER_ELEMENT, 0)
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

// Take a mesh out of the scene. What hangs from it stays, on a stand of its own. Looking up
// one of thousands of children takes long, so whoever calls strikes those without a parent
// from the lists of `leaving` when all are out.
let turns = 0
const retired = new WeakMap<T.Mesh, { turn: number; parent: T.Object3D; stand?: T.Object3D }>()
function retire(mesh: T.Mesh, leaving: Set<T.Object3D>) {
  const { parent } = mesh
  if (!parent) return
  let stand: T.Object3D | undefined
  if (mesh.children.length) {
    stand = new T.Object3D()
    stand.matrixAutoUpdate = false
    stand.matrix.copy(mesh.matrix)
    parent.add(stand)
    stand.add(...mesh.children)
    stand.updateMatrixWorld(true)
  }
  mesh.parent = null
  leaving.add(parent)
  retired.set(mesh, { turn: turns++, parent, stand })
}
function restore(mesh: T.Mesh) {
  const was = retired.get(mesh)
  if (!was) return
  retired.delete(mesh)
  was.parent.add(mesh)
  if (!was.stand) return
  if (was.stand.children.length) mesh.add(...was.stand.children)
  was.stand.removeFromParent()
}

function allIn(root: T.Object3D) {
  const all: T.Object3D[] = []
  root.traverse((o) => void all.push(o))
  return all
}

type Joined = ReturnType<typeof joining> extends Turns<infer R> ? R : never
const joins = new WeakMap<T.Scene, Joined>()
export const joinedIn = (scene: T.Scene) => joins.get(scene)

// Join everything in the scene. With `more`, places are added later, so the shapes
// as they were built stay until `forget`. Shapes that `find` has in pieces come as they
// are, and show from `refine` on.
/** Joins everything in the scene at once. */
export const joinParts = (renderer: T.WebGLRenderer, scene: T.Scene, options?: Options) =>
  inOneGo(joining(renderer, scene, options))
/** The same as work that can be left off (turns.ts). Nobody may change the scene meanwhile. */
export function* joining(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  {
    fine = false,
    more = false,
    find,
    height: viewHeight = 1300,
    error = usual,
    shade,
    shadeRough = shade,
    strict,
    least: thinnest = 0,
    room = Infinity,
    stays,
    each,
    recalls,
    isEye: eyes,
    metre = 1,
    sunLayer,
  }: Options = {},
) {
  // The camera of the first picture.
  let visitor: T.Camera | undefined
  const isEye = eyes ?? ((camera: T.Camera) => camera === visitor)
  const gl = renderer.getContext() as WebGL2RenderingContext
  const multi = gl.getExtension('WEBGL_multi_draw')
  const groups: Group[] = []
  // Three knows nothing of the sheets and of what stays on the card, so they have
  // places that it does not use.
  const unit = fine ? Math.min(32, gl.getParameter(gl.MAX_COMBINED_TEXTURE_IMAGE_UNITS)) - 1 : 0
  const held = slotTable(renderer, unit - 1)
  let store: ReturnType<typeof storeOf> | undefined
  // With WebGPU the card itself chooses what the eye sees of the shapes in pieces.
  const card = gl.getExtension('MARQUETRY_card') as Card | null
  // It looks at a wall of two triangles as quickly as at a piece of a statue, so all
  // that stands still can go to it. On the processor each small shape costs too much.
  const travels = !!card && !probe?.lists
  const least = !fine ? undefined : travels ? 1 : smallest
  let chooser: Chooser | undefined
  // For the eye and what renderStatic draws, for the sun, and for any other camera.
  type Seen = ReturnType<Chooser['view']>
  let views:
    | {
        eye: Seen
        sun: Seen
        /** What stands close around, until the scene is first shown. */
        close?: Seen
        /** What throws a shadow into the picture, for a while after a leap. It draws nothing. */
        cast?: Seen
        /** What somebody who goes on like this sees in a second. */
        course?: Seen
        /** What somebody sees who is on the way to a place, once there. */
        goal?: Seen
        parts: Map<T.Camera, Seen>
        others: Map<T.Camera, { seen: Seen; used: number }>
        /** What those knew whose camera draws nothing any more, one list for each kind of picture. */
        known: Learnt[]
      }
    | undefined
  // Which of them a camera has. What a mirror shows is kept while it stands still.
  function seenBy(camera: T.Camera, eye = camera, pass = 'colour') {
    if (pass === 'shadow') {
      if (!byParts.has(camera)) return views!.sun
      const { parts } = views!
      if (!parts.has(camera)) parts.set(camera, chooser!.view(0.25, true, false, 'map in parts'))
      return parts.get(camera)!
    }
    if (isEye(eye)) return views!.eye
    const { others, known } = views!
    let one = others.get(camera)
    if (!one) {
      if (others.size >= 12) {
        const [[oldest]] = [...others].sort(([, a], [, b]) => a.used - b.used)
        letGo(oldest)
      }
      // A mirror finds out what shows in it before it lays any finish on, as the eye does. Without that it coloured
      // each of its dots 2 to 13 times. A small map has one finish for all, and nothing to find out.
      const bare = !isMap(camera)
      const seen = chooser!.view(0.1, true, bare, 'mirror')
      // The one drawn last most likely stands close by, and needs about as much.
      const from = [...others.values()]
        .sort((a, b) => b.used - a.used)
        .map(({ seen }) => seen.knows(withCamera))
        .concat(known)
        .find((one) => !!one.written === bare && card!.fits(one.again))
      // With one finish for all nothing is written down.
      if (from && !scene.overrideMaterial) seen.learn(from)
      if (lasting.has(camera)) seen.lasts()
      others.set(camera, (one = { seen, used: 0 }))
    }
    one.used = frames
    return one.seen
  }
  // The small maps that `override` draws: when `mapLate` last had each drawn, how often since anything
  // came for it, and whether it was rough when its view was let go.
  const maps = new WeakMap<T.Camera, { at: number; tries: number; rough: boolean }>()
  const isMap = (camera: T.Camera) => !(camera instanceof T.PerspectiveCamera)
  function letGo(camera: T.Camera) {
    const { seen } = views!.others.get(camera)!
    if (isMap(camera)) {
      const { at, tries } = maps.get(camera) ?? { at: -Infinity, tries: 0 }
      maps.set(camera, { at, tries, rough: behindOf(seen.told) || seen.told.rough > 0 })
    }
    const one = seen.knows(withCamera)
    views!.known = [one, ...views!.known.filter(({ again }) => again.into !== one.again.into)]
    seen.end()
    views!.others.delete(camera)
  }
  /**
   * Let go of cameras that have long drawn nothing. As long as one is known, all that its last
   * picture was made of is kept for it, and it would crowd out what the eye needs.
   */
  function forgetOld() {
    for (const [camera, { used }] of [...(views?.others ?? [])])
      if (frames - used > 200 && !lasting.has(camera)) letGo(camera)
  }
  // The groups whose pieces the card chooses, in the order in which it knows them, and what
  // is in them.
  const cards: Group[] = []
  const all = roster()
  let bits = new Uint32Array(0)
  // The camera of the last choice for the sun or another camera, and what it has drawn.
  const passing = { camera: undefined as T.Camera | undefined, drawn: new Set<Group>() }
  const none = new T.DataTexture(new Uint32Array(4), 1, 1, T.RGBAIntegerFormat, T.UnsignedIntType)
  none.internalFormat = 'RGBA32UI'
  none.needsUpdate = true
  const table: Table = {
    value: null,
    order: { value: orderOf(1) },
    slots: { value: orderOf(1) },
    corners: { value: none },
  }
  // The card takes as long over a piece that is left out as over a small one that
  // is drawn, and most of a scene is out of view. So a view gets lists of its own
  // that hold only what is drawn, for all groups together. Their places go to the
  // card before the first draw, as a card stops and starts again when something is
  // sent in the middle. The sun and whatever else chooses while it draws take
  // stretches of the full lists instead.
  let lists = { counts: new Int32Array(0), starts: new Int32Array(0), copies: new Int32Array(0) }
  function pack() {
    let room = 0
    for (const { colour } of shown) room += colour.counts.length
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
      const { first } = group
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
  type Told = Record<'shift' | 'stride' | 'corners' | 'slots', WebGLUniformLocation | null>
  const told = new WeakMap<WebGLProgram, Told>()
  function tell(used: T.Material, sheet?: Sheet, slots?: WebGLTexture) {
    const { program } = (renderer.properties.get(used) as { currentProgram: { program: WebGLProgram } })
      .currentProgram
    let found = told.get(program)
    if (!found) {
      const at = (name: string) => gl.getUniformLocation(program, name)
      found = {
        shift: at('joinedShift'),
        stride: at('joinedStride'),
        corners: at('joinedCorners'),
        slots: at('joinedSlots'),
      }
      told.set(program, found)
    }
    if (sheet) {
      // Without a picture of its own, its vertices are in the store.
      if (sheet.texture)
        renderer.state.bindTexture(
          gl.TEXTURE_2D,
          sheet.texture.sourceTexture as WebGLTexture,
          gl.TEXTURE0 + unit,
        )
      else {
        store!.bind()
        if (slots) renderer.state.bindTexture(gl.TEXTURE_2D, slots, gl.TEXTURE0 + held.unit)
        else held.bind()
        gl.uniform1i(found.slots, held.unit)
      }
      gl.uniform1i(found.corners, unit)
      gl.uniform1i(found.stride, sheet.layout.texels)
    }
    return found
  }
  const depths = new Map<string, T.Material>()
  function depthFor(copied: boolean, layout?: Layout) {
    // Depth only looks at the place of a vertex.
    const own = layout && { ...layout, fields: layout.fields.filter(({ name }) => name === 'position') }
    const key = 'joined' + copied + (own ? nameOf(own) : '')
    let material = depths.get(key)
    if (!material) {
      depths.set(key, (material = new T.MeshDepthMaterial()))
      Object.assign(material, { extensions: { multiDraw: true } })
      material.customProgramCacheKey = () => key
      material.onBeforeCompile = (shader) => placed(shader, table, copied, undefined, own)
    }
    return material
  }

  // Sets that choose between meshes with distance. Three asks them while it draws,
  // which is after the pieces are chosen.
  // The groups in the scene. Those of a place that is still on its way are not.
  const shown = new Set<Group>()
  const joint = new WeakSet<T.Object3D>()
  // Finishes by what they need to know, so that a later place has nothing to compile.
  const finishes = new Map<string, T.Material>()
  const finishOf = (key: string, make: () => T.Material) => {
    const finish = finishes.get(key) ?? make()
    finishes.set(key, finish)
    return finish
  }
  // The shapes as they were built.
  const built = new Set<T.BufferGeometry>()
  // How much of the table is taken.
  let slots = 0
  // What was given back of it.
  const gaps: { at: number; count: number }[] = []
  function giveBack(at: number, count: number) {
    const before = gaps.find((g) => g.at + g.count === at),
      after = gaps.find((g) => g.at === at + count)
    if (before) before.count += count
    if (before && after) before.count += after.count
    else if (after) Object.assign(after, { at, count: after.count + count })
    else if (!before) gaps.push({ at, count })
    if (before && after) gaps.splice(gaps.indexOf(after), 1)
  }
  // The groups that came together, and their part of the table.
  const parts: { at: number; count: number; left: Set<Group> }[] = []
  // Whether the card has the table. Parts of it can only follow the whole.
  let sent = false
  // Take room in the table, in a larger one if this is full.
  function reserve(size: number) {
    const count = Math.ceil(size / 4) * 4
    const gap = gaps.find((g) => g.count >= count)
    if (gap) {
      gap.at += count
      gap.count -= count
      if (!gap.count) gaps.splice(gaps.indexOf(gap), 1)
      return gap.at - count
    }
    const at = slots
    slots += count
    const old = table.value as T.DataTexture | null
    const line = width * 4
    if (old && slots <= old.image.data!.length) return at
    const spare = old || more ? slots : 0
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

  const listsOf = (counts: number[], starts: number[], copies: number[]) => {
    const choice = (): Choice => ({
      counts: new Int32Array(counts.length),
      starts: Int32Array.from(starts),
      copies: Int32Array.from(copies),
      used: [],
      many: 0,
      triangles: 0,
    })
    return {
      counts: Int32Array.from(counts),
      starts: Int32Array.from(starts),
      copies: Int32Array.from(copies),
      colour: choice(),
      shadow: choice(),
    }
  }
  // Cameras whose pass has begun, and the draws that repeat for them. A mirror may be drawn
  // in the middle of the pass of the eye.
  const ongoing = new Set<T.Camera>()
  const repeating = new Map<T.Camera, Repeats>()
  const repeats = ({ number, mesh }: Group) =>
    number !== undefined && !mesh.renderOrder && !(mesh.material as T.Material).transparent
  // Comes after all that is not seen through, and draws what was not drawn one by one.
  const player = new T.Mesh(
    new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3)),
    new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  )
  player.name = 'What repeats'
  player.frustumCulled = false
  player.renderOrder = 1e-6
  player.layers.enableAll()
  player.visible = false
  player.onAfterRender = (_renderer, _scene, camera) => {
    const list = repeating.get(camera)
    if (!list) return
    repeating.delete(camera)
    card!.repeat(list, seenBy(camera).shows)
    renderer.info.render.calls += list.told.repeated
  }
  // Comes before everything else. From there on draws of many triangles wait for the player.
  const opener = player.clone()
  opener.name = 'What waits'
  opener.renderOrder = -1e9
  opener.onAfterRender = (_renderer, _scene, camera) => {
    const { shows } = repeating.has(camera) ? seenBy(camera) : {}
    if (shows) card!.catches(shows)
  }
  // Have a group choose and draw its pieces whenever three.js comes to its mesh.
  function hook(group: Group) {
    groups.push(group)
    joint.add(group.mesh)
    const { mesh } = group
    const draw = (
      choice: Choice,
      used: T.Material,
      seen: Lists | undefined,
      from: Seen | undefined,
      camera?: T.Camera,
    ) => {
      const { counts, starts, copies, triangles, used: pieces, many } = choice
      if (group.number !== undefined) {
        const keep = !!repeating.get(camera!) && repeats(group) && used === group.mesh.material
        if (!from || (!triangles && !keep)) return
        gl.uniform1i(tell(used, group.sheet, from.slots()).shift, kept)
        from.draw(group.number, keep)
        renderer.info.render.calls++
        renderer.info.render.triangles += from.told.counts[group.number] / 3
        return
      }
      if (!triangles) return
      const { shift } = tell(used, group.sheet)
      if (group.views) {
        if (!seen) return
        gl.uniform1i(shift, kept)
        renderer.info.render.calls += seen.draw()
        renderer.info.render.triangles += triangles
        const { buffer } = group.mesh.geometry.index as unknown as T.GLBufferAttribute
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer)
        return
      }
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
        gl.uniform1i(shift, group.first + from)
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
      if (camera === chosen || (group.number !== undefined && ongoing.has(camera))) return
      group.packed = undefined
      regard(group, 'colour', camera)
    }
    mesh.onAfterRender = (_renderer, _scene, camera, _geometry, used) => {
      const culls = group.culls && used === mesh.material
      // Through three's own record, or it takes later backs for hidden.
      if (culls) renderer.state.enable(gl.CULL_FACE)
      draw(
        group.colour,
        used,
        group.seen?.colour,
        group.number === undefined ? undefined : seenBy(camera),
        camera,
      )
    }
    mesh.onBeforeShadow = (_renderer, _object, eye, sun, _geometry, material) => {
      ;(material as T.MeshDepthMaterial).map = null
      // Three reads the layers of the sun's own camera, if it has any.
      // The width of a dot of its map in the scene.
      const texel =
        2 / (sun.projectionMatrix.elements[5] * (gl.getParameter(gl.VIEWPORT) as Int32Array)[3])
      regard(group, 'shadow', sun, elsewhere.get(sun), texel, sun.layers.mask & ~1 ? sun : eye)
    }
    mesh.onAfterShadow = (_renderer, _object, _eye, sun, _geometry, used) => {
      draw(group.shadow, used, group.seen?.shadow, views && seenBy(sun, sun, 'shadow'))
    }
  }

  // Join what is under one object and not joined yet.
  function* take(root: T.Object3D) {
    const added: Group[] = []
    const sets = new Map<string, Part[]>()
    const add = (part: Part) => {
      const { mesh, shape } = part
      const { attributes } = shape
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
        !!shape.userData.loose,
        ...vertexNames(shape).map((k) => k + kind(attributes[k])),
      ].join()
      const set = sets.get(key)
      if (set) set.push(part)
      else sets.set(key, [part])
    }
    if (multi)
      for (const mesh of allIn(root)) {
        yield
        if (probe?.leaveOut?.(mesh)) mesh.layers.disableAll()
        else if (versioned(mesh)) mesh.takeParts().forEach(add)
        else if (mesh instanceof T.Mesh) {
          // Pieces are cut from lists that each lie by themselves.
          const { geometry } = mesh
          if (fine) mesh.geometry = unlaced(geometry)
          if (eligible(mesh)) add(carried(mesh))
          else mesh.geometry = geometry
        }
      }
    const pieces: { base: number; wide: boolean }[] = []
    const made = yield* joinAll([...sets.values()], least, find, travels)
    // Finishes that differ in a few lines share a shader.
    yield
    const shared = share(
      new Map(
        [...sets].map(([key, [{ mesh, copied, colour, own }]]) => [
          key,
          {
            material: mesh.material as T.MeshStandardMaterial,
            // As it is drawn: joining may have changed how many numbers a tone has.
            geometry: made.get(sets.get(key)!)!.geometry,
            layout: made.get(sets.get(key)!)!.layout,
            copied,
            colour: !!colour,
            apart: [own && own.name + own.size, mesh.receiveShadow].join(),
          },
        ]),
      ),
      renderer,
    )
    const leaving = new Set<T.Object3D>()
    // More than a million copies are written straight into the table. So it is found out first how
    // much room they and the pieces take.
    const divided = new Map<Part, ReturnType<typeof runs>>()
    let filled = 0,
      head = 0
    for (const members of sets.values()) {
      const { shapes } = made.get(members)!
      for (const part of members) {
        yield
        const { count, ready, cuts } = shapes.get(part.shape)!
        const all = runs(part, ready ? Infinity : count / 3)
        divided.set(part, all)
        for (const { copies } of all) {
          filled += 4 * rowsFor(part.own) * copies.length
          head += inCuts(part, copies, cuts) ? cuts.length : 1
        }
      }
    }
    // The pieces come first, then the copies.
    head = 4 * Math.ceil(head / 4)
    const used = !!table.value
    const origin = sets.size ? reserve(head + filled) : 0,
      first = origin + head
    const whole = table.value as T.DataTexture | null
    const rows = ((whole?.image.data as Float32Array) ?? new Float32Array(0)).subarray(
      first,
      first + filled,
    )
    // A copy doesn't write all of its room, and what stood there before may be left in it.
    if (used) rows.fill(0)
    filled = 0
    for (const [key, members] of sets) {
      const { geometry, shapes, sheet } = made.get(members)!
      const boxes: T.Box3[] = [],
        items: Item[] = []
      const counts: number[] = [],
        starts: number[] = [],
        copies: number[] = []
      const firstPiece = pieces.length
      for (const part of members) {
        yield
        const { mesh, matrix, colour, own } = part
        const whole = shapes.get(part.shape)!
        const { start, count } = whole
        const from = boxes.length
        const box = new T.Box3()
        const row = filled
        for (const run of divided.get(part)!) {
          pieces.push({ base: filled / 4, wide: rowsFor(own) > 4 })
          for (const i of run.copies) {
            const at = filled
            filled += 4 * rowsFor(own)
            writeCopy(rows, at, i, matrix, colour, own)
          }
          // The cuts of one shape stand in the same place. A set that is filled again
          // has no place yet, even with room for a single plant.
          const { cuts } = whole
          const single = inCuts(part, run.copies, cuts)
          for (const [k, piece] of (single ? cuts : [{ start: 0, count, box: run.box }]).entries()) {
            if (k) pieces.push(pieces[pieces.length - 1])
            const bounds = single ? copyBox(piece.box, matrix, run.copies[0]) : piece.box
            box.union(bounds.expandByScalar(0.005 * metre))
            boxes.push(bounds)
            counts.push(piece.count)
            starts.push((start + piece.start) * 4)
            copies.push(run.copies.length)
          }
        }
        const chain: T.Object3D[] = []
        for (let o: T.Object3D | null = mesh; o && o !== scene; o = o.parent) chain.push(o)
        items.push({
          mesh,
          chain,
          box,
          from,
          to: boxes.length,
          tell: watching.get(mesh),
          whole,
          fixed: stands(part, travels),
          carried: chain.some((o) => moving.has(o))
            ? { row, world: new T.Matrix4().fromArray(matrix), cuts: whole.cuts.map((c) => c.box) }
            : undefined,
          refill: part.refills
            ? {
                set: mesh as Several,
                row,
                held: -1,
                own: own && (mesh.geometry.attributes[own.name] as T.BufferAttribute),
              }
            : undefined,
        })
      }
      const [{ mesh: model }] = members
      const material = model.material as T.MeshStandardMaterial
      const { copied, colour, own } = members[0]
      const finish = finishOf(key, () =>
        finishFrom(material, table, copied, own, shared.get(key), sheet?.layout),
      )
      // Finishes with the same shader share a program, and one colour is for one of them only.
      if (dull.length + cornered.length && !named.has(finish)) {
        named.add(finish)
        const usual = finish.customProgramCacheKey.bind(finish)
        finish.customProgramCacheKey = () => usual() + material.name
      }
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
      if (sunLayer !== undefined) mesh.layers.disable(sunLayer)
      mesh.customDepthMaterial = model.customDepthMaterial
        ? finishOf(key + 'depth', () =>
            finishFrom(model.customDepthMaterial!, table, copied, own, undefined, sheet?.layout),
          )
        : depthFor(copied, sheet?.layout)
      const group: Group = {
        mesh,
        first: firstPiece,
        sheet,
        shapes,
        culls: material.side === T.FrontSide,
        solid: useOf(material).solid && !material.displacementMap,
        still: useOf(material).still && !material.displacementMap,
        items,
        boxes,
        ...listsOf(counts, starts, copies),
      }
      added.push(group)
      hook(group)
      for (const { mesh } of members) retire(mesh, leaving)
      mesh.updateMatrixWorld(true)
    }
    for (const parent of leaving) parent.children = parent.children.filter((o) => o.parent === parent)

    if (added.length) {
      const count = head + filled
      parts.push({ at: origin, count: Math.ceil(count / 4) * 4, left: new Set(added) })
      for (const group of added) group.first += origin
      const texture = table.value as T.DataTexture
      const data = texture.image.data as Float32Array
      pieces.forEach(({ base, wide }, i) => (data[origin + i] = (wide ? -1 : 1) * (first / 4 + base)))
      renew(texture, origin, count)
      for (const { items } of added)
        for (const { refill, carried } of items) {
          if (refill) refill.row += first
          if (carried) carried.row += first
        }
    }
    for (const set of sets.values()) for (const { shape } of set) built.add(shape)
    const parcel = parcelOf(
      gl,
      renderer,
      added.map(({ mesh: { geometry }, sheet }) => ({ geometry, sheet })),
    )
    const finish = () => void ((fine || parcel(0)) && parcel(Infinity))
    return {
      groups: added,
      finish,
      // Put up to so many bytes on the card. Tells how many are left. The table of all parts
      // goes when it is first drawn with, or earlier if whoever opens the scene sends it.
      send: (bytes: number) => parcel(bytes),
      // Draw it from the next frame on.
      show() {
        // Shapes that are cut before the first view may not be needed whole.
        if (!fine || root !== scene) finish()
        for (const group of added) {
          shown.add(group)
          scene.add(group.mesh)
        }
      },
    }
  }

  const frustum = new T.Frustum(),
    clip = new T.Matrix4()
  function look(camera: T.Camera) {
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(clip, camera.coordinateSystem, camera.reversedDepth)
    openings.get(camera)?.forEach((side, i) => frustum.planes[4 + i].copy(side))
    return frustum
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
      box.union(
        boxes[from + k]
          .copy(cut)
          .applyMatrix4(world)
          .expandByScalar(0.005 * metre),
      ),
    )
  }
  // The same for what is drawn in pieces, alone or in a set that is filled again. There the
  // card chooses.
  const travellers = new Map<Item, { group: number; copy: number; thing: number }>()
  /** Without `sets`, those that are filled again wait: what leaves one is in another then. */
  function travel(sets = true) {
    for (const [item, { group, copy, thing }] of travellers) {
      if (item.gone) {
        travellers.delete(item)
        continue
      }
      const { mesh, chain, box, carried, refill: set } = item
      if (set) {
        if (!sets) continue
        const { instanceMatrix, count } = set.set
        if (set.held === instanceMatrix.version && set.count === count) continue
        set.held = -1
        refill(set)
        set.held = instanceMatrix.version
        chooser!.move(
          group,
          copy,
          instanceMatrix.array,
          count,
          Math.max(count, set.count ?? instanceMatrix.count),
        )
        set.count = count
        continue
      }
      const { row, world, cuts } = carried!
      e.multiplyMatrices(chain[1].matrixWorld, mesh.matrix)
      if (e.equals(world)) continue
      world.copy(e)
      const texture = table.value as T.DataTexture
      writeCopy(texture.image.data as Float32Array, row, 0, world.elements)
      renew(texture, row, 16)
      box.makeEmpty()
      for (const cut of cuts) box.union(boxMoved(cut, world, round))
      box.expandByScalar(0.005 * metre)
      all.moved(thing)
      chooser!.move(group, copy, world.elements)
    }
  }
  /**
   * Whether sets that were filled again are taken over now. All of them change together, with a
   * choice for the eye. One that serves two pictures would draw what stood in their places before.
   * Mirrors and the sun are drawn before it and wait with it, or it would have to choose anew. They get
   * them as they are now where nobody walks.
   */
  function fills(camera: T.Camera) {
    const eye = isEye(camera) ? camera : others > 20 || probe?.mirrorsFill ? undefined : walker
    if (!eye) return true
    const { matrixWorldInverse: view, projectionMatrix: projection } = eye
    return !views?.eye.serves({ view: view.elements, projection: projection.elements })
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
  const place = new T.Vector3()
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
  // Choose what a group draws for a camera, and have what is new of it on the card.
  // `eye` is the camera whose layers count.
  function regard(
    group: Group,
    pass: 'colour' | 'shadow',
    camera: T.Camera,
    hidden?: Hidden,
    texel = 0,
    eye = camera,
  ) {
    const to = group[pass]
    if (group.views && probe?.plain) {
      to.triangles = 0
      return
    }
    if (group.all && !!probe?.plain !== !!group.whole) {
      ;[group.items, group.all] = [group.all, group.items]
      group.whole = !group.whole
      group.bounds = undefined
    }
    if (!group.views) return choose(group, to, eye, look(camera), hidden, texel)
    if (group.number !== undefined) {
      // Three comes to one group after the other. The card chooses for all at once.
      const { drawn } = passing
      if (passing.camera === camera && !drawn.has(group)) return void drawn.add(group)
      passing.camera = camera
      drawn.clear()
      drawn.add(group)
      mark(pass, eye, look(camera), hidden)
      ask(seenBy(camera, eye, pass), eye, texel, camera)
      return
    }
    const view = look(camera)
    let one = group.views.get(camera)
    if (!one) group.views.set(camera, (one = { lists: piecesOf(gl, held, store!), used: 0 }))
    const { lists } = one
    one.used = frames
    group.seen![pass] = lists
    // A shadow is drawn once and stays, so it waits for all that belongs in it.
    for (let more = 4; more--;) {
      lists.begin()
      choose(group, to, eye, view, hidden, texel, lists)
      if (!(atOnce || texel) || !store!.waits() || !store!.load(Infinity)) break
    }
    // Lists belong to whatever was drawn last. Leave that alone.
    const last = gl.getParameter(gl.VERTEX_ARRAY_BINDING)
    gl.bindVertexArray(null)
    lists.settle(inView(view))
    gl.bindVertexArray(last)
    if (camera !== chosen) held.send()
  }
  // Have the card choose, once the items to look at are marked.
  // The size of an error that can just be seen, as a share of its distance. A mirror has fewer
  // dots than the window.
  function slopeFor(eye: T.Camera, texel = 0) {
    // Of its target it may fill only a part.
    const high =
      texel || isEye(eye) ? viewHeight : (renderer.getRenderTarget()?.viewport.w ?? viewHeight)
    const focal = (eye.projectionMatrix.elements[5] * Math.min(viewHeight, high)) / 2
    return ((probe?.error ?? error) * (softer.get(eye) ?? 1)) / focal
  }
  // What the present picture is made of. Shadows are drawn from the backs of things.
  const toPicture = new T.Matrix4()
  const size = new T.Vector2()
  function pictureOf(eye: T.Camera, faces: boolean, shadow: boolean) {
    const target = renderer.getRenderTarget()
    if (shadow) {
      // A map of the sun may be drawn in parts, each through a window of its own.
      const [, , wide, high] = gl.getParameter(gl.VIEWPORT) as Int32Array
      size.set(wide, high)
    } else if (target) size.set(target.viewport.z, target.viewport.w)
    else renderer.getDrawingBufferSize(size)
    toPicture.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
    return {
      clip: toPicture.elements,
      size: size.toArray() as [number, number],
      samples: target?.samples ?? 1,
      faces,
    }
  }
  // A camera without perspective, such as that of a small map of the sun, sees all things
  // equally large: the width of a dot in the scene, whatever the distance.
  function dotOf(eye: T.Camera) {
    if (!(eye instanceof T.OrthographicCamera)) return 0
    return 2 / (eye.projectionMatrix.elements[5] * (renderer.getRenderTarget()?.height ?? viewHeight))
  }
  // Another number whenever a finish may be drawn in another way than before.
  function wayOf(number: number) {
    const m = cards[number]?.mesh.material as T.Material | undefined
    if (!m) return -1
    // Asked of every group in every picture, so nothing is made for it.
    let traits = m.transparent ? 1 : 0
    traits = 2 * traits + (m.depthWrite ? 1 : 0)
    traits = 2 * traits + (m.depthTest ? 1 : 0)
    traits = 2 * traits + (m.colorWrite ? 1 : 0)
    traits = 2 * traits + (m.alphaTest > 0 ? 1 : 0)
    traits = 2 * traits + (m.visible ? 1 : 0)
    return 64 * (m.id + m.version * 2 ** 32) + traits
  }
  function ask(by: ReturnType<Chooser['view']>, eye: T.Camera, texel = 0, camera = eye, faces = false) {
    const { elements: at } = eye.matrixWorld
    const projection = eye.projectionMatrix.elements
    const sun = by === views!.sun
    if (doorway && sun) onlyShadeOf(doorway, camera)
    const off = probe?.flat ?? offInShade(byParts.has(camera), shade, error / usual)
    const look: Parameters<typeof by.choose>[0] = {
      sides: planes,
      eye: [at[12], at[13], at[14]],
      slope: slopeFor(eye, texel),
      thinnest: (thinnest / error) * (sparser.get(camera) ?? 1),
      // Fine enough for the picture that is lit by it: what is drawn there is finer, and
      // must not stand in its own shade.
      flat: off * texel * (softer.get(camera) ?? 1),
      yields: yieldsInShade(off),
      lax: byParts.has(camera) ? undefined : shade && 1,
      rougher: shade && shadeRough && shadeRough / shade,
      passing: !!texel && byParts.has(camera),
      weight: weightOf(
        by === views!.eye ? 'eye' : texel ? 'sun' : 'mirror',
        !probe?.sameRank && (unseen || unfinished() || (sun && leaps())),
        waits(),
      ),
      picture: probe?.uncut ? undefined : pictureOf(camera, faces, !!texel),
      // Mirrors are small, and the sun sees nearly everything.
      hide:
        by === views!.eye &&
        projection[11] === -1 &&
        !projection[2] &&
        !projection[6] &&
        !eye.reversedDepth &&
        !probe?.unhidden
          ? { view: eye.matrixWorldInverse.elements, projection }
          : undefined,
      shown: bits,
      // Only a frame that repeats its draws finds out what shows of them.
      way: repeating.has(camera) ? wayOf : undefined,
    }
    // Most of the map throws its shadows where the picture doesn't show them. After a leap what does show comes
    // right behind the picture itself, and all else only then, also for whoever turns round meanwhile. It is chosen
    // before the map, as in one picture each step is asked for once, by whoever misses it first.
    // It stays for as long as the place counts as new, or what all of the map waits for would stand in for it.
    const shows = leaps() || justLanded()
    // What the last place lacked is nothing to this one.
    if (sun && views!.cast && leaps()) {
      views!.cast.end()
      views!.cast = undefined
    }
    if (sun && walker && !unseen && !probe?.sameRank && shows) {
      const all = planes.slice()
      onlyShadeOf(walker, camera)
      views!.cast ??= chooser!.view(0.1, true, false, 'cast')
      views!.cast.choose({ ...look, weight: 1, asks: true })
      planes.set(all)
    } else if (sun && views!.cast) {
      views!.cast.end()
      views!.cast = undefined
    }
    by.choose(look)
  }
  // Whether a picture that is kept lacks what is there by now, or was made with less room.
  // How many pictures a shadow that could be finer waits at least. Whoever has just leapt, or waits for
  // the door, sees the first shadows from what little was there: a tree throws that of a block. So there
  // they are drawn again as soon as the last ones are through.
  const soonest = () => (unseen || (justLanded() && !probe?.sameRank) ? 8 : store!.waits() ? 120 : 30)
  const behindOf = ({ came, short, strain }: Seen['told']) => came > 0 || short || strain > store!.strain
  // Where the eye will be in a moment, if it goes on like this, or where it is known to go.
  const soon = { at: new T.Vector3(), last: new T.Vector3(NaN), step: new T.Vector3(), moves: false }
  let going: { to: T.Vector3; until: number; look?: T.Quaternion } | undefined
  // What is a leap and no movement from one picture to the next, and whose outlines come first when
  // somebody goes to a place.
  const leap = 20 * metre,
    near = 150 * metre
  // After a leap nobody has seen anything there yet, neither before the eye nor behind it. So the
  // picture is finished first, and what stands around it comes then.
  let landed = -Infinity
  // The leap after which the crisp shade has come.
  let shadeFor: number | undefined
  function unfinished() {
    const { rough, seen } = views!.eye.told
    const since = frames - landed
    return since < 20 || (since < 600 && rough > 0.01 * seen)
  }
  // For so many pictures after a leap what stands elsewhere waits, or a place that never gets whole would keep it
  // from coming.
  const justLanded = () => frames - landed < aloneAtMost
  /**
   * Whether a shadow in the picture is still rough after a leap and what it lacks is on its way, or the map is yet to
   * be drawn with it. Shapes that would only make it finer than anybody sees are not waited for (`unfinished`).
   */
  function castLacks() {
    const cast = views?.cast
    if (!cast || !justLanded()) return false
    const { frame, chosen, rough, seen, came } = cast.told
    return (
      frame !== chosen ||
      (rough > 0.01 * seen && (cast.lacks() > 0 || (came > 0 && shadows.soon(store!.crowded()))))
    )
  }
  // Since when much that is in view is too rough, also where nobody has leapt, and whether the eye has the
  // line for itself (`alone`).
  let roughSince: number | undefined,
    alone = false,
    turns = 0,
    sharedAt = -Infinity
  // For so many pictures at the most, or a place that never gets whole would keep all else from coming.
  const aloneAtMost = 600,
    // Each time others break off what they were at, so not again and again.
    notAgain = 30
  /**
   * Whether nothing but what the eye misses, and then the shade in its picture, may come: after a leap, behind
   * an open door, and where somebody turns or walks to what isn't there yet.
   */
  function onlyEye() {
    if (!views || unseen || probe?.sameRank) return 0
    const { rough, seen } = views.eye.told
    roughSince = rough > 0.01 * seen ? (roughSince ?? frames) : undefined
    const far = leaps()
    // It has the line alone only as long as something of it is on its way, but for the first pictures, which are yet
    // to ask. What it lacks may hang with all else, asked for by somebody before, and the line would stand idle.
    const comes = frames - landed < 20 || store!.firstComes()
    const again = alone || frames - sharedAt > notAgain
    const leapt = far || (comes && again && (unfinished() || castLacks()))
    // Who is on the way sees less of what they pass than of where they come to.
    const onTheWay = !!going?.look && frames < going.until && store!.brings('goal')
    const lacks = onTheWay || (roughSince !== undefined && frames - roughSince < aloneAtMost)
    const so = leapt || (lacks && again)
    if (alone && !so) sharedAt = frames
    if (so && (far || !alone)) {
      turns++
      store!.only(true, far)
    } else if (!so) store!.only(false)
    return (alone = so) ? turns : 0
  }
  const waits = () => (probe?.mixed ? 1 / 4 : waiting)
  // Whoever walks, and whether they are elsewhere since the last picture. The sun's map is drawn
  // before theirs, so that can't be told from `landed` yet.
  let walker: T.PerspectiveCamera | undefined
  const nowAt = new T.Vector3()
  const leaps = () =>
    !!walker && nowAt.setFromMatrixPosition(walker.matrixWorld).distanceTo(soon.last) >= leap
  // Before so many milliseconds of a picture's work are over, shapes have to be on their way to the card.
  // Mirrors and all that is drawn by itself come after, and sixty pictures a second have 16.7.
  const inTime = 10
  // So many go to all that could come a picture later, and more as long as pictures come in time.
  const canWait = 3
  // As many bytes of shapes as a picture takes in at the most, and as many as may lie before the card
  // at a time. A card that has to take in more holds up the picture just as a busy page does.
  const aPicture = 4e6
  const mayWait = () => (unseen || probe?.untimed ? 48e6 : 3 * aPicture * eager)
  // How many times as much goes in while a new place comes and the eye rests: as much as pictures in time
  // allow. With the usual share the places with most to them took over a second, and the card stood idle.
  let eager = 1
  // More triangles than are chosen anywhere once all shapes are whole: 7 million on the ground, 10 from the air.
  const tooMany = 12e6
  // The last picture of which much was too rough.
  let roughAt = -Infinity
  // What somebody who goes on like this sees in a second, as sharp as it has to be then. It is asked for now,
  // or it comes after they are there. Only what has no part in the present picture counts, as that asks first.
  const course = new T.PerspectiveCamera(),
    courseView = new T.Frustum(),
    courseClip = new T.Matrix4()
  let passed = { at: new T.Vector3(), when: 0, frame: 0 }
  function lookForward(eye: T.PerspectiveCamera) {
    // Ten times a second is enough, and it takes the card a little each time.
    if (frames - passed.frame < (busy ? 7 : 6)) return
    const now = probe?.clock?.() ?? performance.now()
    const at = new T.Vector3().setFromMatrixPosition(eye.matrixWorld)
    const seconds = (now - passed.when) / 1000
    const way = at.clone().sub(passed.at)
    passed = { at, when: now, frame: frames }
    const goes = seconds > 0 && seconds < 1 && way.length() > 0.02 * metre && way.length() < leap
    if (!going && views!.goal) {
      views!.goal.end()
      views!.goal = undefined
    }
    if (store!.crowded() || probe?.noForward) return
    if (going?.look) return lookFrom(eye, going.to.clone(), 'goal', going.look)
    if (!goes || unfinished()) return
    // Whoever is on the way to a place goes no further.
    const far = way.length() / seconds
    way.setLength(Math.min(far, going ? at.distanceTo(going.to) : Infinity))
    lookFrom(eye, way.add(at), 'course')
  }
  /** Asks for what an eye like this lacks from another place. */
  function lookFrom(
    eye: T.PerspectiveCamera,
    at: T.Vector3,
    who: 'course' | 'goal',
    turned?: T.Quaternion,
  ) {
    course.copy(eye, false)
    if (turned) course.matrixWorld.makeRotationFromQuaternion(turned)
    else course.matrixWorld.copy(eye.matrixWorld)
    course.matrixWorld.setPosition(at)
    course.matrixWorldInverse.copy(course.matrixWorld).invert()
    courseView.setFromProjectionMatrix(
      courseClip.multiplyMatrices(course.projectionMatrix, course.matrixWorldInverse),
    )
    sidesOf(courseView)
    const seen = (views![who] ??= chooser!.view(0.1, true, false, who))
    seen.choose({
      sides: planes,
      eye: at.toArray(),
      slope: slopeFor(eye),
      weight: who === 'goal' ? 1 : 1 / 2,
      shown: all.showing(eye.layers).bits,
      asks: true,
    })
  }
  function whereTo(eye: T.Camera) {
    const at = soon.at.setFromMatrixPosition(eye.matrixWorld)
    if (going && (frames > going.until || at.distanceTo(going.to) < metre)) going = undefined
    const moved = Number.isNaN(soon.last.x) ? 0 : at.distanceTo(soon.last)
    // One leap is no movement.
    if (moved >= leap) {
      landed = frames
      shadows.leapt()
    }
    soon.moves = moved > 0.001 * metre && moved < leap
    if (moved && moved < leap) soon.step.lerp(soon.last.sub(at).negate(), 0.2)
    else soon.step.set(0, 0, 0)
    soon.last.copy(at)
    // On a long way what stands beside it is needed too, and before the end. So it looks there and
    // here by turns, each for as long as one round takes.
    const passing = soon.step.length() > 0.05 * metre && (frames >> 5) % 2
    if (going && !passing) return at.copy(going.to)
    return at.addScaledVector(soon.step, 60)
  }
  // Whether nobody sees the pictures yet.
  let unseen = false,
    // Whether something stands before them for a moment (`covered`).
    covered = false,
    // How often what is drawn began to be seen.
    doors = 0,
    doorway: T.PerspectiveCamera | undefined
  // From this share of what is seen that is far too rough on, it is a leap and no walk.
  const leapt = 0.15
  let feeding: ReturnType<typeof setTimeout> | undefined
  /** Goes on taking shapes in until the next picture, in small parts so that it isn't late. */
  function feedOn() {
    clearTimeout(feeding)
    const until = performance.now() + 100
    const next = () => {
      feeding = undefined
      if (!store?.waits() || performance.now() > until) return
      // Where the next picture is about to begin, that one takes the rest in.
      if (!probe?.untimed && !budget.left(inTime, 0)) return
      if (store.pressed()) eager = 1
      const [bytes, long] = probe?.untimed ? [12e6, 4] : [aPicture * eager, 2]
      if ((!card || card.behind() < mayWait()) && store.feed(bytes, long)) gl.flush()
      feeding = setTimeout(next, 2)
    }
    feeding = setTimeout(next)
  }
  const spots = new WeakMap<Shape, Spot>()
  // How far the nearest copy of a shape is from a point.
  function awayFrom(shape: Shape, x: number, y: number, z: number) {
    let least = Infinity
    const at = spots.get(shape)?.at ?? []
    for (let k = 0; k < at.length; k += 4)
      least = Math.min(least, Math.hypot(at[k] - x, at[k + 1] - y, at[k + 2] - z) - at[k + 3])
    return least
  }
  // The same shapes are asked about for each of their steps.
  let asked = 0
  /** Tells of each shape whether a copy of it is less than so far from a point. */
  function closeTo(x: number, y: number, z: number, most: number) {
    asked++
    return (shape: Shape) => {
      const one = spots.get(shape)
      if (!one?.at) return false
      if (one.asked !== asked) {
        one.asked = asked
        one.close =
          one.round.distanceToPoint(nowAt.set(x, y, z)) < most && awayFrom(shape, x, y, z) < most
      }
      return one.close
    }
  }
  // What stands around the eye comes too, once it has all that is in view. If it moves far,
  // what is missing there comes already on the way, behind what is missed now.
  const turnOf = roundTheEye()
  // Whether the eye's picture was chosen anew just now, and how often it had been served before that.
  let busy = false,
    servedBefore = 0
  function lookAhead(eye: T.Camera, drawn = false) {
    if (!(eye instanceof T.PerspectiveCamera)) return
    const { served } = views!.eye.told
    busy = drawn && served === servedBefore
    servedBefore = served
    if (unseen) lookAround(eye)
    walker = eye
    const to = whereTo(eye)
    const far = to.distanceTo(soon.last) > 2
    const look = {
      sides: planes,
      eye: to.toArray(),
      slope: slopeFor(eye),
      shown: all.showing(eye.layers).bits,
    }
    const landing = !unseen && !probe?.sameRank && unfinished()
    const turn = turnOf(drawn && soon.moves && !unseen && !landing, busy)
    if (turn === 'about' || turn === 'both')
      chooser!.about(look, { later: landing ? waits() / 4 : undefined })
    // What lies far ahead is there already (`stays`).
    if (!turn || turn === 'about' || stays) return
    if (unseen || store!.crowded() || probe?.noAhead || (landing && !probe?.mixed)) return
    if (!far && (views!.eye.told.missed || store!.waits())) return
    chooser!.ahead(look)
  }
  // Before the scene is first shown: whoever turns round at once must not find a bed of roses in shards.
  // `about` is content with much less, as it goes for the whole scene, and what it lacks comes within the
  // turn once the eye is on its way. So all that stands this close is asked for almost as if it were in view.
  const close = 45 * metre,
    less = 2
  function lookAround(eye: T.PerspectiveCamera) {
    const seen = (views!.close ??= chooser!.view(0.1, true, false, 'close'))
    const at = new T.Vector3().setFromMatrixPosition(eye.matrixWorld).toArray()
    seen.choose({
      sides: [0, 1, 2].flatMap((i) =>
        [1, -1].flatMap((way) => {
          const side = [0, 0, 0, close - way * at[i]]
          side[i] = way
          return side
        }),
      ),
      eye: at,
      slope: less * slopeFor(eye),
      weight: 4 * waits(),
      shown: all.showing(eye.layers).bits,
      asks: true,
    })
  }
  function sidesOf(view: T.Frustum) {
    view.planes.forEach(({ normal, constant }, i) => {
      planes[4 * i] = normal.x
      planes[4 * i + 1] = normal.y
      planes[4 * i + 2] = normal.z
      planes[4 * i + 3] = constant
    })
  }
  // Before the scene is shown the sun's map holds only what throws a shadow into the picture, as all
  // that is in the map is also asked for. Its near and far side leave out next to nothing, so they make
  // room for two that follow the light into the picture.
  function onlyShadeOf(eye: T.PerspectiveCamera, map: T.Camera) {
    if (!(map instanceof T.OrthographicCamera)) return
    const sun = new T.Vector3().setFromMatrixColumn(map.matrixWorld, 2).normalize()
    const two = sharpestTwo(castsInto(eye, sun), map, eye.matrixWorld.elements[13])
    two.forEach(({ normal, constant }, i) =>
      planes.set([normal.x, normal.y, normal.z, constant], 16 + 4 * i),
    )
  }
  // Mark what the card may choose from.
  function mark(pass: 'colour' | 'shadow', eye: T.Camera, view: T.Frustum, hidden?: Hidden) {
    sidesOf(view)
    const roll = all.showing(eye.layers, pass === 'colour' ? eye : undefined)
    // The card finds out by itself what the eye cannot see, piece by piece.
    if (isEye(eye) && !probe?.sorted) {
      bits = roll.bits
      cards.forEach((group, k) => (group[pass].triangles = roll.many[k]))
      return
    }
    bits = new Uint32Array(roll.bits.length)
    for (const group of cards) group[pass].triangles = 0
    const list = all.boxes()
    for (let n = 0; n < all.things.length; n++) {
      if (!(roll.bits[n >> 5] & (1 << (n & 31)))) {
        // Most of 32 at a time, if none of them shows.
        if (!roll.bits[n >> 5]) n |= 31
        continue
      }
      if (outside(list, 6 * n)) continue
      const { box, mesh } = all.things[n]
      if (hidden?.(box, mesh)) continue
      bits[n >> 5] |= 1 << (n & 31)
      // How many there will be only the card knows.
      cards[all.lots[n]][pass].triangles++
    }
  }
  function choose(
    group: Group,
    to: Choice,
    eye: T.Camera,
    view: T.Frustum,
    hidden?: Hidden,
    texel = 0,
    lists?: Lists,
  ) {
    const { items, boxes, counts, copies } = group
    const focal = (probe?.error ?? error) / slopeFor(eye, texel)
    const at = eye.matrixWorld.elements
    for (let k = 0; k < to.many; k++) to.counts[to.used[k]] = 0
    to.many = 0
    to.triangles = 0
    const { list, carried } = (group.bounds ??= boundsOf(items))
    for (const n of carried) {
      follow(items[n], boxes)
      writeBox(list, 6 * n, items[n].box)
    }
    sidesOf(view)
    for (let n = 0; n < items.length; n++) {
      const item = items[n]
      if (item.tell && to === group.colour && item.mesh.layers.test(eye.layers)) item.tell(eye)
      if (outside(list, 6 * n)) continue
      const { mesh, chain, box, from, to: end } = item
      if (!mesh.visible || !mesh.layers.test(eye.layers)) continue
      if (item.gone || !chain.every((o) => o.visible) || hidden?.(box, mesh)) continue
      if (item.steps) {
        const { steps } = item
        const from: View = {
          frustum: view,
          eye: place.set(at[12], at[13], at[14]),
          focal,
          error: probe?.error ?? error,
          texel: texel * (softer.get(eye) ?? 1),
          hidden: hidden && ((box) => hidden(box, mesh)),
        }
        for (const copy of steps) {
          if ((steps.length > 1 || items.length > 1) && !view.intersectsBox(copy.box)) continue
          if (steps.length > 1 && hidden?.(copy.box, mesh)) continue
          to.triangles += aim(lists!, copy, from, store!.strain)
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
      for (let i = from; i < end; i++) {
        if (!one && (!view.intersectsBox(boxes[i]) || hidden?.(boxes[i], mesh))) continue
        to.used[to.many++] = i
        to.counts[i] = counts[i]
        to.triangles += (counts[i] / 3) * copies[i]
      }
    }
  }
  // An index for objects of which three draws nothing.
  let blank: T.GLBufferAttribute | undefined
  function nothing() {
    if (blank) return blank
    const last = gl.getParameter(gl.VERTEX_ARRAY_BINDING)
    gl.bindVertexArray(null)
    const buffer = gl.createBuffer()!
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(3), gl.STATIC_DRAW)
    gl.bindVertexArray(last)
    return (blank = new T.GLBufferAttribute(buffer, gl.UNSIGNED_INT, 1, 4, 3))
  }
  // Where the copies of shapes stand that need steps for their outline: the middle of each, and how
  // far it reaches from there.
  function stand({ shape, data, from, step, many }: Stood) {
    let one = spots.get(shape)
    if (!one) {
      const { top, here } = shape
      const box = new T.Box3()
      for (const i of top) {
        ball.center.fromArray(shape.ball, 4 * i)
        ball.radius = shape.ball[4 * i + 3]
        box.union(ball.getBoundingBox(round))
      }
      const all = box.getBoundingSphere(new T.Sphere())
      const needs = !!stays || here.some((_, s) => offWithout(shape, s, metre) > 0)
      const at = needs ? [] : undefined
      spots.set(
        shape,
        (one = {
          ...{ middle: all.center, reach: all.radius, at, few: [] },
          ...{ round: new T.Box3(), asked: 0, close: false },
        }),
      )
    }
    const { at, reach, few } = one
    const { x, y, z } = one.middle
    if (!at) return
    for (let i = 0, k = from; i < many; i++, k += step) {
      for (let r = k; r < k + 12; r += 4)
        at.push(data[r] * x + data[r + 1] * y + data[r + 2] * z + data[r + 3])
      const stretch = stretchOf(data, k)
      at.push(stretch * reach)
      ball.center.fromArray(at, at.length - 4)
      ball.radius = stretch * reach
      one.round.union(ball.getBoundingBox(round))
      if (stays && few.length < 13 * fewCopies) few.push(...data.subarray(k, k + 12), stretch)
    }
  }
  /** Which steps of a shape anybody needs who is where `stays` says. */
  function staysOf(slope: number) {
    const { from, within } = stays!
    const away = (x: number, y: number, z: number, r: number) =>
      Math.hypot(...[x, y, z].map((v, k) => Math.max(within[k] - v, 0, v - within[k + 3]))) - r
    return (shape: Shape) => {
      const { at = [], few = [], reach = 1 } = spots.get(shape) ?? {}
      const needs = (error: number, off: number) => error >= slope * Math.max(from * metre, off)
      const { steps } = shape
      // Of a shape with many copies the nearest counts, as large as the largest.
      if (at.length > 4 * fewCopies) {
        let off = Infinity,
          large = 0
        for (let k = 0; k < at.length; k += 4) {
          off = Math.min(off, away(at[k], at[k + 1], at[k + 2], at[k + 3]))
          large = Math.max(large, at[k + 3] / reach)
        }
        return (s: number) => needs(large * steps[5 * s + 4], off)
      }
      return (s: number) => {
        const [x, y, z, r, error] = steps.subarray(5 * s, 5 * s + 5)
        for (let k = 0; k < few.length; k += 13) {
          const place = (row: number) =>
            few[k + row] * x + few[k + row + 1] * y + few[k + row + 2] * z + few[k + row + 3]
          const stretch = few[k + 12]
          if (needs(stretch * error, away(place(0), place(4), place(8), stretch * r))) return true
        }
        return false
      }
    }
  }
  // Take the parts whose shapes are cut out of a group, into one that draws pieces.
  // How the card may find where the vertices of a group stand, to leave out triangles.
  function stillIn({ mesh, sheet, culls, still }: Group): Still | undefined {
    const [{ name, type, one }] = sheet!.layout.fields
    if (name !== 'position') return
    const place = type === 'float' ? type : type !== 'short' ? undefined : one > 1 ? type : 'whole'
    return place && { place, moves: !still, closed: culls, mirrored: mesh.scale.x < 0 }
  }
  // So many copies take the page about a millisecond.
  const portion = 5000
  // Copies of shapes that come behind the first view, and the group that they belong to.
  type Awaited = {
    place: Place
    ready: Ready
    group: Group
    item: Item
    thing: number
    copies: Omit<Stood, 'shape'>
  }
  let awaited: Awaited[] = []
  // Whether nothing shines through it, and its shader leaves every vertex in its place.
  const hides = (group: Group) => group.solid && group.sheet!.layout.fields[0].type === 'float'
  /**
   * How far the nearest copy of something that is yet to come stands from a point. What travels keeps its order, and
   * of what has many copies one is always near.
   */
  function awayOf(
    { place, copies: { data, from, step, many, travels } }: Awaited,
    { x, y, z }: T.Vector3,
  ) {
    if (travels || many > 64) return 0
    const all = place.cuts.reduce((sum, { box }) => sum.union(box), new T.Box3())
    const middle = all.getCenter(new T.Vector3()),
      reach = all.getBoundingSphere(new T.Sphere()).radius
    let least = Infinity
    for (let i = 0, k = from; i < many; i++, k += step) {
      const at = (r: number) =>
        data[k + r] * middle.x +
        data[k + r + 1] * middle.y +
        data[k + r + 2] * middle.z +
        data[k + r + 3]
      least = Math.min(least, Math.hypot(at(0) - x, at(4) - y, at(8) - z) - stretchOf(data, k) * reach)
    }
    return least
  }
  /** What has no shape in `laid` yet joins the group once it has (`fillIn`). */
  function exchange(
    group: Group,
    laid: Map<Place, Shape | undefined>,
    waits: Map<Place, Ready> = new Map(),
  ) {
    const mine = group.items.filter(({ whole, gone }) => !gone && laid.has(whole))
    if (!mine.length) return
    const data = (table.value as T.DataTexture).image.data as Float32Array
    // The card chooses among more than a million copies, so none gets an object of its own.
    const copies: Stood[] = [],
      begins: number[] = []
    let before = 0
    const lacking: [number, Omit<Stood, 'shape'>][] = []
    const items = mine.map((item, n): Item => {
      const shape = laid.get(item.whole)
      const { moves, bends, massed, cuts } = item.whole,
        rough = item.whole.rough !== 1
      const travels = !!(item.carried || item.refill)
      begins.push(before)
      const each = item.whole.cuts.length
      const steps: Placed[] = []
      for (let i = item.from; i < item.to; i += each) {
        const base = data[group.first + i]
        // Small shapes stand together in runs. In pieces each copy is by itself. A set that is
        // filled again has room for all that may come.
        const many = item.refill ? item.refill.set.instanceMatrix.count : group.copies[i]
        const wide = base < 0 ? 5 : 4
        if (chooser) {
          const from = 4 * Math.abs(base)
          const step = 4 * wide
          const some = { data, from, step, many, base, moves, bends, massed, rough, travels, item: n }
          if (!shape) {
            lacking.push([n, some])
            continue
          }
          if (!travels) stand({ ...some, shape })
          copies.push({ ...some, shape })
          before += many
          shape.copies = (shape.copies ?? 0) + many
          continue
        }
        for (let copy = 0; copy < many; copy++) {
          const row = Math.abs(base) + copy * wide
          const place = new T.Matrix4()
          for (let r = 0; r < 3; r++)
            for (let c = 0; c < 4; c++) place.elements[4 * c + r] = data[4 * (row + r) + c]
          const box = new T.Box3()
          for (const cut of cuts) box.union(boxMoved(cut.box, place, round))
          const at = placedAt(place, shape!, Math.sign(base) * row, box.expandByScalar(0.005 * metre))
          steps.push({ ...at, moves, bends })
        }
      }
      return { ...item, from: 0, to: 0, steps, held: shape }
    })
    const mesh = group.mesh.clone()
    // Three draws nothing of it. The lists do.
    mesh.geometry = new T.BufferGeometry()
    mesh.geometry.setIndex(nothing() as unknown as T.BufferAttribute)
    mesh.geometry.setDrawRange(0, 0)
    mesh.geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1e5)
    for (const [name, list] of Object.entries(group.mesh.geometry.attributes))
      mesh.geometry.setAttribute(name, list)
    mesh.customDepthMaterial = group.mesh.customDepthMaterial
    const made: Group = {
      ...group,
      mesh,
      first: 0,
      sheet: { layout: group.sheet!.layout, data: new Uint32Array(0) },
      items,
      boxes: [],
      bounds: undefined,
      packed: undefined,
      views: new Map(),
      seen: {},
      ...listsOf([], [], []),
    }
    hook(made)
    for (const { left } of parts) if (left.has(group)) left.add(made)
    if (chooser) {
      const first = all.add(items)
      cards.push(made)
      for (const one of copies) one.item += first
      made.number = chooser.add(
        copies,
        hides(group),
        stillIn(group),
        group.items.some(({ whole }) => whole.loose),
      )
      for (const [n, some] of lacking) {
        const thing = first + n
        some.item = thing
        const [item, place] = [items[n], items[n].whole]
        awaited.push({ place, ready: waits.get(place)!, group: made, item, thing, copies: some })
      }
      let travelling = false
      items.forEach((item, n) => {
        if (!item.held || (!item.carried && !item.refill)) return
        travelling = true
        travellers.set(item, { group: made.number!, copy: begins[n], thing: first + n })
      })
      // Copies of a set that is filled again stand anywhere until it is filled.
      if (travelling) travel()
    }
    if (probe?.plain !== undefined) group.all ??= group.items
    group.items = group.items.filter(({ whole }) => !laid.has(whole))
    group.bounds = undefined
    // A scene has half a million of these boxes, and nobody asks for them any more.
    if (!group.all) {
      if (group.items.length) for (const { from, to } of mine) group.boxes.fill(nowhere, from, to)
      else Object.assign(group, { boxes: [], ...listsOf([], [], []) })
    }
    // Most are left with nothing. They would still be asked in every frame.
    if (made.number !== undefined && !group.items.length && !group.all) {
      shown.delete(group)
      group.mesh.removeFromParent()
    }
    shown.add(made)
    scene.add(mesh)
    return made
  }
  /**
   * Takes in what was left for behind the first view, now that the library has it. Copies join their
   * group in large portions, as every time costs the card a new choice.
   */
  async function fillIn() {
    const mine = awaited
    awaited = []
    const found = new Map<Place, Promise<Shape>>()
    // Somebody walks by now, so it takes little of each picture, unless nobody sees them.
    const rest = resting(() => (covered ? 12 : 3))
    type Joins = { copies: Stood[]; before: number; begins: Map<Item, { copy: number; thing: number }> }
    const byGroup = new Map<Group, Joins>()
    const join = (group: Group, { copies, begins }: Joins) => {
      byGroup.delete(group)
      if (!copies.length) return
      const at = chooser!.join(group.number!, copies, hides(group), stillIn(group))
      for (const [item, { copy, thing }] of begins)
        travellers.set(item, { group: group.number!, copy: at + copy, thing })
      if (begins.size) travel()
    }
    const joinAll = () => byGroup.forEach((joins, group) => join(group, joins))
    const add = ({ place, ready: { later, source } }: Awaited) => {
      if (!found.has(place))
        found.set(place, store!.add(later!(), source, place.everywhere, massOf(place), place.rough))
      return found.get(place)!
    }
    // What stands where somebody is, or is going, comes first.
    let wasNear = false,
      to: T.Vector3 | undefined,
      left: (Awaited & { away: number })[] = mine.map((one) => ({ ...one, away: 0 })),
      next = 0
    const order = () => {
      to = going?.to ?? soon.last
      left = left.slice(next).map((one) => ({ ...one, away: awayOf(one, to!) }))
      left.sort((a, b) => a.away - b.away)
      next = 0
    }
    order()
    while (next < left.length) {
      const pause = rest()
      if (pause) await pause
      if (to !== (going?.to ?? soon.last)) order()
      const mine = left[next++]
      const { group, item, thing, copies: one, away } = mine
      // All that stands near is drawn before the first thing far away is taken in.
      if (away > near && wasNear) joinAll()
      wasNear = away <= near
      if (item.gone || !shown.has(group)) continue
      // Each is read elsewhere, so some are on their way at once.
      for (const other of left.slice(next, next + 32)) if (!other.item.gone) add(other).catch(() => {})
      const shape = await add(mine)
      // Somebody may have taken it out meanwhile.
      if (item.gone || !shown.has(group)) continue
      item.held = shape
      if (!byGroup.has(group)) byGroup.set(group, { copies: [], before: 0, begins: new Map() })
      const joins = byGroup.get(group)!
      if (!one.travels) stand({ ...one, shape })
      else if (!joins.begins.has(item)) joins.begins.set(item, { copy: joins.before, thing })
      joins.copies.push({ ...one, shape })
      joins.before += one.many
      if (joins.before > portion) join(group, joins)
    }
    joinAll()
    const used = new Set([...shown].flatMap(({ items }) => items.map(({ held }) => held)))
    for (const coming of found.values()) {
      const shape = await coming
      if (!used.has(shape)) store!.remove(shape)
    }
    // Where somebody has just come to, no view has looked for these yet.
    if (justLanded()) landed = frames
  }
  // Nothing of a group is left. What it had on the card can go, unless others use it.
  function dissolve(group: Group) {
    shown.delete(group)
    group.mesh.removeFromParent()
    if (groups.includes(group)) groups.splice(groups.indexOf(group), 1)
    for (const { lists } of group.views?.values() ?? []) lists.end()
    for (const part of [...parts]) {
      part.left.delete(group)
      if (part.left.size) continue
      parts.splice(parts.indexOf(part), 1)
      giveBack(part.at, part.count)
    }
    const others = [...groups, ...shown]
    const { sheet, mesh } = group
    if (sheet?.texture && !others.some((other) => other.sheet?.texture === sheet.texture)) {
      gl.deleteTexture(sheet.texture.sourceTexture as WebGLTexture)
      sheet.texture = undefined
    }
    const used = new Set(
      others.flatMap(({ mesh: { geometry: g } }) => [g.index, ...Object.values(g.attributes)]),
    )
    const { index, attributes } = mesh.geometry
    for (const list of new Set([index, ...Object.values(attributes)]))
      if (list instanceof T.GLBufferAttribute && !used.has(list as never)) gl.deleteBuffer(list.buffer)
    mesh.geometry.dispose()
  }
  function remove(root: T.Object3D) {
    const every = new Set([...groups, ...shown])
    const out = new Set<T.Mesh>()
    for (const { items } of every)
      for (const item of items)
        if (root === scene || item.chain.includes(root)) {
          item.gone = true
          chooser?.lost()
          out.add(item.mesh)
        }
    if (!out.size) return
    all.update()
    const held = new Set<Shape>(),
      gone = new Set<Shape>()
    for (const { items } of every)
      for (const item of items) if (item.held) (item.gone ? gone : held).add(item.held)
    for (const shape of gone) if (!held.has(shape)) store!.remove(shape)
    for (const group of every) if (group.items.every((item) => item.gone)) dissolve(group)
    // The last first, since some hung from a stand that came with an earlier one.
    const turn = (mesh: T.Mesh) => retired.get(mesh)?.turn ?? -1
    for (const mesh of [...out].sort((a, b) => turn(b) - turn(a))) restore(mesh)
  }
  // When the sun's view was last drawn again.
  const shadows = renewals()
  let mirroredAt = 0,
    owed = false,
    // How often mirrors were drawn again since the eye came to where it rests.
    mirrorings = 0
  const mirroredFrom = new T.Vector3()
  // What `shapeless` said last, and when.
  let lacking: { so: boolean; frame: number } | undefined
  // How many mirrors were drawn since shapes were last sent.
  let others = 0
  const budget = budgetOf()
  const allowance = allowanceOf()
  const shapesNow = allowance.of('shapes')
  // How the eye stood in the picture before.
  const restedAt = new T.Matrix4()
  let atOnce = false,
    frames = 0
  // The camera that the present choice was made for.
  let chosen: T.Camera | undefined
  const overrides = new Map<string, T.Material>()
  const start = yield* take(scene)
  start.show()
  // Which shapes stand still wherever they are.
  const standing = () => {
    const fixed = new Map<Place, boolean>()
    for (const { whole, fixed: still } of groups.flatMap(({ items }) => items))
      if (whole.source || whole.ready) fixed.set(whole, still && fixed.get(whole) !== false)
    return fixed
  }
  const joined = {
    groups,
    // Put the first shapes on the card ahead of the first view, a part at a time.
    send: start.send,
    // Join a place that came later. Its finishes, light and matrices must be ready.
    // It is drawn once it is shown.
    add(root: T.Object3D) {
      const { groups, send, show } = inOneGo(take(root))
      return { groups, send, show }
    },
    /**
     * Take out what was joined below an object, or all of it for the scene itself, and give
     * its meshes back to three.js. Works as long as shapes are kept (`more`).
     */
    remove,
    /**
     * What is not drawn the shared way, and why: what three.js still draws by itself, and what is
     * joined but has no levels, so that it is as dear from afar as near by.
     */
    *apart(): Generator<{ mesh: T.Mesh; why: string }> {
      for (const mesh of allIn(scene))
        if (
          mesh instanceof T.Mesh &&
          !joint.has(mesh) &&
          mesh !== player &&
          mesh !== opener &&
          mesh.layers.mask
        )
          yield { mesh, why: whyApart(mesh) ?? 'not handed over' }
      for (const { mesh, views, items } of groups)
        if (!views && items.length) yield { mesh, why: 'without levels' }
    },
    /** Give the whole scene back, so that it can be joined again, on another card if need be. */
    end() {
      remove(scene)
      player.removeFromParent()
      opener.removeFromParent()
      table.value?.dispose()
      if (joins.get(scene) === joined) joins.delete(scene)
    },
    // Let go of the shapes as they were built, once nothing more is to come.
    forget() {
      forget(scene, built)
      built.clear()
    },
    // Choose for a whole pass. Without a shadow to refresh, what shows nothing
    // leaves the pass altogether.
    prepare(camera: T.Camera, hidden: Hidden | undefined, casting: boolean) {
      start.finish()
      // A picture, and not each pass for it: a mirror or a map of the sun would make every wait shorter.
      if (isEye(camera) && ++frames % 50 === 0) forgetOld()
      if (travellers.size) travel((casting && isEye(camera)) || fills(camera))
      visitor ??= camera
      chosen = camera
      const list =
        views && !casting && !probe?.plain && !probe?.anew && hidden
          ? seenBy(camera).again(withCamera)
          : undefined
      if (list) card!.fresh(list)
      if (list) repeating.set(camera, list)
      else repeating.delete(camera)
      ongoing.add(camera)
      player.visible = opener.visible = !!list
      if (list && !player.parent) scene.add(player, opener)
      const dot = dotOf(camera)
      const byCard = views && !probe?.plain
      if (byCard) mark('colour', camera, look(camera), hidden)
      for (const group of shown) {
        if (byCard && group.number !== undefined) continue
        regard(group, 'colour', camera, hidden, dot)
        // A camera that has not looked for a while leaves its room to others.
        for (const [other, { lists, used }] of group.views ?? [])
          if (frames - used > 200) {
            lists.end()
            group.views!.delete(other)
          }
      }
      held.send()
      // Once a picture is enough. Mirrors ask for shapes and get them with the eye's, which
      // sends fewer if they took long. Whoever draws no eye at all gets shapes too.
      if (isEye(camera) || others > 20) {
        // A card that is held up takes nothing more in, and the page would stand still until it
        // does. So shapes wait for it, and pictures go on with what is there.
        // While nobody sees the pictures, none of them has to be on time.
        const comes =
          !!views && !probe?.shy && restedAt.equals(camera.matrixWorld) && isEye(camera) && unfinished()
        eager = comes && !store?.pressed() ? budget.gives() : 1
        if (!card || card.behind() < mayWait())
          if (unseen) store?.load(32e6, 20)
          else {
            // After a leap much of the picture is too rough, and a picture that comes later
            // shows less than one that is wrong. So up to three shares more are taken in. The same
            // while the eye rests, since an uneven picture shows only when it moves. A walk always
            // has some that are too rough, and gets half a share to stay even.
            const { rough = 0, seen = 0, triangles = 0 } = views?.eye.told ?? {}
            // Gaps cost time, but what a new place lacks shows, and that has the line for itself first.
            if (store) {
              store.arriving =
                !!views && !probe?.gapsAtOnce && gapsWait(unfinished(), frames - landed, covered)
              store.burdened = triangles > (store.burdened ? 0.85 : 1) * tooMany && !store.arriving
            }
            const rests = isEye(camera) && restedAt.equals(camera.matrixWorld)
            const lacks = Math.min(1, Math.max(0, rough / seen - 0.15) / 0.2)
            // Whoever went in before the file of the place was whole sees that much sharpen, too.
            const more = store?.arrives() ? 3 : !seen || !rough ? 0 : rests ? 3 : 3 * lacks
            const part = budget.part() * (rests ? 1 : 0.5) + more
            // In motion it has to be done before the next picture is due. Twice as many pictures with half
            // as much in each bring the same. The store takes twice the time for what is urgent.
            if (rough > leapt * seen) roughAt = frames
            // Whoever has just come down looks about, so there it is the same as in motion.
            const even = !probe?.untimed && !(rests && frames - roughAt > 120)
            const pace = probe?.untimed ? 1 : budget.pace()
            const least = (2 + 2 * eager) * pace
            const usual = 1.75 * part * pace
            const long = even ? Math.min(usual, budget.left(inTime, least) / 2) : usual
            const bytes = even ? Math.min(3.5e6 * part, (aPicture / 2) * eager) : 3.5e6 * part
            const now = probe?.untimed ? long : Math.min(long, allowance.left(least / 2))
            if (covered) {
              // No picture has to be on time, and the less is missing once it goes the better.
              store?.load(3 * aPicture, inTime)
              feedOn()
            } else if (each) shapesNow.run(() => store?.load(each, eachLong))
            else {
              shapesNow.run(() => store?.load(bytes * pace, now))
              if (rough > leapt * seen || comes) feedOn()
            }
          }
        // What has to go for the next shapes goes with a choice, so that the next picture can do with it.
        if (isEye(camera)) {
          if (!restedAt.equals(camera.matrixWorld) && !probe?.noRoomAhead && fills(camera))
            store?.makeRoom()
          restedAt.copy(camera.matrixWorld)
        }
        others = 0
      } else others++
      pack()
      if (byCard) {
        ask(seenBy(camera), camera, dot, camera, !!hidden)
        if (isEye(camera)) {
          lookAhead(camera, true)
          if (!unseen && camera instanceof T.PerspectiveCamera) lookForward(camera)
        }
      }
      // Only now it is known which draws can be repeated: the lists may have grown.
      list?.next()
      for (const group of shown)
        group.mesh.visible =
          casting || (list && repeats(group) ? list.needs(group.number!) : group.colour.triangles > 0)
      passing.camera = undefined
    },
    // Cut the shapes into pieces that follow the distance, one group at a time.
    // `later` is how many bytes of shapes come behind the first view (`fillIn`).
    async refine(cut: Cutter, together = false, later = 0) {
      atOnce = together
      const fixed = standing()
      const most = Math.min(probe?.room ?? roomFor(!!card), room)
      const layer = card ? layerOf(card) : undefined
      if (layer && probe?.packs) layer.pack = packUp
      store ??= storeOf(renderer, unit, most, !!card, layer, probe?.share, metre, strict, recalls)
      store.expect(later)
      if (card && !probe?.lists) {
        chooser ??= chooserOf(card, store, probe?.corners, metre)
        views ??= {
          eye: chooser.view(1, false, true, 'eye'),
          sun: chooser.view(1, true, false, 'sun', true),
          parts: new Map(),
          others: new Map(),
          known: [],
        }
      }
      const shapes = new Map<Place, Promise<Packed | undefined>>()
      const alike = new Map<Group['shapes'], Group[]>()
      for (const group of groups) alike.set(group.shapes, [...(alike.get(group.shapes) ?? []), group])
      for (const some of alike.values())
        for (const { whole } of some.flatMap(({ items }) => items))
          if (whole.ready) {
            if (!fixed.get(whole)) throw Error('A shape in pieces must stand still')
          } else if (fixed.get(whole) && !shapes.has(whole)) {
            const { g, from, scale } = whole.source!
            shapes.set(whole, cut(jobOf(g, from, whole.count, scale, some[0].sheet!.layout)))
          }
      const last: Turns<void>[] = []
      const rest = resting()
      await Promise.all(
        [...alike.values()].map(async (some) => {
          const found = new Map<Place, Shape | undefined>()
          const waits = new Map<Place, Ready>()
          const wait = (place: Place, ready: Ready) => {
            if (!chooser) throw Error('Only a card can take in a shape later')
            found.set(place, undefined)
            waits.set(place, ready)
          }
          for (const place of new Set(some.flatMap(({ items }) => items.map(({ whole }) => whole)))) {
            const pause = rest()
            if (pause) await pause
            if (place.ready) {
              const { head, source, later } = place.ready
              if (later) {
                wait(place, place.ready)
                continue
              }
              found.set(
                place,
                await store!.add(head, source, place.everywhere, massOf(place), place.rough),
              )
              continue
            }
            const made = await shapes.get(place)
            shapes.delete(place)
            if (!made) continue
            const { head, body, source = (from: number, to: number) => body.subarray(from, to) } = made
            const { later } = made as Partial<Ready>
            if (later) {
              wait(place, { head, source, later })
              continue
            }
            found.set(
              place,
              await store!.add(head, source, place.everywhere, massOf(place), place.rough),
            )
          }
          const sheet = some[0].sheet!
          const then = function* () {
            const spare = new Set<Shape | undefined>(found.values())
            spare.delete(undefined)
            for (const group of some) {
              for (const { held } of exchange(group, found, waits)?.items ?? []) spare.delete(held)
              yield
            }
            // Some may have been taken out in the meantime. Seldom, and only then is it worth
            // going through all that is shown: this runs once for every kind of finish.
            if (spare.size)
              for (const group of shown) for (const { held } of group.items) spare.delete(held)
            for (const shape of spare) store!.remove(shape!)
          }
          if (!together) {
            if (found.size) inOneGo(then())
            sheet.data = new Uint32Array(0)
            return
          }
          if (!found.size) return
          last.push(then())
          // Nothing was sent yet, so what is drawn in pieces need not be.
          const { geometry } = some[0].mesh
          let [vertices, corners] = [0, 0]
          for (const [, place] of some[0].shapes)
            if (!found.has(place)) {
              vertices = Math.max(vertices, place.base + place.vertices)
              corners = Math.max(corners, place.start + place.count)
            }
          const index = geometry.index!.array as Uint32Array
          geometry.setIndex(new T.BufferAttribute(index.slice(0, Math.max(3, corners)), 1))
          const texels = Math.max(1, vertices * sheet.layout.texels)
          sheet.data = sheet.data.slice(
            0,
            4 * (texels < across ? texels : across * Math.ceil(texels / across)),
          )
        }),
      )
      if (together) start.finish()
      // All in one row: each is short, and by itself none would ever let others have a turn.
      const all = function* () {
        for (const then of last) {
          yield* then
          yield
        }
      }
      await inTurns(all())
      for (const { whole } of groups.flatMap(({ items }) => items)) whole.source = undefined
      if (!more) joined.forget()
    },
    /** How much of the table of places is taken, in numbers. */
    table: () => slots - gaps.reduce((sum, { count }) => sum + count, 0),
    /** Look where all that moves stands now. `prepare` does it for each picture. */
    travel,
    /** To be told when the work on a picture begins, so that slow ones take less in. */
    begin() {
      budget.begin()
      allowance.begin(canWait * budget.gives() * budget.pace())
    },
    /** What the scene does beside its picture and could do with a later one asks here (allowance.ts). */
    allowance,
    /** What the shapes in pieces take on the card. */
    store: () => store,
    fillIn,
    /** Takes in the outlines of the whole scene as their file comes. */
    outline: ({ drawn }: Known) =>
      void (drawn && store?.bringDrawn(0, ({ source }) => drawn.get(source.where?.[0] ?? -1))),
    /** Takes steps of shapes from a library before any view asks for them (first.ts). */
    async bring({ steps, drawn, of: file = 1 }: Known, keep = false) {
      if (!store) return
      const of = ({ source }: Shape) => source.where?.[0] ?? -1
      if (drawn) store.bringDrawn(file, (shape) => drawn.get(of(shape)), keep)
      else store.bring((shape) => steps.get(of(shape)), keep)
      // Whoever only sets out goes on drawing, and what comes goes to the card on the way.
      if (keep) return
      // So it does for whoever goes in before all of it has come, and for the last touch, that
      // nobody need wait for.
      const before = doors
      while (store.lacks() && doors === before) {
        // What the card has not worked through yet, browser and driver hold a second time, and they
        // keep that room for good. So no more goes there than it can take.
        if (!card || card.behind() < 48e6) store.load(32e6, 20)
        card?.weigh()
        await new Promise((done) => setTimeout(done, 4))
      }
    },
    /**
     * Tell where the eye is about to go, so that what it needs there comes on the way. True if
     * shapes lack their outline there, which all else should wait for. `look` is which way it will look there.
     */
    expect(x: number, y: number, z: number, look?: T.Quaternion) {
      going = { to: new T.Vector3(x, y, z), until: frames + 600, look }
      if (!visitor) return
      const slope = slopeFor(visitor)
      store?.outline((shape, error) => {
        const off = awayFrom(shape, x, y, z)
        return off < near ? error / (slope * Math.max(metre, off)) : undefined
      })
    },
    /**
     * Whether something close by lacks its outline, or anything that must have it wherever it stands
     * (`Everywhere`): it would throw the shadow of a block. They are asked for, unless `quiet`.
     */
    shapeless(x: number, y: number, z: number, quiet: boolean) {
      if (!chooser || !store) return false
      // Going through them takes a while where much is missing, and nothing comes within a picture.
      if (lacking && frames - lacking.frame < 6 && frames >= lacking.frame) return lacking.so
      const so = store.shapeless(closeTo(x, y, z, 48), quiet)
      lacking = { so, frame: frames }
      return so
    },
    /** Whether the card hasn't said yet what the last shadows lacked. */
    shadeUntold: () => !!views && !views.cast && views.sun.told.frame !== views.sun.told.chosen,
    /** Fetch some of what that place needs, while no picture is drawn. */
    fetchAhead() {
      if (!views || !visitor || !going) return
      frames++
      store?.load(4e6, 2)
      lookAhead(visitor)
      gl.flush()
    },
    /**
     * Whether nobody sees the pictures yet. Then nothing comes that can wait for the open door, and
     * shadows only where `through` sees them.
     */
    unseen(so: boolean, through?: T.PerspectiveCamera) {
      doorway = so ? through : undefined
      const opens = unseen && !so
      if (opens) doors++
      store?.deaf.clear()
      if (so) store?.deaf.add('mirror')
      unseen = so
      chooser?.unseen(so)
      if (!opens || !views) return
      views.close?.end()
      views.close = undefined
      // Until now mirrors could not ask for shapes, and the sun only for a few (`onlyShadeOf`). Both
      // are drawn once and stay, so they are drawn again now and ask.
      for (const { told } of [views.sun, ...[...views.others.values()].map(({ seen }) => seen)])
        told.came++
      shadows.forget()
      mirroredAt = -Infinity
    },
    /** Whether something else stands before the pictures for a moment. Then shapes come as fast as they can. */
    covered(so: boolean) {
      covered = so
    },
    /**
     * Whether another map has the shade close by for now. Then the sun's shapes can wait, and before the door
     * opens it asks for none.
     */
    shadeHeld(so: boolean) {
      if (unseen && so) store?.deaf.add('sun')
      else if (store?.deaf.delete('sun') && views) {
        // It asked in vain until now, and a map that is kept asks only as it is drawn.
        views.sun.told.came++
        shadows.forget()
      }
    },
    /** Has every shape of the scene get its outline, before what only gets finer. Ends once all have. */
    outlines: () => {
      if (stays && visitor) store?.stay(staysOf(slopeFor(visitor)))
      return store?.outlinesNow()
    },
    /** Whether all that stands around the eye is there, a little coarser than what is in view. */
    surrounded: () => {
      if (!chooser) return true
      const { frame, plain, seen } = views?.close?.told ?? { frame: 0, plain: 0, seen: 0 }
      return chooser.surrounded() && (!unseen || (frame > 0 && plain <= 0.002 * seen))
    },
    /** What the card chose a moment ago, if it does. */
    told: () => views?.eye.told,
    /**
     * Whether the eye has just leapt and its picture is still rough. A mirror drawn meanwhile
     * only takes time and shapes away from it, and would have to be drawn again. Told already before
     * the first picture from there, which else would draw all mirrors as well and take longest of all.
     */
    landing: () => !!views && (unfinished() || (!probe?.mirrorsAtOnce && leaps())),
    /**
     * Whether the eye has the line and all that reads for itself from here on, as what it sees lacks much.
     * Asked once for each picture, before anything in it asks for shapes. 0 if it doesn't, and another number
     * each time it begins anew, as after a leap nobody needs what was missed before.
     */
    alone: onlyEye,
    /** The same for the sun, whose picture is kept. */
    sunTold: () => views?.sun.told,
    /**
     * How the last part of a map in `byParts` is doing: whether the card has told what it
     * lacks, whether all of that has come since, and whether it lacked nothing. It is `exact`
     * unless little room made it coarser or a list was too short. Nothing where the card does
     * not choose, as there every part is whole at once.
     */
    partOf(camera: T.Camera) {
      if (!views) return
      const seen = views.parts.get(camera)
      // It comes with the first part that is drawn.
      if (!seen) return { known: false, whole: false, exact: true, full: false, came: true }
      const { told } = seen
      const known = told.frame === told.chosen
      const { missed, rough, short, cut, strain } = told
      return {
        known,
        whole: known && !missed && !rough && !short,
        exact: strain === 1 && !cut,
        // It would stay so if it was drawn again.
        full: cut || store!.strain > 1,
        // What is rough and was not missed is on its way for somebody else.
        came: !seen.lacks() && (!rough || !!missed),
      }
    },
    /** Only maps in `byParts` are drawn from now on, and each part may take all the room there is. */
    onlyParts: () => chooser?.onlyParts(),
    /** Whether that picture could be finer by now, or has holes. `recast` then asks for it in time. */
    sunBehind: () => !!views && behindOf(views.sun.told),
    chooser: () => chooser,
    /** How many draws of a camera are repeated, and how many are made the usual way. */
    repeats: (camera: T.Camera) => views && seenBy(camera).again().told,
    /**
     * Whether a shadow in the picture may still get finer, before anybody sees it. The map is drawn
     * again every 8 pictures as long as it lacks something, and asks each time. If nothing is on its
     * way for it by the sixth, there is nothing more to wait for, whatever it may still lack.
     * Once somebody has leapt only what throws its shade into the picture counts, and that no longer than the place
     * is new, whatever else the map still asks for.
     */
    shadeLacks: () =>
      !!views &&
      (landed > -Infinity
        ? castLacks()
        : store!.brings('sun') || views.sun.told.came > 0 || shadows.since(frames) < 6),
    /**
     * Whether a shadow in the picture would still be that of a block after a leap. Nothing where nobody has just
     * leapt: then whatever stands close by has to have its outline (`shapeless`).
     */
    shadeCrude() {
      if (landed > -Infinity && landed === shadeFor) return false
      const told = justLanded() ? views?.cast?.told : undefined
      // What only could be finer is waited for by `shadeLacks`.
      return told && told.plain > 0.01 * told.seen
    },
    /**
     * The crisp shade opens, having been shut. Where somebody has leapt it stays from then on: the sun has several maps, each is
     * judged by itself, and with one of them still rough it would go and come back with each drawing.
     */
    shadeCame: () => void (shadeFor = landed),
    /** Whether shadows lacked something that has come since. */
    recast() {
      const told = views?.sun.told
      const cast = views?.cast?.told
      if (!told || !(behindOf(told) || cast?.came || (unseen && views!.sun.lacks()))) return false
      // One that was cut short for want of room has holes, so it is drawn again as soon as
      // there is more. What came late only makes it finer: that waits while more is on its
      // way.
      if (!shadows.due(frames, told.short ? 3 : soonest(), store!.crowded(), told.short)) return false
      told.came = 0
      told.short = false
      if (cast) cast.came = 0
      return true
    },
    /**
     * Whether a small map that `override` drew should be drawn again now: something that it lacked has
     * come, or it is rough and what it needs is on its way for others. As nobody tells when that is
     * here, it is then looked at ever more seldom.
     */
    mapLate(camera: T.Camera) {
      if (!views || unfinished()) return false
      const told = views.others.get(camera)?.seen.told
      if (told && told.frame !== told.chosen) return false
      const last = maps.get(camera) ?? { at: -Infinity, tries: 0, rough: false }
      const came = !!told && behindOf(told)
      if (!came && !(told ? told.rough > 0 : last.rough)) return false
      const pause = told?.short ? 3 : soonest() * (came ? 1 : 2 ** Math.min(6, last.tries))
      if (frames - last.at < pause) return false
      if (told) Object.assign(told, { short: false, came: 0 })
      maps.set(camera, { at: frames, tries: came ? 0 : last.tries + 1, rough: false })
      return true
    },
    /**
     * Whether a mirror should be drawn again, because it was cut short or finer pieces have
     * come. Asked once a frame. Its picture stays while the eye rests. Whoever has just leapt
     * gets a better picture first.
     */
    mirrorsLate() {
      let short = false
      const waits = !!store?.waits()
      for (const [camera, { seen, used }] of views?.others ?? []) {
        if (frames - used > 200 || isMap(camera)) continue
        short ||= seen.told.short
        // What was drawn meanwhile may lack something, and its view is let go before all is there.
        owed ||= behindOf(seen.told) || (waits && frames - used < 2)
      }
      if (!short && !owed) return false
      if (unfinished()) return false
      // All windows in sight may show more together than the store has room for. Each then
      // brings back what another one pushed out, and that would go on for ever.
      if (!(soon.last.distanceTo(mirroredFrom) < metre)) {
        mirroredFrom.copy(soon.last)
        mirrorings = 0
      }
      if (mirrorings >= (short ? 8 : 3)) return false
      // While shapes are on their way there is always something finer, and to draw every mirror
      // in sight again takes longer than any short pause. So that waits until they are there.
      const pause = short ? 3 : waits ? 900 : store!.crowded() ? 120 : 30
      if (frames - mirroredAt < pause) return false
      owed = waits
      mirrorings++
      mirroredAt = frames
      for (const [camera, { seen }] of views!.others)
        if (!isMap(camera)) Object.assign(seen.told, { short: false, came: 0 })
      return true
    },
    /**
     * This camera draws nothing any more. What its draws were stays known, and the next camera of its
     * kind begins with that. So whoever draws one small picture while nobody looks and says this spares
     * the visitor the longest one, in which all draws are made for the first time.
     */
    ended(camera: T.Camera) {
      if (views?.others.has(camera)) letGo(camera)
    },
    // Draw the scene with one finish for everything.
    override(camera: T.Camera, material: T.Material) {
      const { overrideMaterial, background } = scene
      const { autoClear } = renderer
      const others = scene.children
      try {
        for (const { mesh } of shown) mesh.visible = false
        scene.overrideMaterial = material
        renderer.render(scene, camera)
        renderer.autoClear = false
        // Three clears the picture for a colour behind the scene, whatever autoClear says.
        scene.background = null
        const kinds = new Map<string, Group[]>()
        for (const group of shown) {
          const { mesh, sheet } = group
          const key = material.uuid + several(mesh) + (sheet ? nameOf(sheet.layout) : '')
          kinds.set(key, [...(kinds.get(key) ?? []), group])
        }
        for (const [key, some] of kinds) {
          joined.prepare(camera, undefined, false)
          scene.children = some.map(({ mesh }) => mesh)
          const [{ mesh, sheet }] = some
          scene.overrideMaterial =
            overrides.get(key) ??
            finishFrom(material, table, several(mesh), undefined, undefined, sheet?.layout)
          overrides.set(key, scene.overrideMaterial)
          renderer.render(scene, camera)
        }
      } finally {
        scene.children = others
        scene.background = background
        renderer.autoClear = autoClear
        scene.overrideMaterial = overrideMaterial
        joined.done()
      }
    },
    /** Whether this mesh stands for many joined ones. */
    draws: (mesh: T.Object3D) => joint.has(mesh) || mesh === player || mesh === opener,
    done() {
      if (chosen) ongoing.delete(chosen)
      chosen = undefined
      player.visible = opener.visible = false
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
