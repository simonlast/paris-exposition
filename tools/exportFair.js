import * as T from 'three'
import { assembled, mean, drawn, painted, solid } from './exportBounce.js'
import { insidePomone } from '../src/places/pomone/pomone'
import { grownTrees } from '../src/plants/foliage'
import { crownGeometry, leafShape, speciesOf } from '../src/plants/crownNumbers'
import { droopOf } from '../src/plants/treeCrown'
import { crownGrowth } from '../src/plants/neighbours'

// The fair for tools/light/tracer: every shape once, with the places where it stands. Trees carry
// each leaf as grown. The tracer bends them as the page does, and leaves out what neighbours take.

/** Meshes that let the day through, which tools/exportBounce.js leaves out. */
function clear(scene) {
  const out = []
  scene.traverse((m) => {
    if (!m.isMesh || !m.visible || !m.geometry.attributes.position || m.userData.mirrorOnly) return
    const mat = Array.isArray(m.material) ? m.material[0] : m.material
    if (mat?.color && (mat.transparent || m.userData.sheer)) out.push([m, mat])
  })
  return out
}

const lists = { position: [], index: [], paint: [], uv: [], place: [], tint: [], growth: [], thick: [] }
const sizes = { position: 0, index: 0, paint: 0, uv: 0, place: 0, tint: 0, growth: 0, thick: 0 }
function put(name, list) {
  const at = sizes[name]
  lists[name].push(list)
  sizes[name] += list.length
  return at
}

function kindOf(m, mat, colour) {
  if (/^(Paris houses|House fronts)$/.test(m.name)) return 'house'
  if (mat.userData.lamp) return 'lamp'
  if (mat.userData.glass) return 'leaded'
  if (m.userData.sheer || mat.userData.sheer || /parasol/.test(m.geometry.name)) return 'cloth'
  const [r, g, b] = colour
  if (mat.side === T.DoubleSide && g > r * 1.05 && g > b * 1.2) return 'leaf'
  return mat.transparent ? 'clear' : 'solid'
}

// Pomone's shell is drawn without its inner faces, and its windows are solid seen from outside. Each of
// these pieces loses faces of its own.
const alone = ([m, mat]) => [
  [m, mat],
  ...[...(m.userData.hollow ?? [])].flatMap((hollow, c) => (hollow ? [[m, mat, c]] : [])),
]

export async function exportFair() {
  const scene = await assembled()
  const shapes = [],
    materials = [],
    parts = [],
    known = new Map(),
    papers = new Map()
  const local = new T.Matrix4(),
    world = new T.Matrix4(),
    p = new T.Vector3(),
    heart = new T.Vector3(),
    tint = new T.Color()
  for (const [m, mat, only] of [...solid(scene), ...clear(scene)].flatMap(alone)) {
    // Trees come below, with all their leaves.
    if (m.name === 'Trees · mirror and shadow') continue
    // The page draws beds and hedges in full close by.
    const g = m.geometry
    const { position, uv, color } = g.attributes
    const vc = mat.vertexColors ? color : null
    const toned = vc && mat.userData.toned
    // Milk glass has a purple in `albedo` that takes the green of leaves out in the old bake.
    const milk = mat.userData.sheer && mat.userData.albedo
    const albedo = milk
      ? [0.46, 0.45, 0.43]
      : (mat.userData.albedo ?? painted[mat.name] ?? painted[mat.customProgramCacheKey()])
    const paper = mean(mat.map)
    const { shade: left, roots } = mat.userData
    const shade =
      typeof left === 'function' ? left(mat.map?.isDataTexture ? drawn(mat.map) : paper) : left
    const base = toned ? toned : (albedo ?? mat.color.toArray().map((c, j) => c * (shade ?? paper[j])))
    const key = g.uuid + (vc && !albedo ? mat.uuid : '') + (only ?? '')
    if (!known.has(key)) {
      let index = g.index
        ? Uint32Array.from(g.index.array)
        : Uint32Array.from({ length: position.count }, (_, i) => i)
      if (only >= 0) {
        m.getMatrixAt(only, local)
        index = index.filter((_, i) => {
          heart.set(0, 0, 0)
          for (let j = 0; j < 3; j++)
            heart.add(p.fromBufferAttribute(position, index[i - (i % 3) + j]).applyMatrix4(local))
          return !insidePomone(heart.divideScalar(3))
        })
      }
      const flat = new Float32Array(position.count * 3)
      for (let i = 0; i < position.count; i++) p.fromBufferAttribute(position, i).toArray(flat, 3 * i)
      const one = { name: g.name, corners: position.count, triangles: index.length / 3 }
      one.position = put('position', flat)
      one.index = put('index', index)
      if (vc && (toned || !albedo)) {
        const paint = new Uint8Array(position.count * 3)
        for (let i = 0; i < position.count; i++)
          for (let j = 0; j < 3; j++) {
            const v = toned ? vc.getX(i) : vc.getComponent(i, j) ** (roots ? 2 : 1)
            // Vertex colours reach a little over 1.
            paint[3 * i + j] = Math.round(Math.min(255, Math.max(0, v) * 200))
          }
        one.paint = put('paint', paint)
      }
      if (uv && mat.map) {
        const list = new Float32Array(uv.count * 2)
        for (let i = 0; i < uv.count; i++) list.set([uv.getX(i), uv.getY(i)], 2 * i)
        one.uv = put('uv', list)
      }
      known.set(key, shapes.length)
      shapes.push(one)
    }
    const src = mat.map?.image?.src || ''
    if (mat.map && !papers.has(mat.map)) papers.set(mat.map, papers.size)
    materials.push({
      mesh: m.name,
      name: mat.name || mat.customProgramCacheKey().slice(0, 60),
      kind: kindOf(m, mat, base),
      rough: mat.roughness ?? 1,
      metal: mat.metalness ?? 0,
      both: mat.side !== T.FrontSide,
      cut: mat.alphaTest,
      cover: paper[3],
      opacity: mat.opacity,
      map: mat.map ? papers.get(mat.map) : -1,
      src: src.slice(0, 200),
      plain: !mat.userData.shade && !albedo && mat.customProgramCacheKey().length < 30,
    })
    const n = m.isInstancedMesh ? m.count : 1
    const places = new Float32Array(12 * n),
      tints = new Float32Array(3 * n)
    let k = 0
    for (let c = 0; c < n; c++) {
      if (m.userData.open?.[c] || (only === undefined ? m.userData.hollow?.[c] : c !== only)) continue
      world.copy(m.matrixWorld)
      if (m.isInstancedMesh) {
        m.getMatrixAt(c, local)
        world.multiply(local)
      }
      const e = world.elements
      if (!world.determinant()) continue
      places.set([e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]], 12 * k)
      tint.setRGB(1, 1, 1)
      if (m.instanceColor && !albedo && !toned) m.getColorAt(c, tint)
      tints.set([base[0] * tint.r, base[1] * tint.g, base[2] * tint.b], 3 * k++)
    }
    if (k)
      parts.push({
        shape: known.get(key),
        material: materials.length - 1,
        many: k,
        place: put('place', places.slice(0, 12 * k)),
        tint: put('tint', tints.slice(0, 3 * k)),
      })
  }
  const trees = await crowns(scene)
  window.fair = Object.fromEntries(
    Object.entries(lists).map(([name, all]) => {
      const whole = new all[0].constructor(sizes[name])
      let at = 0
      for (const list of all) (whole.set(list, at), (at += list.length))
      all.length = 0
      return [name, whole]
    }),
  )
  return { shapes, materials, parts, trees }
}

async function crowns(scene) {
  const { trees: grown } = await grownTrees()
  put('growth', crownGrowth.value.userData.blocks)
  const out = []
  const forms = new Map()
  scene.traverse((m) => {
    if (m.userData.crown && !forms.has(+m.name.split(' ')[1]))
      forms.set(+m.name.split(' ')[1], m.userData.trees)
  })
  const woods = new Map()
  scene.traverse((m) => {
    const [, form] = /^Trees (\d+) · wood$/.exec(m.name) ?? []
    // The third level has all but the thinnest twigs.
    if (form !== undefined) woods.set(+form, [...(woods.get(+form) ?? []), m.geometry])
  })
  for (const [form, { image }] of forms) {
    const tree = grown[form]
    const shape = (g) => {
      const index = Uint32Array.from(g.index.array)
      const { position } = g.attributes
      const flat = new Float32Array(position.count * 3)
      for (let i = 0; i < position.count; i++)
        for (let j = 0; j < 3; j++) flat[3 * i + j] = position.getComponent(i, j)
      return {
        corners: position.count,
        triangles: index.length / 3,
        position: put('position', flat),
        index: put('index', index),
      }
    }
    const limbs = (g) => ({
      ...shape(g),
      // The root of the radius of each limb, for the twigs that go with their leaves.
      thick: put(
        'thick',
        Uint8Array.from(
          { length: g.attributes.position.count },
          (_, i) => g.attributes.leaf.array[4 * i + 1],
        ),
      ),
    })
    // The index of one mesh ends at 65536 corners, so a crown comes in several.
    const leaves = (kind, some, swell) => {
      const blade = leafShape(kind, speciesOf(form))
      // Some forms spread their leaves flatter than others (`droop` in src/plants/treeCrown.ts).
      for (let i = 2; i < blade.position.length; i += 3) blade.position[i] *= droopOf(form)
      const each = Math.floor(65535 / blade.rib.length)
      const list = []
      for (let at = 0; at < some; at += each) {
        const n = Math.min(each, some - at)
        const { buffer, byteOffset } = tree.leaves
        // Leaves by themselves have their own size, a share of them swells to make up for the rest.
        const rows = { leaves: new DataView(buffer, byteOffset + 20 * at, 20 * n), count: n }
        list.push(shape(crownGeometry(rows, n, blade, swell)))
      }
      return list
    }
    out.push({
      form,
      species: speciesOf(form),
      count: tree.count,
      radius: tree.radius,
      wood: limbs(woods.get(form)[2]),
      // From across a street its boughs are enough.
      boughs: limbs(woods.get(form)[6]),
      leaves: leaves('star', tree.count, 1),
      // Far off a tenth of the leaves, as large together.
      far: leaves('fan', Math.ceil(tree.count / 10), 10 ** 0.5),
      places: Array.from({ length: image.height }, (_, i) =>
        // Its matrix, share, habit, block of the sun, and block of what its neighbours leave of it.
        Array.from(image.data.subarray(24 * i, 24 * i + 20)),
      ),
    })
  }
  return out
}
