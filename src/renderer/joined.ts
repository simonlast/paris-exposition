import * as T from 'three'

// Every object that Three draws by itself costs a Mac 10 to 20 microseconds,
// however small it is. A piece of a joined object costs about one, and a million
// triangles about a thousand (tools/drawCost.mjs). So keep the parts of the fair
// as they were modelled, but draw all that share a finish at once: one set of
// vertices, one list of corners, and a table that says where each part stands.
// The frame then only chooses which pieces to draw. See ENGINE.md, "Joined
// drawing".

type Several = T.Mesh & Pick<T.InstancedMesh, 'instanceMatrix' | 'instanceColor' | 'count'>
// A part as modelled, or several versions of it for different distances.
export type Part = {
  mesh: Several
  shapes: T.BufferGeometry[]
  // The largest thing each version leaves out, in metres.
  cells?: readonly number[]
  matrix: ArrayLike<number>
  colour?: ArrayLike<number>
  // One number that each copy carries, by the name its finish knows.
  own?: { name: string; values: ArrayLike<number> }
  count: number
}
type Item = {
  mesh: Several
  // The part and what it hangs from. Any of them may be put away.
  chain: T.Object3D[]
  box: T.Box3
  from: number
  to: number
  // Of a part with versions: where each begins in the list of corners and how
  // long it is, what it leaves out, and the sphere round each copy.
  versions?: { starts: number[]; counts: number[]; cells: readonly number[]; spheres: Float32Array }
}
// What to draw, for the eye or a mirror, and for the sun.
type Choice = { counts: Int32Array; starts: Int32Array; copies: Int32Array; triangles: number }
type Group = {
  mesh: T.InstancedMesh
  items: Item[]
  boxes: T.Box3[]
  // The full version of each piece.
  counts: Int32Array
  starts: Int32Array
  copies: Int32Array
  colour: Choice
  shadow: Choice
}
export type Hidden = (box: T.Box3, mesh: T.Mesh) => boolean | undefined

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
// Parts that travel, or change their geometry with distance.
const changing = new WeakSet<T.Object3D>()
export const changesShape = (mesh: T.Object3D) => void changing.add(mesh)

const width = 1024
const lookup = `
  uniform highp sampler2D joinedTable;
  attribute float joinedFirst;
  mat4 joinedMatrix;
  vec3 joinedColor;
  float joinedOwn;
  vec4 joinedRow(int i){ return texelFetch(joinedTable,ivec2(i&${width - 1},i>>10),0); }
  void joinedPlace(){
    int piece=int(joinedFirst)+gl_DrawID;
    int at=int(joinedRow(piece>>2)[piece&3])+4*gl_InstanceID;
    vec4 a=joinedRow(at),b=joinedRow(at+1),c=joinedRow(at+2);
    joinedMatrix=mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);
    vec4 last=joinedRow(at+3);
    joinedColor=last.rgb;
    joinedOwn=last.a;
  }
  #define instanceMatrix joinedMatrix
  #define instanceColor joinedColor
`
type Table = { value: T.Texture | null }
function placed(shader: { vertexShader: string; uniforms: object }, table: Table, own?: string) {
  Object.assign(shader.uniforms, { joinedTable: table })
  if (own) {
    const declared = new RegExp(`(?:attribute|in)\\s+float\\s+${own}\\s*;`)
    if (!declared.test(shader.vertexShader)) throw Error('No attribute ' + own)
    shader.vertexShader = `#define ${own} joinedOwn\n` + shader.vertexShader.replace(declared, '')
  }
  shader.vertexShader =
    lookup + shader.vertexShader.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, '$&\n joinedPlace();')
}

// The same finish, reading places from the table. It follows whatever happens to
// the original, which other meshes may still use.
function finishFrom(material: T.Material, table: Table, own?: string) {
  const joined = Object.create(material) as T.Material
  const { id, uuid } = new T.Material()
  Object.defineProperties(joined, {
    id: { value: id },
    uuid: { value: uuid },
    extensions: { value: { multiDraw: true } },
  })
  joined.customProgramCacheKey = () => material.customProgramCacheKey() + '-joined' + (own ?? '')
  joined.onBeforeCompile = (shader, renderer) => {
    material.onBeforeCompile(shader, renderer)
    placed(shader, table, own)
  }
  return joined
}

function eligible(mesh: T.Object3D): mesh is Several {
  if (!(mesh instanceof T.Mesh) || !several(mesh) || mesh.children.length) return false
  const { material: m, geometry: g } = mesh
  if (Array.isArray(m) || !(m instanceof T.MeshStandardMaterial)) return false
  if (m.transparent || m.alphaTest > 0 || m.alphaToCoverage || m.alphaHash || !m.visible) return false
  if (!mesh.count || !mesh.frustumCulled || changing.has(mesh) || mesh.customDepthMaterial) return false
  if (mesh.instanceMatrix.usage !== T.StaticDrawUsage || !mesh.matrixWorld.equals(identity)) return false
  const hooks = [mesh.onBeforeRender, mesh.onAfterRender, mesh.onBeforeShadow, mesh.onAfterShadow]
  if (!hooks.every((h) => trims.has(h) || Object.values(plainHooks).includes(h))) return false
  if (g instanceof T.InstancedBufferGeometry || !g.attributes.position) return false
  const numbers = Object.values(g.attributes)
  if (numbers.filter((a) => a instanceof T.InstancedBufferAttribute).length > 1) return false
  return numbers.every(
    (a) =>
      a instanceof T.BufferAttribute &&
      a.usage === T.StaticDrawUsage &&
      (!(a instanceof T.InstancedBufferAttribute) || (a.itemSize === 1 && a.meshPerAttribute === 1)),
  )
}
// What each copy of a mesh carries, as plain numbers.
function numbers(a: T.BufferAttribute, count: number) {
  const { itemSize: n } = a
  return Float32Array.from({ length: count * n }, (_, i) => a.getComponent(Math.floor(i / n), i % n))
}
function carried(mesh: Several): Part {
  const { geometry, count, instanceMatrix, instanceColor } = mesh
  const [found] = Object.entries(geometry.attributes).filter(
    ([, a]) => a instanceof T.InstancedBufferAttribute,
  )
  return {
    mesh,
    shapes: [geometry],
    matrix: instanceMatrix.array,
    colour: instanceColor ? numbers(instanceColor, count) : undefined,
    own: found && { name: found[0], values: numbers(found[1] as T.BufferAttribute, count) },
    count,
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
  round = new T.Box3()
function copyBox(shape: T.Box3, array: ArrayLike<number>, i: number) {
  return shape.clone().applyMatrix4(e.fromArray(array, i * 16))
}

// Divide the copies of a part into pieces that are chosen together. A larger part
// is a piece by itself. Small ones go in runs of neighbours.
function runs({ shapes, cells, matrix, count }: Part, triangles: number) {
  const [g] = shapes
  if (!g.boundingBox) g.computeBoundingBox()
  const copies = Array.from({ length: count }, (_, i) => ({
    i,
    box: copyBox(g.boundingBox!, matrix, i),
  }))
    // A copy without a size is not there.
    .filter(({ i }) => matrix[i * 16 + 15])
  const most = cells || triangles >= 200 ? 1 : 16
  const cell = ({ box }: (typeof copies)[0]) =>
    Math.floor(box.min.x / 8) * 4096 + Math.floor(box.min.z / 8)
  if (most > 1) copies.sort((a, b) => cell(a) - cell(b) || a.i - b.i)
  const list: { copies: number[]; box: T.Box3 }[] = []
  const size = new T.Vector3()
  let last: (typeof list)[0] | undefined
  for (const { i, box } of copies) {
    if (last && last.copies.length < most) {
      const both = last.box.clone().union(box)
      if (both.getSize(size).length() < 14) {
        last.box = both
        last.copies.push(i)
        continue
      }
    }
    list.push((last = { copies: [i], box }))
  }
  return list
}

type Place = { start: number; count: number; vertices: number; base: number }
function join(members: Part[]) {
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
  let vertices = 0,
    corners = 0
  for (const g of members.flatMap((m) => m.shapes)) {
    if (shapes.has(g)) continue
    const alike = byPosition.get(g.attributes.position) ?? []
    byPosition.set(g.attributes.position, alike)
    const twin = alike.find(([other]) => same(g, other))
    if (twin) {
      shapes.set(g, twin[1])
      continue
    }
    const size = g.attributes.position.count
    const whole = (g.index ?? g.attributes.position).count
    const from = Math.max(0, g.drawRange.start),
      count = Math.min(whole, g.drawRange.start + g.drawRange.count) - from
    const place = { start: corners, count, vertices: size, base: vertices }
    shapes.set(g, place)
    alike.push([g, place])
    known.push([g, place])
    vertices += size
    corners += count
  }
  const geometry = new T.BufferGeometry()
  for (const name of names) {
    const a = first.attributes[name]
    const type = a.array.constructor as Float32ArrayConstructor
    // Three short numbers take the room of four. Cards read them faster so.
    const size = type.BYTES_PER_ELEMENT < 4 && a.itemSize === 3 ? 4 : a.itemSize
    const data = new type(vertices * size)
    for (const [g, { base, vertices: n }] of known) {
      const { array } = g.attributes[name]
      if (size === a.itemSize) data.set(array.subarray(0, n * size), base * size)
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
    for (let i = 0; i < count; i++)
      index[start + i] = base + (g.index ? g.index.array[from + i] : from + i)
  }
  geometry.setIndex(new T.BufferAttribute(index, 1))
  // Three binds everything for a draw of nothing. The pieces follow.
  geometry.setDrawRange(0, 0)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1e5)
  return { geometry, shapes }
}

const joins = new WeakMap<T.Scene, ReturnType<typeof joinParts>>()
export const joinedIn = (scene: T.Scene) => joins.get(scene)

export function joinParts(renderer: T.WebGLRenderer, scene: T.Scene) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const multi = gl.getExtension('WEBGL_multi_draw')
  const groups: Group[] = []
  const table = { value: null as T.Texture | null }
  const sets = new Map<string, Part[]>()
  const add = (part: Part) => {
    const { mesh, shapes } = part
    const { attributes } = shapes[0]
    const key = [
      (mesh.material as T.Material).uuid,
      mesh.castShadow,
      mesh.receiveShadow,
      mesh.renderOrder,
      !!part.colour,
      part.own?.name,
      ...vertexNames(shapes[0]).map((k) => k + kind(attributes[k])),
    ].join()
    const set = sets.get(key)
    if (set) set.push(part)
    else sets.set(key, [part])
  }
  if (multi)
    scene.traverse((mesh) => {
      if (versioned(mesh)) mesh.takeParts().forEach(add)
      else if (eligible(mesh)) add(carried(mesh))
    })
  const depth = new T.MeshDepthMaterial()
  Object.assign(depth, { extensions: { multiDraw: true } })
  depth.customProgramCacheKey = () => 'joined'
  depth.onBeforeCompile = (shader) => placed(shader, table)

  const rows: number[] = []
  const pieces: { base: number }[] = []
  for (const members of sets.values()) {
    if (members.length < 2 && !members[0].cells) continue
    const { geometry, shapes } = join(members)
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
      for (const run of runs(part, count / 3)) {
        pieces.push({ base: rows.length / 4 })
        for (const i of run.copies) {
          for (let k = 0; k < 3; k++)
            rows.push(
              matrix[i * 16 + k],
              matrix[i * 16 + 4 + k],
              matrix[i * 16 + 8 + k],
              matrix[i * 16 + 12 + k],
            )
          // DELZA's shade is a list that runs on with the number of the corner.
          const number = (own?.values[i] ?? 0) - (own?.name === 'lightOffset' ? base : 0)
          if (colour) rows.push(colour[i * 3], colour[i * 3 + 1], colour[i * 3 + 2], number)
          else rows.push(1, 1, 1, number)
        }
        if (cells) {
          const [g] = part.shapes
          if (!g.boundingSphere) g.computeBoundingSphere()
          ball.copy(g.boundingSphere!).applyMatrix4(e.fromArray(matrix, run.copies[0] * 16))
          spheres.push(...ball.center.toArray(), ball.radius)
        }
        box.union(run.box.expandByScalar(0.005))
        boxes.push(run.box)
        counts.push(count)
        starts.push(start * 4)
        copies.push(run.copies.length)
      }
      const chain: T.Object3D[] = []
      for (let o: T.Object3D | null = mesh; o && o !== scene; o = o.parent) chain.push(o)
      items.push({
        mesh,
        chain,
        box,
        from,
        to: boxes.length,
        versions: cells && {
          starts: whole.map((w) => w.start * 4),
          counts: whole.map((w) => w.count),
          cells,
          spheres: Float32Array.from(spheres),
        },
      })
    }
    const [{ mesh: model }] = members
    const material = model.material as T.Material
    const own = members[0].own?.name
    const finish = finishFrom(material, table, own)
    geometry.setAttribute(
      'joinedFirst',
      // One number for all the copies there will ever be.
      new T.InstancedBufferAttribute(new Float32Array([firstPiece]), 1, false, 1 << 30),
    )
    const mesh = new T.InstancedMesh(geometry, finish, 1)
    if (members[0].colour)
      mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array([1, 1, 1]), 3)
    mesh.name = 'joined ' + (material.name || material.customProgramCacheKey().slice(-40))
    mesh.castShadow = model.castShadow
    mesh.receiveShadow = model.receiveShadow
    mesh.renderOrder = model.renderOrder
    mesh.frustumCulled = false
    mesh.matrixAutoUpdate = false
    mesh.layers.enableAll()
    mesh.customDepthMaterial = depth
    const choice = () => ({
      counts: new Int32Array(counts.length),
      starts: Int32Array.from(starts),
      copies: Int32Array.from(copies),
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
    const draw = ({ counts, starts, copies, triangles }: Choice) => {
      if (!triangles) return
      multi!.multiDrawElementsInstancedWEBGL(
        gl.TRIANGLES,
        counts,
        0,
        gl.UNSIGNED_INT,
        starts,
        0,
        copies,
        0,
        counts.length,
      )
      renderer.info.render.calls++
      renderer.info.render.triangles += triangles
    }
    mesh.onBeforeRender = (_renderer, _scene, camera) => {
      if (camera !== chosen) choose(group, group.colour, camera, look(camera))
    }
    mesh.onAfterRender = () => draw(group.colour)
    mesh.onBeforeShadow = (_renderer, _object, eye, sun, _geometry, material) => {
      ;(material as T.MeshDepthMaterial).map = null
      // Three reads the layers of the sun's own camera, if it has any.
      choose(group, group.shadow, sun.layers.mask & ~1 ? sun : eye, look(sun))
    }
    mesh.onAfterShadow = () => draw(group.shadow)
    for (const member of members) member.mesh.removeFromParent()
    scene.add(mesh)
    mesh.updateMatrixWorld(true)
  }

  if (groups.length) {
    const head = Math.ceil(pieces.length / 4)
    const height = Math.ceil((head + rows.length / 4) / width)
    const data = new Float32Array(width * height * 4)
    pieces.forEach(({ base }, i) => (data[i] = head + base))
    data.set(rows, head * 4)
    const texture = new T.DataTexture(data, width, height, T.RGBAFormat, T.FloatType)
    texture.needsUpdate = true
    table.value = texture
  }

  const frustum = new T.Frustum(),
    clip = new T.Matrix4()
  function look(camera: T.Camera) {
    clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    return frustum.setFromProjectionMatrix(clip, camera.coordinateSystem, camera.reversedDepth)
  }
  function choose(group: Group, to: Choice, eye: T.Camera, view: T.Frustum, hidden?: Hidden) {
    const { items, boxes, counts, copies } = group
    const focal = (eye.projectionMatrix.elements[5] * viewHeight) / 2
    const at = eye.matrixWorld.elements
    to.counts.fill(0)
    to.triangles = 0
    for (const { mesh, chain, box, from, to: end, versions } of items) {
      if (!mesh.layers.test(eye.layers) || !view.intersectsBox(box)) continue
      if (!chain.every((o) => o.visible) || hidden?.(box, mesh)) continue
      if (versions) {
        const { spheres, cells } = versions
        for (let i = from, k = 0; i < end; i++, k += 4) {
          ball.center.set(spheres[k], spheres[k + 1], spheres[k + 2])
          ball.radius = spheres[k + 3]
          if (!view.intersectsSphere(ball)) continue
          const d = Math.hypot(spheres[k] - at[12], spheres[k + 1] - at[13], spheres[k + 2] - at[14])
          const away = d - ball.radius
          // A whole pot or bulb under a pixel and a half across has nothing to show.
          if (ball.radius * focal < 0.75 * away || hidden?.(ball.getBoundingBox(round), mesh)) continue
          // A dropped feature may span nine tenths of a pixel.
          let v = cells.length - 1
          while (v && away <= (cells[v] * 0.5 * focal) / 0.9) v--
          to.starts[i] = versions.starts[v]
          to.counts[i] = versions.counts[v]
          to.triangles += versions.counts[v] / 3
        }
        continue
      }
      const one = end - from === 1
      for (let i = from; i < end; i++) {
        if (!one && (!view.intersectsBox(boxes[i]) || hidden?.(boxes[i], mesh))) continue
        to.counts[i] = counts[i]
        to.triangles += (counts[i] / 3) * copies[i]
      }
    }
  }
  // The camera that the present choice was made for.
  let chosen: T.Camera | undefined
  const overrides = new Map<T.Material, T.Material>()
  const joined = {
    groups,
    // Choose for a whole pass. Without a shadow to refresh, what shows nothing
    // leaves the pass altogether.
    prepare(camera: T.Camera, hidden: Hidden | undefined, casting: boolean) {
      const view = look(camera)
      for (const group of groups) {
        choose(group, group.colour, camera, view, hidden)
        group.mesh.visible = casting || group.colour.triangles > 0
      }
      chosen = camera
    },
    // Draw the scene with one finish for everything.
    override(camera: T.Camera, material: T.Material) {
      const { overrideMaterial } = scene
      const { autoClear } = renderer
      const others = scene.children
      try {
        for (const { mesh } of groups) mesh.visible = false
        scene.overrideMaterial = material
        renderer.render(scene, camera)
        joined.prepare(camera, undefined, false)
        scene.children = groups.map(({ mesh }) => mesh)
        scene.overrideMaterial = overrides.get(material) ?? finishFrom(material, table)
        overrides.set(material, scene.overrideMaterial)
        renderer.autoClear = false
        renderer.render(scene, camera)
      } finally {
        scene.children = others
        renderer.autoClear = autoClear
        scene.overrideMaterial = overrideMaterial
        joined.done()
      }
    },
    done() {
      chosen = undefined
      for (const { mesh } of groups) mesh.visible = true
    },
  }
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
