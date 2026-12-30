import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { closeCity, leavesInGlass, roughPlants } from '../src/kit/kit.ts'
import { lampShadow } from '../src/places/bridge/bridgeLights.ts'
import { treeLight } from '../src/plants/treeLight.ts'
import { woodGeometry } from '../src/plants/treeMesh.ts'
import {
  bendsAtMost,
  bentPoint,
  crownGeometry,
  crownLevels,
  crownShare,
  distantCrown,
  habitOf,
  leafShape,
  speciesOf,
  treesPerForm,
} from '../src/plants/treeCrown.ts'
import { clusters, layered, leafArea } from '../src/plants/crownNumbers.ts'
import { seenInGlass } from '../src/renderer/glass.ts'
import { atOnce } from '../src/marquetry/turns.ts'
import { coverOf, growth, leafGrowth } from '../src/plants/neighbours.ts'
import { widen } from '../src/app/moved.ts'
import { everything, grown, plot } from './plants.mjs'

const sample = (x, z) => ({ x, z, height: 12, width: 1, angle: 1.18 })
const near = (scene) =>
  scene.children.filter((m) => m.layers.isEnabled(closeCity) && m.name.startsWith('Trees'))

const place = ({ leaves }, i) => [0, 2, 4].map((k) => leaves.getInt16(20 * i + k, true) / 2000)
const sky = ({ leaves }, i) => leaves.getUint8(20 * i + 11) / 255

test('Grown trees · connected wood tapers towards leaves that all have a branch', () => {
  assert.equal(grown.length, 31)
  for (const [form, tree] of grown.entries()) {
    // A visitor walks beneath a crown without touching it. The cedar hangs over
    // its lawn and the small evergreens start near the ground.
    const lowest = [
      2.2, 2.2, 2.2, 2.2, 2.2, 1, 0, 0.2, 0.9, 4, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2,
      4.5, 4.5, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2, 2.2,
    ][form]
    const { nodes, count, top } = tree
    const n = nodes.length / 6
    const at = Array.from({ length: n }, (_, i) => new T.Vector3().fromArray(nodes, 6 * i))
    for (let i = 1; i < n; i++) {
      const parent = nodes[6 * i + 5]
      assert.ok(parent >= 0 && parent < i, 'Detached limb')
      assert.ok(at[i].distanceTo(at[parent]) < 0.9)
      assert.ok(nodes[6 * i + 3] <= nodes[6 * parent + 3] + 0.001, 'Limb thicker than its parent')
    }
    assert.ok(count > (form < 7 ? 12000 : 6500) && Math.abs(top - 12.9) < 0.01)
    const light = []
    for (let i = 0; i < count; i++) {
      const y = place(tree, i)[1]
      assert.ok(y > lowest && y < (form === 15 ? 13.2 : 12.95))
      light.push(sky(tree, i))
    }
    for (let i = 0; i < count; i += 40) {
      const p = new T.Vector3(...place(tree, i))
      assert.ok(
        at.some((q) => q.distanceTo(p) < 0.8),
        'Floating leaf',
      )
    }
    // The inside is much darker than the skin.
    light.sort((a, b) => a - b)
    assert.ok(light.at(-700) - light[700] > 0.3)
  }
})

test('The first leaves of a tree cover its whole crown, so a distant tree keeps its outline', () => {
  for (const tree of grown) {
    const extent = (n) => {
      const box = new T.Box3()
      for (let i = 0; i < n; i++) box.expandByPoint(new T.Vector3(...place(tree, i)))
      return box.getSize(new T.Vector3())
    }
    const whole = extent(tree.count),
      few = extent(Math.round(tree.count * crownShare(150)))
    for (const k of ['x', 'y', 'z'])
      assert.ok(few[k] > 0.85 * whole[k], k + ' ' + few[k] + ' of ' + whole[k])
  }
})

test('Clusters hold every leaf of a tree once, and lie close together', () => {
  for (const tree of grown) {
    const { order, balls, many } = clusters(tree)
    assert.equal(new Set(order).size, tree.count)
    assert.ok(order.length - tree.count < 16 && many < 2048)
    const reach = Array.from({ length: many }, (_, b) => balls[4 * b + 3]).sort((a, b) => a - b)
    // Half a metre of that is the length of a leaf.
    assert.ok(
      reach[many >> 1] < Math.max(1.1, 0.18 * tree.radius),
      'half of them reach ' + reach[many >> 1],
    )
  }
})

test('Of a tree far off each layer holds the next leaves by rank, in bunches that lie close', () => {
  for (const tree of grown) {
    const { layers, far } = layered(tree)
    assert.equal(layers.at(-1), Math.floor(tree.count / 16))
    let from = 0
    for (const end of layers) {
      const own = [...far.subarray(16 * from, 16 * end)].sort((a, b) => a - b)
      assert.ok(own.every((leaf, k) => leaf === 16 * from + k))
      assert.ok(from < 32 || end <= 1.2 * from)
      from = end
    }
  }
})

test('Tree meshes stay inside their budgets, with unit normals and bounds that include wind', () => {
  for (const [form, tree] of grown.entries()) {
    const species = speciesOf(form)
    let from = 0
    for (const { to, blade, whole } of crownLevels) {
      const triangles =
        (tree.count * crownShare(from) * leafShape(blade, species, whole).index.length) / 3
      // The walk, the middle distance and the city. Leaves at arm's length
      // are listed one by one, below.
      // Every leaf is there, at its own size, for 70 m. Fewer and larger ones
      // melt into plates across a street.
      const limit =
        from < 12
          ? 240000
          : from < 20
            ? 112000
            : from < 50
              ? 112000
              : from < 85
                ? 64000
                : from < 150
                  ? 34000
                  : from < 210
                    ? 8000
                    : 5000
      // A leaf far off is two slivers. Many small leaves cost more than a few
      // large ones, which looked like a heap of plates.
      // Feathers and sprigs have twice the leaflets, and few trees carry them.
      // A leaflet of a chestnut takes three triangles near by, or its end looks
      // cut off, and the leaf has a stalk. From 12 to 20 m each leaflet still has
      // both its halves, for the few trees that stand so near.
      assert.ok(
        triangles <=
          limit *
            (species
              ? 3
              : blade === 'pair'
                ? 1
                : blade === 'chip' || blade === 'hand'
                  ? 1.5
                  : whole
                    ? 4
                    : blade === 'star'
                      ? 3
                      : 2),
        form + ' at ' + from + ' m ' + triangles,
      )
      from = to
    }
    const p = new T.Vector3()
    const { geometry } = distantCrown(tree, form)
    assert.ok(geometry.index.count / 3 <= 600)
    for (const g of [geometry, crownGeometry(tree, 500, leafShape('chip', species))])
      for (let i = 0; i < g.attributes.position.count; i += 7) {
        assert.ok(Math.abs(p.fromBufferAttribute(g.attributes.normal, i).length() - 1) < 0.03)
        assert.ok(g.boundingBox.containsPoint(p.fromBufferAttribute(g.attributes.position, i)))
      }
  }
  for (const [least, coarse, limit] of [
    [0.0125, false, 56000],
    [0.024, false, 26000],
    [0.055, true, 1500],
  ])
    for (const tree of grown) {
      const g = woodGeometry(tree, least, coarse)
      assert.ok(g.index.count / 3 <= limit, least + ' ' + g.index.count / 3)
      // Faces point out of the limb.
      const face = new T.Triangle(),
        n = new T.Vector3(),
        m = new T.Vector3()
      let inverted = 0
      for (let i = 0; i < g.index.count; i += 3) {
        const ids = [0, 1, 2].map((j) => g.index.getX(i + j))
        face.setFromAttributeAndIndices(g.attributes.position, ...ids)
        n.set(0, 0, 0)
        for (const id of ids) n.add(m.fromBufferAttribute(g.attributes.normal, id))
        if (face.getNormal(m).dot(n) < 0) inverted++
      }
      assert.ok(inverted < g.index.count / 3 / 100, 'Inverted bark ' + inverted)
    }
})

// The bunches of leaves a mesh draws: tree, bunch and whether it is a cluster.
const drawn = (mesh) =>
  mesh.count ? [...mesh.geometry.attributes.bunchAt.array.subarray(0, mesh.count)] : []

test('Every leaf is drawn once at any distance, and the share of leaves never jumps', () => {
  const { scene, advance } = plot([sample(0, 0)])
  const levels = () => near(scene).filter((m) => m.count && m.userData.trees)
  const whole = Math.ceil(grown[0].count / 16)
  let last = 1
  for (let d = 0; d < 400; d += 0.5) {
    advance(0, new T.Vector3(d, 1.62, 0), everything)
    const share = levels()[0].userData.trees.image.data[16]
    assert.ok(share <= last && last - share < 0.1, 'at ' + d)
    const all = levels().flatMap(drawn)
    assert.equal(new Set(all).size, all.length, 'twice at ' + d)
    // Close by as clusters, and further off as many as the share asks for.
    assert.ok(
      share < 1 ? all.every((v) => !(v & 2048)) : all.length === whole && all.every((v) => v & 2048),
      'at ' + d,
    )
    assert.ok(16 * (all.length + 1) >= share * grown[0].count, 'at ' + d)
    last = share
  }
  const shapes = () => levels().map((m) => m.name.split(' ').at(-1))
  advance(0, new T.Vector3(8, 1.62, 0), everything)
  assert.ok(shapes().includes('star'))
  // The far side of the same crown is drawn with simpler leaves.
  assert.ok(shapes().length > 1)
  advance(0, new T.Vector3(200, 1.62, 0), everything)
  assert.deepEqual(shapes(), ['pair'])
})

test('Leaves within reach of the eye are listed for full detail, and no others', () => {
  const { scene, advance } = plot([sample(3, 9)])
  const fine = () => scene.children.find((m) => m.name === 'Trees 0 · fine')
  advance(0, new T.Vector3(3, 1.62, 40), everything)
  assert.equal(fine().visible, false)
  advance(0, new T.Vector3(5.5, 6, 9), everything)
  const { count, userData } = fine()
  assert.ok(count > 200 && count <= 1800, 'count ' + count)
  // The crown knows the same eye and reach, so each leaf is drawn once.
  const crown = scene.children.find((m) => m.count && /star/.test(m.name))
  const reach = crown.userData.trees.image.data.slice(20, 24)
  assert.deepEqual([...reach.slice(0, 3)], [5.5, 6, 9])
  assert.ok(reach[3] > 1 && reach[3] <= 5)
  assert.ok(userData.customFinish)
  advance(0, new T.Vector3(3, 1.62, 40), everything)
  assert.equal(fine().visible, false)
})

test('A slender tree close by keeps its leaves', () => {
  const { scene, advance } = plot([{ ...sample(3, 9), height: 8, width: 0.4 }])
  advance(0, new T.Vector3(3, 1.8, 12.6), everything)
  const { count } = scene.children.find((m) => m.name === 'Trees 28 · fine')
  const crown = scene.children.find((m) => m.count && /star/.test(m.name))
  const row = crown.userData.trees.image.data
  const stands = new T.Matrix4().fromArray(row),
    eye = new T.Vector3().fromArray(row, 20)
  // The crown leaves out all within reach, so all of those have to be on the list.
  let within = 0
  for (let i = 0; i < grown[28].count; i++)
    if (new T.Vector3(...place(grown[28], i)).applyMatrix4(stands).distanceTo(eye) < row[23]) within++
  assert.ok(count > 0.9 * within, `${count} listed of ${within}`)
})

test('Of the leaves within reach only those in the picture are listed', () => {
  const { scene, advance } = plot([sample(3, 9)])
  const fine = () => scene.children.find((m) => m.name === 'Trees 0 · fine')
  const at = new T.Vector3(5.5, 6, 9)
  // Two half spaces that meet at the eye hold every leaf between them.
  const half = (side) => {
    const wide = everything.clone()
    wide.planes[0].set(new T.Vector3(side, 0, 0), -side * at.x)
    return wide
  }
  advance(0, at, everything)
  const all = fine().count
  const sides = [1, -1].map((side) => {
    advance(0, at, half(side))
    return fine().count
  })
  assert.ok(Math.max(...sides) < all, sides + ' of ' + all)
  assert.ok(sides[0] + sides[1] >= all, 'none is lost')
})

test('Each bunch of leaves tells a ball that it stays in, however its tree bends', () => {
  // As three.js asks before each draw.
  const ballsOf = (mesh) => {
    let told
    const gl = { getExtension: () => ({ stays: (balls) => (told = balls) }) }
    mesh.onBeforeRender({ getContext: () => gl })
    return told
  }
  const trees = [sample(3, 9), sample(-6, 4), { ...sample(9, -5), height: 8, width: 0.6 }]
  const { scene, advance } = plot(trees)
  const { order } = clusters(grown[0])
  const { far: outer } = layered(grown[0])
  const leaf = new T.Vector3(),
    stands = new T.Matrix4()
  // Neighbours take some leaves away, and a ball leaves those out.
  let blocks
  const shared = (rows) => {
    const tree = { ...grown[0], cover: coverOf(grown[0], leafArea[speciesOf(0)]) }
    const stand = (_, i) => ({ matrix: new T.Matrix4().fromArray(rows, 24 * i), tree })
    return atOnce(growth(trees.map(stand))).blocks
  }
  // At once with room to spare, and again when the balls have been made as small as they can be.
  const wide = []
  for (const [i, far] of [8, 25, 45, 100, 200, 400, 8, 25, 45, 100, 200, 400, 60].entries()) {
    const measured = i > 5 && far !== 60
    for (let k = 0; k < (measured ? 20 : 1); k++) advance(0, new T.Vector3(3 + far, 1.62, 6), everything)
    let bunches = 0,
      reaches = 0
    for (const mesh of scene.children) {
      const list = mesh.geometry?.getAttribute('bunchAt')?.array
      if (!mesh.count || !mesh.visible || !list || /fine/.test(mesh.name)) continue
      const balls = ballsOf(mesh),
        rows = mesh.userData.trees.image.data
      const shape = mesh.geometry.getAttribute('position')
      blocks ??= shared(rows)
      const reach = Math.max(
        ...Array.from({ length: shape.count }, (_, i) => leaf.fromBufferAttribute(shape, i).length()),
      )
      for (let b = 0; b < mesh.count; b += 7) {
        const [tree, part, cluster] = [list[b] >> 12, list[b] & 2047, list[b] & 2048]
        const [share, habit, , block] = rows.slice(24 * tree + 16)
        stands.fromArray(rows, 24 * tree)
        const at = 4 * (balls.at[list[b] >> 11] + part)
        const [x, y, z, r] = balls.at.slice(at, at + 4)
        for (let k = 0; k < 16; k++) {
          const i = (cluster ? order : outer)[16 * part + k]
          const size = (grown[0].leaves.getUint16(20 * i + 6, true) / 10000) * share ** -0.46
          leaf.fromArray(place(grown[0], i))
          if (!leafGrowth(blocks, block, grown[0].radius, ...leaf)) continue
          bentPoint(leaf, habit).applyMatrix4(stands)
          const out = leaf.distanceTo(new T.Vector3(x, y, z)) + reach * size * stands.getMaxScaleOnAxis()
          assert.ok(out < r, `${far} m, ${mesh.name}: ${out} of ${r}`)
        }
        bunches++
        reaches += r
      }
    }
    assert.ok(bunches > 4, bunches + ' bunches')
    wide.push(reaches / bunches)
    if (measured && far <= 100)
      assert.ok(wide[i] < 0.7 * wide[i - 6], `${far} m: ${wide[i]} of ${wide[i - 6]}`)
  }
})

test('Balls are sent once, and one who rests loses none', () => {
  let balls
  const gl = { getExtension: () => ({ stays: (told) => (balls = told) }) }
  const { scene, advance } = plot([sample(3, 9), sample(60, 4), sample(-150, -5)])
  const at = (x) => advance(0, new T.Vector3(x, 1.62, 6), everything)
  const changed = () => {
    scene.children.find((m) => m.count && /pair/.test(m.name)).onBeforeRender({ getContext: () => gl })
    return balls.changed.splice(0).length
  }
  for (let k = 0; k < 40; k++) at(8 + (k % 2) / 100)
  assert.ok(changed() > 0)
  for (let k = 0; k < 200; k++) at(8)
  at(8.01)
  assert.equal(changed(), 0)
  // A walk out of the crowns and back gives their room back and takes it again.
  const room = balls.used
  for (let k = 0; k < 120; k++) at(900 + k)
  for (let k = 0; k < 40; k++) at(8 + (k % 2) / 100)
  assert.ok(changed() > 0)
  assert.ok(balls.used <= 1.5 * room, `${balls.used} of ${room}`)
})

test('Every tree bends its own way, except those fitted to a photograph or a wall', () => {
  const habits = Array.from({ length: 40 }, (_, i) =>
    habitOf(sample(6 * (i % 8), 6 * Math.floor(i / 8))),
  )
  assert.ok(habits.every((h) => h > 0 && h <= 1))
  assert.equal(new Set(habits.map((h) => h.toFixed(3))).size, 40)
  for (const fixed of [{ exact: true }, { garden: true }, { lean: 0.1 }, { wall: true }])
    assert.equal(habitOf({ ...sample(3, 9), ...fixed }), 0)
  // Leaves, wood and shadow of a tree must bend together.
  const { scene, advance } = plot([sample(3, 9)])
  advance(0, new T.Vector3(3, 1.62, 40), everything)
  const seen = scene.children.filter((m) => m.count && m.name.startsWith('Trees'))
  assert.ok(seen.length >= 3)
  for (const mesh of seen)
    assert.equal(
      mesh.geometry.attributes.stand?.getX(0) ?? mesh.userData.trees.image.data[17],
      Math.fround(habitOf(sample(3, 9))),
      mesh.name,
    )
})

test('Eye, mirrors and sun each see one version of the trees, and idle frames upload nothing', () => {
  const { scene, advance } = plot([sample(-40, 0), sample(0, 0), sample(40, 0)])
  const eye = new T.Vector3(0, 1.62, 200)
  advance(0, eye, everything)
  const casters = scene.children.filter((m) => m.castShadow)
  assert.ok(
    casters.length &&
      casters.every((m) => m.layers.isEnabled(lampShadow) && !m.layers.isEnabled(closeCity)),
  )
  assert.ok(scene.children.some((m) => m.layers.isEnabled(roughPlants)))
  assert.ok(casters.every((m) => !m.layers.isEnabled(0)))
  const leaves = near(scene).find((m) => m.count && m.userData.trees)
  const version = () => leaves.userData.trees.version + leaves.geometry.attributes.bunchAt.version
  const before = version()
  advance(1, eye, everything)
  advance(2, eye, everything)
  assert.equal(version(), before)
  advance(3, eye, everything, (box) => box.min.x < -20)
  assert.equal(new Set(drawn(leaves).map((v) => Math.floor(v / 4096))).size, 2)
  advance(4, eye, everything, () => true)
  assert.ok(near(scene).every((m) => !m.visible))
})

test('Glass mirrors the leaves that the visitor would see from there, and no rough stand-in', () => {
  const lens = new T.Layers()
  for (const layer of seenInGlass()) lens.enable(layer)
  const { scene, advance } = plot([sample(0, 0), sample(60, 0)])
  const trees = scene.children.filter((m) => m.name.startsWith('Trees'))
  const lists = (seen) =>
    trees
      .filter((m) => m.layers.test(seen) && m.visible && m.count && m.geometry.attributes.bunchAt)
      .map((m) => [m.name, [...m.geometry.attributes.bunchAt.array.slice(0, m.count)].sort()])
  const near = new T.Layers()
  near.set(closeCity)
  // Eight metres before the glass stands a tree, and the visitor's image is six behind it.
  const image = new T.Vector3(0, 1.62, 14),
    glass = { of: {}, coarser: 1 }
  advance(0, image, everything)
  const wanted = lists(near)
  assert.ok(wanted.length)
  advance(0, new T.Vector3(0, 1.62, 90), everything)
  assert.notDeepEqual(lists(near), wanted)
  advance(0, image, everything, undefined, false, glass)
  assert.deepEqual(lists(lens), wanted)
  // Each leaf of the stand-in is as long as an arm and more.
  assert.ok(trees.every((m) => !m.layers.isEnabled(roughPlants) || !m.layers.test(lens)))
  // The visitor's own come back.
  advance(0, image, everything)
  assert.deepEqual(lists(near), wanted)
})

test('A narrow mirror draws no more leaves than the eye it is for, even before that one has seen any', () => {
  const eye = new T.PerspectiveCamera(55, 1.5, 0.1, 500)
  const view = (fov) => {
    eye.fov = fov
    eye.updateProjectionMatrix()
    return new T.Frustum().setFromProjectionMatrix(eye.projectionMatrix)
  }
  const drawn = (fov) => {
    const { scene, advance } = plot([sample(0, -40)])
    const viewer = { place: new T.Vector3(), view: view(55) }
    const mirror = fov && { of: {}, coarser: 1, viewer }
    advance(0, new T.Vector3(0, 1.62, 0), view(fov ?? 55), undefined, false, mirror)
    return scene.children
      .filter((m) => m.name.startsWith('Trees') && m.visible && m.layers.isEnabled(leavesInGlass))
      .reduce((sum, { geometry: g, count }) => sum + g.index.count * count, 0)
  }
  const all = drawn()
  assert.ok(all > 0)
  assert.ok(drawn(12) <= all)
})

test('Trees that leave the view hand their place on, and the others stay where they are', () => {
  const trees = Array.from({ length: 12 }, (_, i) => sample(4 * i, 0))
  const { scene, advance } = plot(trees)
  const eye = new T.Vector3(20, 1.62, 45)
  const shown = () => {
    const at = new T.Matrix4()
    return scene.children
      .filter((m) => m.visible && m.count && /wood/.test(m.name))
      .flatMap((m) =>
        Array.from({ length: m.count }, (_, i) => {
          m.getMatrixAt(i, at)
          return Math.round(at.elements[12])
        }),
      )
      .sort((a, b) => a - b)
  }
  const only = (list) => (box) => !list.some((x) => Math.abs((box.min.x + box.max.x) / 2 - x) < 1.5)
  const all = trees.map((t) => Math.round(t.x))
  advance(0, eye, everything)
  assert.deepEqual(shown(), all)
  for (const list of [all.slice(3), all.slice(0, 5), [], all.slice(4, 9), all]) {
    advance(0, eye, everything, only(list))
    assert.deepEqual(shown(), list)
  }
})
test('Ground tiles cover every affected footprint, including dense crossings over cell boundaries', () => {
  const bank = new T.MeshStandardMaterial(),
    border = new T.MeshStandardMaterial()
  const trees = [
    { ...sample(-0.4, -1), height: 8 },
    { ...sample(4, 8), height: 8 },
  ]
  const pots = [-1, -0.1, 1, 2, 3].map((x) => ({ x, z: 0.5, radius: 0.36 }))
  treeLight(bank, border, trees, pots)
  assert.equal(bank.userData.trees, trees)
  const shader = { uniforms: {}, fragmentShader: T.ShaderLib.standard.fragmentShader }
  bank.onBeforeCompile(shader)
  const { width, data } = shader.uniforms.groveLight.value.image
  // Kerbs stand in the same shade as the gravel beside them.
  const kerb = { uniforms: {}, fragmentShader: T.ShaderLib.standard.fragmentShader }
  border.onBeforeCompile(kerb)
  assert.equal(kerb.uniforms.groveLight.value, shader.uniforms.groveLight.value)
  assert.ok(shader.fragmentShader.includes('reflectedLight.indirectDiffuse*=visibleSky'))
  for (let z = -14; z < 22; z += 0.5)
    for (let x = -15; x < 20; x += 0.5) {
      const id = 4 * (Math.floor((x + 768) / 8) + width * Math.floor((z + 384) / 8))
      const refs = data.slice(data[id] * 4, data[id] * 4 + data[id + 1])
      for (const site of [...trees, ...pots]) {
        if (Math.hypot(site.x - x, site.z - z) >= Math.max(2, (site.height ?? 0) * 1.18)) continue
        assert.ok(
          refs.some(
            (i) => Math.abs(data[i * 4] - site.x) < 0.001 && Math.abs(data[i * 4 + 1] - site.z) < 0.001,
          ),
        )
      }
    }
})

// Triangles of the stalk, which come last.
const stalk = (blade, species) =>
  blade === 'fine' ? (species ? 18 : 36) : blade === 'star' && !species ? 1 : 0

test('Every shape of a leaf turns its upper face to the sky', () => {
  for (const species of [0, 1, 2, 3])
    for (const blade of ['fine', 'star', 'fan', 'hand', 'chip', 'pair', 'plate']) {
      const { position: p, normal, index } = leafShape(blade, species)
      const blades = index.length - 3 * stalk(blade, species)
      for (let i = 0; i < blades; i += 3) {
        const [a, b, c] = index.slice(i, i + 3).map((k) => 3 * k)
        const [d, e, up] = [p, p, normal].map((v, k) =>
          [0, 1, 2].map((j) => (k < 2 ? v[[b, c][k] + j] - p[a + j] : v[a + j] + v[b + j] + v[c + j])),
        )
        const side = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]]
        assert.ok(
          side.reduce((sum, v, j) => sum + v * up[j], 0) > 0,
          blade + ' ' + species + ' triangle ' + i / 3,
        )
      }
    }
})

test('A leaf keeps its place on the twig in every shape', () => {
  for (const species of [0, 1, 2, 3]) {
    const middle = (blade) => {
      const { position: p, index } = leafShape(blade, species)
      let area = 0
      const at = [0, 0]
      for (let i = 0; i < index.length - 3 * stalk(blade, species); i += 3) {
        const [a, b, c] = index.slice(i, i + 3).map((k) => 3 * k)
        const [d, e] = [b, c].map((k) => [0, 1, 2].map((j) => p[k + j] - p[a + j]))
        const share = Math.hypot(
          d[1] * e[2] - d[2] * e[1],
          d[2] * e[0] - d[0] * e[2],
          d[0] * e[1] - d[1] * e[0],
        )
        area += share
        for (const k of [0, 1]) at[k] += (share * (p[a + k] + p[b + k] + p[c + k])) / 3
      }
      return at.map((v) => v / area)
    }
    const near = middle('fine')
    for (const blade of ['star', 'fan', 'hand', 'chip', 'pair', 'plate'])
      middle(blade).forEach((v, k) =>
        assert.ok(Math.abs(v - near[k]) < 0.02, species + ' ' + blade + ' ' + v + ' for ' + near[k]),
      )
  }
})

test('Grown trees · the number of a bunch survives as a float, up to the last tree', () => {
  // A half more, to round it, once drew leaves as large as a street from tree 2048 on.
  for (const row of [0, 2047, 2048, treesPerForm - 1])
    for (const b of [0, 1, 1499, 2047]) {
      const at = 4096 * row + 2 * b + 1
      assert.equal(Math.trunc(Math.fround(at)), at)
      assert.deepEqual([at >> 12, (at >> 1) & 2047], [row, b])
    }
  const leaves = near(plot([sample(0, 0)]).scene).filter((m) => m.material.defines?.PULL !== undefined)
  assert.ok(leaves.length)
  for (const { material } of leaves) {
    const shader = { ...T.ShaderLib.standard, uniforms: {} }
    material.onBeforeCompile(shader)
    assert.match(shader.vertexShader, /int at=int\(bunchAt\);/)
  }
})

test('no habit bends a limb farther than the search for hidden pieces allows', () => {
  let seed = 5
  const chance = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const at = new T.Vector3(),
    to = new T.Vector3()
  let nearest = Infinity
  for (let i = 0; i < 200000; i++) {
    const radius = 2 * chance(),
      around = 6.283 * chance(),
      out = 9 * chance()
    const [x, y, z] = [out * Math.cos(around), 16 * chance(), out * Math.sin(around)]
    at.set(chance() - 0.5, chance() - 0.5, chance() - 0.5).setLength(radius * chance())
    at.set(at.x + x, at.y + y, at.z + z)
    const far = bentPoint(to.copy(at), chance()).distanceTo(at)
    nearest = Math.min(nearest, bendsAtMost(x, y, z, radius) - far)
  }
  assert.ok(nearest >= 0.1 - 1e-6, `room left: ${nearest}`)
})

test('A view that takes in more than the window shows has every leaf as fine as one that does not', () => {
  const { scene, advance } = plot([sample(0, 0)])
  const seen = (edge) => {
    const camera = new T.PerspectiveCamera(55, 1.5, 0.1, 1000)
    camera.position.set(30, 1.62, 0)
    camera.lookAt(0, 5, 0)
    const inner = widen(camera, { width: 3000 + 2 * edge, height: 2000 + 2 * edge }, edge)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    const view = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    advance(0, camera.position, view, undefined, undefined, undefined, inner)
    return near(scene)
      .filter((m) => m.count && m.userData.trees)
      .map((m) => [m.name, m.count, m.userData.trees.image.data[16].toFixed(4)])
  }
  assert.deepEqual(seen(60), seen(0))
})
