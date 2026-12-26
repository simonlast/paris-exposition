import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { bridgeKey } from '../src/places/bridge/bridgeKey.ts'
import { bridgeIron } from '../src/places/bridge/bridgeIron.ts'

function fromRiver(y, z) {
  const ray = new T.Raycaster(new T.Vector3(-24, y, z), new T.Vector3(1, 0, 0))
  ray.layers.enableAll()
  return ray
}

test('West key uses one indexed mesh of closed castings', () => {
  const scene = new T.Scene()
  const mesh = bridgeKey(scene)
  assert.ok(scene.children.length === 1 && mesh.isMesh && mesh.castShadow && mesh.receiveShadow)
  assert.ok(!Array.isArray(mesh.material))
  const {
    index,
    attributes: { position },
  } = mesh.geometry
  assert.ok(index.count / 3 <= 16000)
  const edges = new Set()
  for (let i = 0; i < index.count; i++) {
    const a = index.getX(i)
    const b = index.getX(i % 3 === 2 ? i - 2 : i + 1)
    assert.ok(a !== b && !edges.has(a * position.count + b), 'edge repeated')
    edges.add(a * position.count + b)
  }
  for (const e of edges) {
    assert.ok(
      edges.has((e % position.count) * position.count + Math.floor(e / position.count)),
      'open edge',
    )
  }
})

// Index connectivity alone would classify each raised fitting as detached.
// Count distinct castings as joined only when their triangles actually meet.
test('Each raised component touches the assembly and has positive volume', () => {
  const geometry = bridgeKey(new T.Scene()).geometry
  const bvh = new MeshBVH(geometry)
  const { position, normal } = geometry.attributes
  const index = geometry.index.array
  const roots = Array.from({ length: position.count }, (_, i) => i)
  function find(i) {
    while (roots[i] !== i) {
      roots[i] = roots[roots[i]]
      i = roots[i]
    }
    return i
  }
  function join(a, b) {
    roots[find(a)] = find(b)
  }
  for (let i = 0; i < index.length; i += 3) {
    join(index[i], index[i + 1])
    join(index[i], index[i + 2])
  }
  const part = roots.map((_, i) => find(i))
  const volumes = new Float64Array(position.count)
  const v = (attr, i) => new T.Vector3().fromBufferAttribute(attr, i)
  const origin = v(position, index[0])
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2]
    const A = v(position, a),
      B = v(position, b),
      C = v(position, c)
    const cross = B.sub(A).cross(C.sub(A))
    const sum = v(normal, a).add(v(normal, b)).add(v(normal, c))
    assert.ok(
      cross.length() > 2e-8 && cross.dot(sum) > 0,
      'degenerate face or reversed mean normal at ' + i / 3,
    )
    volumes[part[a]] += A.sub(origin).dot(cross) / 6
  }
  for (const id of new Set(part)) assert.ok(volumes[id] > 0, 'inverted or empty casting ' + id)
  bvh.bvhcast(bvh, new T.Matrix4(), {
    intersectsTriangles(a, b, i, j) {
      if (i >= j) return false
      const u = index[i * 3],
        v = index[j * 3]
      if (part[u] === part[v]) {
        for (let p = 3 * i; p < 3 * i + 3; p++)
          for (let q = 3 * j; q < 3 * j + 3; q++) if (index[p] === index[q]) return false
        assert.ok(!a.intersectsTriangle(b), 'self intersection ' + i + '/' + j)
      } else if (find(u) !== find(v) && a.intersectsTriangle(b)) join(u, v)
      return false
    },
  })
  assert.equal(new Set(part.map(find)).size, 1, 'disconnected fitting')
})

test('West volutes and apron project to their anchor depths, with seven separate oars', () => {
  const table = readFileSync('research/bridge-survey/cartouche/measures.csv', 'utf8')
  const anchors = table
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((row) => {
      const [name, x, y, z] = row.split(',')
      return { name, x: +x, y: +y, z: +z }
    })
  const relief = bridgeKey(new T.Scene())
  const mount = bridgeKey(new T.Scene(), false)
  const front = (mesh, y, z) => fromRiver(y, z).intersectObject(mesh)[0]?.point.x
  const scrolls = anchors.filter((a) => /lower volute eye|apron curl/.test(a.name))
  const oars = anchors.filter((a) => /^oar /.test(a.name)).sort((a, b) => a.z - b.z)
  assert.equal(scrolls.length, 4)
  assert.equal(oars.length, 7)
  const outer = anchors.filter((a) =>
    /S crest eye|^prow |^stern tip|^main sail corner|^ornament at stern/.test(a.name),
  )
  assert.equal(outer.length, 8)
  for (const { name, x, y, z } of [...scrolls, ...oars, ...outer]) {
    assert.ok(Math.abs(front(relief, y, z) - x) < 0.02, name)
  }
  for (const [i, a] of oars.entries()) {
    const back = front(mount, a.y, a.z)
    // The last blade overhangs the edge of the apron.
    assert.ok((i === 6 && back === undefined) || back > a.x + 0.08, a.name)
    if (!i) continue
    const b = oars[i - 1]
    const valley = front(relief, (a.y + b.y) / 2 + 0.015, (a.z + b.z) / 2)
    assert.ok(valley > Math.max(a.x, b.x) + 0.08, 'merged blade at ' + a.name)
  }
})

test('Flower, apron, lower frame and upper rim each seat in the existing west iron', () => {
  const scene = new T.Scene()
  bridgeIron(scene)
  scene.updateMatrixWorld(true)
  const mount = bridgeKey(new T.Scene(), false)
  mount.material.side = T.DoubleSide
  for (const [y, z] of [
    [0.105, 2.215],
    [0.58, 2.31],
    [1.05, 2.205],
    [2.08, 2.21],
  ]) {
    const ray = fromRiver(y, z)
    const face = ray.intersectObjects(scene.children)[0]?.point.x
    assert.ok(face < -20 && face > -21)
    const hits = ray.intersectObject(mount)
    // Multiple closed reliefs can overlap. Count entries less exits.
    for (const x of [face - 0.02, face + 0.02]) {
      let depth = 0
      for (const hit of hits) {
        if (hit.point.x < x) depth -= Math.sign(hit.face.normal.x)
      }
      assert.ok(depth > 0, `missing seat at ${x},${y},${z}`)
    }
  }
})

test('Downstream allegories share a stable pose, surface and vertices in the eye and water', async () => {
  const { decodeGilding } = await import('../src/kit/gilding.ts')
  const { attachAllegories } = await import('../src/places/bridge/bridgeKey.ts')
  const { closeCity, reflectedCity } = await import('../src/kit/kit.ts')
  const bytes = readFileSync(new URL('../src/kit/gilding.bin', import.meta.url))
  const { nymphs } = decodeGilding(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
  )
  const scene = new T.Scene()
  const key = bridgeKey(scene)
  attachAllegories(scene, key.material, nymphs)
  scene.updateMatrixWorld()
  const [, eye, reflection] = scene.children
  assert.equal(eye.material, key.material)
  assert.equal(reflection.material, key.material)
  assert.deepEqual(eye.matrixWorld, reflection.matrixWorld)
  assert.deepEqual(eye.position.toArray(), [-21, 0, 2.2])
  assert.equal(eye.scale.x, 5.25)
  assert.equal(eye.layers.mask, 1 << closeCity)
  assert.equal(reflection.layers.mask, 1 << reflectedCity)
  assert.ok(eye.castShadow && !reflection.castShadow && eye.receiveShadow && reflection.receiveShadow)
  for (const field of ['normal', 'position', 'color', 'exposure'])
    assert.equal(eye.geometry.attributes[field], reflection.geometry.attributes[field])
  for (const [i, mesh] of [eye, reflection].entries()) {
    const {
      index,
      attributes: { position, color },
    } = mesh.geometry
    assert.equal(position.count, color.count)
    assert.ok(index.count / 3 <= (i ? 7800 : 36000))
    const metal = (j) => color.getX(index.getX(j)) > 2.3 * color.getZ(index.getX(j))
    let gilded = 0
    for (let j = 0; j < index.count; j += 3) {
      assert.equal(metal(j), metal(j + 1))
      assert.equal(metal(j), metal(j + 2))
      if (metal(j)) gilded++
    }
    assert.ok(gilded > 50 && gilded < index.count / 9)
    // Check contact again in the actual runtime transform. A detached
    // rendering can pass the offline survey's local-space topology tests.
    const bvh = new MeshBVH(mesh.geometry, { indirect: true })
    const relative = mesh.matrixWorld.clone().invert().multiply(key.matrixWorld)
    assert.ok(bvh.intersectsGeometry(key.geometry, relative))
  }
})

test('The lower eyes turn in above a solid seat with two channels toward the apron', () => {
  const body = bridgeKey(new T.Scene(), false)
  // c10 and b2 see a dark well around a rounded centre. Keep the
  // ornamental surface itself in the ray, independent of the fascia behind.
  for (const [z, y, inward] of [
    [1.254, 0.781, 1],
    [3.178, 0.818, -1],
  ]) {
    function front(u, h = 0) {
      const hit = fromRiver(y + h, z + inward * u).intersectObject(body)[0]
      assert.ok(hit && hit.point.x < -20.78, 'open lower eye at ' + [z, u, h])
      return -hit.point.x
    }
    for (let i = -5; i <= 5; i++)
      for (let j = -5; j <= 5; j++) if (i * i + j * j <= 25) front(i * 0.02, j * 0.02)
    const well = front(0.08)
    assert.ok(front(0) > well + 0.02 && front(0.16) > well + 0.05)
    // Two valleys interrupt the projecting return on the way to the apron.
    // Allow their precise positions to shift within the adjoining crests.
    for (const [a, b] of [
      [0.18, 0.26],
      [0.26, 0.36],
    ]) {
      const land = Math.min(front(a), front(b))
      const trough = Math.min(...[0.2, 0.4, 0.6, 0.8].map((f) => front(a + f * (b - a))))
      assert.ok(land > trough + 0.008, 'flat return at ' + [z, a])
    }
  }
})
