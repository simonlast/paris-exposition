import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { treeLight } from '../src/plants/treeLight.ts'
import { woodGeometry } from '../src/plants/treeMesh.ts'
import { bendsAtMost, habitOf, limbsOf, woodOff } from '../src/plants/treeCrown.ts'
import {
  crownGeometry,
  crownLevels,
  leafWriter,
  leavesLoose,
  pairLeaves,
  crownPieces,
  crownShare,
  leafRows,
  leafShape,
  offAt,
  speciesOf,
} from '../src/plants/crownNumbers.ts'
import { readPieces } from '../src/marquetry/file.ts'
import { armLeaves, bender, reacher } from '../src/plants/armReach.ts'
import { limbs } from '../src/plants/limbs.ts'
import { beyond, covers, sticks, wholeOf } from '../tools/plants/crownSizes.mjs'
import { everything, grown, plot } from './plants.mjs'

const sample = (x, z) => ({ x, z, height: 12, width: 1, angle: 1.18 })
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

test('Tree meshes stay inside their budgets, with unit normals and bounds that include wind', () => {
  for (const [form, tree] of grown.entries()) {
    const species = speciesOf(form)
    const levels = crownLevels(form, tree.count)
    for (const { corners, parts, error } of levels) {
      const from = error / offAt(1)
      // Every leaf is there for 70 m. Fewer and larger ones melt into plates across a street.
      if (from < 70) assert.equal(parts, tree.count)
      // Beside the visitor a chestnut's leaflets take three triangles, or their ends look cut off. Far off
      // a leaf is two slivers. Feathers and sprigs have twice the leaflets, and few trees carry them.
      const limit = [
        [12, 1440000],
        [20, 450000],
        [32, 330000],
        [50, 330000],
        [85, 195000],
        [110, 66000],
        [Infinity, 27000],
      ].find(([to]) => from < to)[1]
      assert.ok(corners * parts <= 3 * limit, `${form} from ${from} m ${(corners * parts) / 3}`)
    }
    const p = new T.Vector3()
    const g = crownGeometry(tree, 500, leafShape('chip', species))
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

test('Each level of a crown and of its wood is further off than the last and costs less', () => {
  for (const [form, tree] of grown.entries()) {
    const levels = crownLevels(form, tree.count)
    // The leaf keeps its level in four bits.
    assert.ok(levels.length > 5 && levels.length <= 16)
    // A mirror of the whole fair shows two thousand trees in two hundred lines.
    assert.ok(
      (levels.at(-1).corners * levels.at(-1).parts) / 3 <= 200,
      'from afar a tree costs next to nothing',
    )
    levels.slice(1).forEach((one, i) => {
      const last = levels[i]
      assert.ok(
        one.error > last.error && one.corners * one.parts < last.corners * last.parts,
        form + ' ' + i,
      )
    })
  }
  for (const form of [0, 4, 5]) {
    const wood = limbs(
      grown[form],
      limbsOf(form),
      Array.from({ length: 8 }, (_, i) => i),
    )
    const { layers } = wood.userData.massed
    assert.ok(layers.length > 4)
    layers
      .slice(1)
      .forEach(([, count, error], i) => assert.ok(count < layers[i][1] && error > layers[i][2]))
  }
})

test('A crown gets neither denser nor thinner as it gets simpler', () => {
  // A chestnut, a locust, the cedar and the slender yew.
  for (const form of [0, 6, 7, 11]) {
    const tree = grown[form]
    const [whole, ...levels] = crownLevels(form, tree.count)
    const all = covers(tree, whole, 1)
    for (const level of levels.filter((_, k) => k % 4 === 3)) {
      const { sky, light } = covers(tree, level, level.swell)
      const share = sky / all.sky
      assert.ok(share < 1.02 && share > 0.85, `${form} covers ${share} with ${level.parts} leaves`)
      // Or the flecks of sun on the lawn below go out at some distance, and one dark patch is left.
      assert.ok(light > 0.95 * all.light, `${form} lets ${light} through, ${all.light} with all leaves`)
    }
  }
})
test('A crown of a few large leaves does not stick out of the whole one', () => {
  for (const [form, tree] of grown.entries()) {
    const [whole, ...levels] = crownLevels(form, tree.count)
    const shape = wholeOf(tree, whole)
    assert.ok(levels.every((level) => !sticks(tree, shape, { ...level, swell: 0.99 * level.swell })))
    // This one is there for whoever comes near before the finer ones are. Those after it are for trees further off than
    // 400 m, where that is a few dots, and for a mirror of a few lines.
    assert.ok(beyond(tree, shape, levels.at(-4)) < 0.09, `${form} with ${levels.at(-4).parts} leaves`)
  }
})
test('No bough is left out where its gap shows, or what it carries hangs in the air', () => {
  for (const form of grown.keys())
    limbsOf(form).forEach(([thinnest], k) => {
      // Twigs hide among leaves.
      if (thinnest > 0.01) assert.ok(thinnest <= woodOff[k], `${form}: ${thinnest} at ${woodOff[k]}`)
    })
})
test('The pieces of a crown hold each leaf of a level once, and lie close together', () => {
  for (const form of [0, 2, 4, 5, 7]) {
    const tree = grown[form]
    const { level, from, parts } = crownPieces(tree, form)
    crownLevels(form, tree.count).forEach(({ parts: many }, k) => {
      const held = []
      for (let c = 0; c < level.length; c++)
        if (level[c] === k) held.push(...parts.subarray(from[c], from[c + 1]))
      held.sort((a, b) => a - b)
      // The first by rank, as those cover the whole crown.
      assert.equal(held.length, many)
      assert.ok(held.every((leaf, i) => leaf === i))
    })
  }
})

test('The list of a leaf holds its triangles without blanks, and each begins an even place', () => {
  assert.ok(leavesLoose)
  for (const form of [0, 2, 4, 5, 7]) {
    const levels = crownLevels(form, 2000)
    const write = leafWriter(levels)
    levels.forEach(({ shape, corners, vertices, paired }, k) => {
      const corner = new Uint16Array(2 * corners)
      write(k, Uint32Array.of(3, 9), new ArrayBuffer(2 * 16 * vertices), corner)
      assert.equal(corners % 6, 0)
      assert.ok(corners - shape.index.length <= 3)
      for (const at of [0, 1]) {
        const own = Array.from(
          corner.subarray(at * corners, (at + 1) * corners),
          (v) => v - at * vertices,
        )
        assert.deepEqual(own.slice(0, shape.index.length), shape.index)
        assert.equal(new Set(own.slice(shape.index.length)).size, corners - shape.index.length ? 1 : 0)
      }
      // Two slivers were four triangles.
      if (k === levels.length - 1 && shape.index.length === 6) assert.equal(paired, 2 * corners)
    })
  }
})

test('A corner tells which leaf it belongs to, on which level, and where on it', () => {
  // As the shader reads it (leafAt in treeCrown.ts).
  const mod = (a, b) => a - b * Math.floor(a / b)
  const shape = leafShape('star', 0)
  for (const level of [0, 7, 8, 15])
    for (const leaf of [0, 1, 32767]) {
      const rows = leafRows(shape, level)
      for (let i = 0; i < shape.rib.length; i++) {
        const [x, y] = [rows[8 * i + 6] + leaf, rows[8 * i + 7]]
        const last = x >= 32768 ? 1 : 0,
          told = mod(y, 8192),
          rib = Math.floor(told / 64)
        assert.deepEqual([x - 32768 * last, Math.floor(y / 8192) + 8 * last], [leaf, level])
        assert.ok(Math.abs((rib > 126.5 ? 2 : rib / 63 - 1) - shape.rib[i]) < 0.01)
        assert.ok(Math.abs(mod(y, 64) / 63 - shape.along[i]) < 0.01)
      }
    }
  assert.ok(grown.every(({ count }) => count <= 32768))
})

test('A tree stands once for the visitor, mirrors and the sun, and nobody who moves changes it', () => {
  const { scene, advance } = plot([sample(-40, 0), sample(0, 0), sample(40, 0)])
  const trees = scene.children.filter((m) => /^Trees \d+ · (wood|leaves)$/.test(m.name))
  assert.equal(trees.length, 2)
  for (const mesh of trees) {
    assert.equal(mesh.count, 3)
    assert.ok(mesh.castShadow && mesh.receiveShadow && mesh.layers.mask === 1)
  }
  // Leaves, wood and shadow of a tree must bend together.
  const [wood, leaves] = ['wood', 'leaves'].map((part) => trees.find((m) => m.name.endsWith(part)))
  for (let i = 0; i < 3; i++)
    assert.equal(wood.geometry.attributes.stand.getX(i), leaves.geometry.attributes.standing.getX(i))
  const versions = () =>
    trees.map(({ geometry, instanceMatrix, count }) => [
      count,
      instanceMatrix.version,
      ...Object.values(geometry.attributes).map((a) => a.version),
    ])
  const before = versions()
  for (const d of [300, 20, 2, 0.5, 80]) advance(d, new T.Vector3(d, 1.62, 0), everything)
  assert.deepEqual(versions(), before)
})

test('Leaves within reach of the eye are listed for full detail, and the crown leaves those out', () => {
  const { scene, advance } = plot([sample(3, 9)])
  const fine = scene.children.find((m) => m.name === 'Trees 0 · within reach')
  advance(0, new T.Vector3(3, 1.62, 40), everything)
  assert.equal(fine.visible, false)
  advance(0, new T.Vector3(5.5, 6, 9), everything)
  assert.ok(fine.visible && fine.count > 200 && fine.count <= armLeaves, 'count ' + fine.count)
  const { version } = fine.instanceMatrix
  // A hand's breadth changes nothing.
  advance(0, new T.Vector3(5.5, 6.1, 9), everything)
  assert.equal(fine.instanceMatrix.version, version)
  advance(0, new T.Vector3(3, 1.62, 40), everything)
  assert.equal(fine.visible, false)
})

test('Whatever of a slender tree the crown leaves out is on the list, in balls that hold it', () => {
  const tree = grown[28]
  const matrix = new T.Matrix4().makeScale(0.22, 0.55, 0.22).setPosition(3, 0, 9)
  const box = new T.Box3(new T.Vector3(1, 0, 7), new T.Vector3(5, 8, 11))
  const site = { matrix, box, habit: 0.6, block: 0, size: 1 }
  const eye = new T.Vector3(3, 1.8, 12.6)
  const { leaves, balls, long, close } = reacher(
    tree,
    crownPieces(tree, 28),
    [site],
    new Uint8Array(),
    1,
  )(eye)
  assert.deepEqual(close, [0])
  const bend = bender(0.6)
  const at = (i) => bend(new T.Vector3(...place(tree, i))).applyMatrix4(matrix)
  const listed = new Set(leaves)
  assert.equal(listed.size, leaves.length)
  let within = 0
  for (let i = 0; i < tree.count; i++)
    if (at(i).distanceTo(eye) < long[0]) {
      within++
      assert.ok(listed.has(i), 'a leaf is gone')
    }
  assert.ok(within > 100)
  leaves.forEach((leaf, i) =>
    assert.ok(at(leaf).distanceTo(new T.Vector3().fromArray(balls, 4 * i)) < balls[4 * i + 3]),
  )
})

test('Every tree bends its own way, except those fitted to a photograph or a wall', () => {
  const habits = Array.from({ length: 40 }, (_, i) =>
    habitOf(sample(6 * (i % 8), 6 * Math.floor(i / 8))),
  )
  assert.ok(habits.every((h) => h > 0 && h <= 1))
  assert.equal(new Set(habits.map((h) => h.toFixed(3))).size, 40)
  for (const fixed of [{ exact: true }, { garden: true }, { lean: 0.1 }, { wall: true }])
    assert.equal(habitOf({ ...sample(3, 9), ...fixed }), 0)
})

test('No habit bends a limb farther than the search for hidden pieces allows', () => {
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
    const far = bender(chance())(to.copy(at)).distanceTo(at)
    nearest = Math.min(nearest, bendsAtMost(x, y, z, radius) - far)
  }
  assert.ok(nearest >= 0.1 - 1e-6, `room left: ${nearest}`)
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
    for (const blade of ['fine', 'star', 'fan', 'hand', 'chip', 'pair']) {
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
    for (const blade of ['star', 'fan', 'hand', 'chip', 'pair'])
      middle(blade).forEach((v, k) =>
        assert.ok(Math.abs(v - near[k]) < 0.02, species + ' ' + blade + ' ' + v + ' for ' + near[k]),
      )
  }
})

// The last one, as all lists have their blanks from here on.
test('A piece has room for just the list that is written into it, without blanks and with them', () => {
  const whole = () => {
    const tree = grown[0]
    const pieces = crownPieces(tree, 0)
    const levels = crownLevels(0, tree.count)
    const { count } = readPieces(pieces.head)
    for (let i = 0; i < count.length; i++)
      assert.equal(count[i], levels[pieces.level[i]].corners * (pieces.from[i + 1] - pieces.from[i]))
    return count.reduce((a, b) => a + b, 0)
  }
  const loose = whole()
  // The worker that lays out the crowns is told so as well. Once only the page knew, and half of the far leaves
  // found no room in their pieces.
  pairLeaves()
  assert.ok(whole() > 1.1 * loose)
})
