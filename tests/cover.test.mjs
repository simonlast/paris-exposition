import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { Cover, eyeCover } from '../src/renderer/cover.ts'
import { Crowd } from '../src/renderer/crowd.ts'

const eye = (y = 1.7, z = 10) => {
  const camera = new T.PerspectiveCamera(55, 1.5, 0.05, 4000)
  camera.position.set(0, y, z)
  camera.updateMatrixWorld()
  return camera
}
// Walls as [centre, size].
const walls = (list, material = new T.MeshStandardMaterial()) => {
  const scene = new T.Scene()
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), material, list.length)
  list.forEach(([at, size], i) =>
    mesh.setMatrixAt(i, new T.Matrix4().makeScale(...size).setPosition(...at)),
  )
  scene.add(mesh)
  return scene
}
const box = (x, y, z, r = 1) =>
  new T.Box3(new T.Vector3(x - r, y - r, z - r), new T.Vector3(x + r, y + r, z + r))
const cover = (scene, camera) => {
  const c = new Cover()
  c.prepare(scene, camera)
  return c
}

test('a wall hides what stands wholly behind it', () => {
  const c = cover(
    walls([
      [
        [0, 2, 0],
        [8, 6, 0.5],
      ],
    ]),
    eye(),
  )
  assert(c.hidden(box(0, 1.7, -10)))
  assert(!c.hidden(box(0, 1.7, 3)), 'before the wall')
  assert(!c.hidden(box(0, 1.7, 0)), 'through the wall')
  assert(!c.hidden(box(8, 1.7, -10)), 'past its end')
  assert(!c.hidden(box(0, 9, -10)), 'over its top')
  assert(!c.hidden(box(0, 1.7, 10, 0.5)), 'round the eye')
})

test('walls that meet hide together, and a gap between them stays open', () => {
  const pair = (gap) =>
    walls(
      [-1, 1].map((side) => [
        [side * (4 + gap / 2), 2, 0],
        [8, 6, 0.5],
      ]),
    )
  assert(cover(pair(0), eye()).hidden(box(0, 1.7, -10)))
  assert(!cover(pair(0.05), eye()).hidden(box(0, 1.7, -10)))
})

test('glass, high views and walls before the near plane hide nothing', () => {
  const list = [
    [
      [0, 2, 0],
      [8, 6, 0.5],
    ],
  ]
  const behind = box(0, 1.7, -10)
  assert(!cover(walls(list, new T.MeshStandardMaterial({ transparent: true })), eye()).hidden(behind))
  assert(
    !cover(
      walls([
        [
          [0, 50, 0],
          [8, 6, 0.5],
        ],
      ]),
      eye(50),
    ).hidden(box(0, 50, -10)),
  )
  const lens = eye()
  lens.near = 12
  lens.updateProjectionMatrix()
  assert(!cover(walls(list), lens).hidden(behind))
})

test('nothing hidden can be reached by a ray from the eye', () => {
  let seed = 5
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const scene = walls(
    Array.from({ length: 40 }, () => [
      [random() * 40 - 20, 2, random() * 30 - 25],
      [1 + random() * 6, 6, 0.5 + random() * 4],
    ]),
  )
  const camera = eye()
  const c = cover(scene, camera)
  scene.updateMatrixWorld(true)
  const ray = new T.Raycaster()
  let hidden = 0
  for (let i = 0; i < 400; i++) {
    const b = box(random() * 60 - 30, 1 + random() * 2, -random() * 60, 0.6)
    if (!c.hidden(b)) continue
    hidden++
    for (let k = 0; k < 12; k++) {
      const p = new T.Vector3(random(), random(), random()).multiplyScalar(1.2).add(b.min)
      if (Math.abs(p.clone().project(camera).x) > 1 || Math.abs(p.clone().project(camera).y) > 1)
        continue
      const far = p.distanceTo(camera.position)
      ray.set(camera.position, p.sub(camera.position).normalize())
      ray.far = far
      assert(ray.intersectObjects(scene.children).length, 'a hidden point is in sight')
    }
  }
  assert(hidden > 30)
})

test('a crowd draws exactly the clusters in sight', () => {
  const scene = walls([
    [
      [0, 2, 0],
      [8, 6, 0.5],
    ],
  ])
  const sites = [
    [0, -10, 'behind'],
    [12, -10, 'beside'],
    [0.5, -10, 'behind'],
    [0, 30, 'back'],
    [12.5, -10, 'beside'],
  ]
  const crowd = new Crowd(
    8,
    sites.map((s) => s[2]),
  )
  crowd.part(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial(),
    (i) => new T.Matrix4().setPosition(sites[i][0], 1.7, sites[i][1]),
    'trees',
  )
  scene.add(crowd)
  const camera = eye()
  crowd.update(camera)
  const [mesh] = crowd.children
  const xs = Array.from({ length: mesh.count }, (_, i) => mesh.instanceMatrix.array[i * 16 + 12])
  assert.deepEqual(xs, [12, 12.5])
  // Turned round, only the tree at the back.
  camera.rotation.y = Math.PI
  camera.updateMatrixWorld()
  crowd.update(camera)
  assert.equal(mesh.count, 1)
  assert.equal(mesh.instanceMatrix.array[14], 30)
  assert.equal(eyeCover(scene, camera), eyeCover(scene, camera))
})

// A wall 8 m wide and 6 m high of two triangles, seen from the side of `z`.
const flat = (change = () => {}) => {
  const scene = new T.Scene()
  const mesh = new T.Mesh(new T.PlaneGeometry(8, 6), new T.MeshStandardMaterial())
  mesh.position.y = 2
  mesh.castShadow = true
  change(mesh)
  mesh.updateMatrixWorld()
  scene.add(mesh)
  return scene
}

test('a wall of any shape hides, from the side it is drawn on', () => {
  const c = cover(flat(), eye())
  assert(c.hidden(box(0, 1.7, -10)))
  assert(!c.hidden(box(0, 1.7, 3)), 'before the wall')
  assert(!c.hidden(box(8, 1.7, -10)), 'past its end')
  assert(!c.hidden(box(0, 9, -10)), 'over its top')
  const turned = (side) => flat((m) => ((m.rotation.y = Math.PI), (m.material.side = side)))
  assert(!cover(turned(T.FrontSide), eye()).hidden(box(0, 1.7, -10)))
  assert(cover(turned(T.DoubleSide), eye()).hidden(box(0, 1.7, -10)))
  const mirrored = (m) => ((m.scale.x = -1), (m.rotation.y = 0))
  assert(cover(flat(mirrored), eye()).hidden(box(0, 1.7, -10)), 'inside out')
})

test('a wall that is seen through, moved by its finish or taken away hides nothing', () => {
  for (const change of [
    (m) => (m.material.transparent = true),
    (m) => (m.material.alphaTest = 0.5),
    (m) => (m.customDepthMaterial = new T.MeshDepthMaterial()),
    (m) => (m.castShadow = false),
    (m) => (m.material.alphaToCoverage = true),
    (m) => (m.userData.hollow = [true]),
    (m) => (m.visible = false),
  ])
    assert(!cover(flat(change), eye()).hidden(box(0, 1.7, -10)), String(change))
})

test('a window in a wall of triangles stays open', () => {
  const c = cover(
    flat((m) => {
      const shape = new T.Shape(
        [
          [-4, -3],
          [4, -3],
          [4, 3],
          [-4, 3],
        ].map((p) => new T.Vector2(...p)),
      )
      shape.holes.push(
        new T.Path(
          [
            [-1, -1],
            [-1, 1],
            [1, 1],
            [1, -1],
          ].map((p) => new T.Vector2(...p)),
        ),
      )
      m.geometry = new T.ShapeGeometry(shape)
    }),
    eye(),
  )
  assert(!c.hidden(box(0, 1.7, -3, 0.3)), 'through the window')
  assert(c.hidden(box(2.6, 1.7, -1, 0.3)), 'beside it')
})

test('what is hidden does not depend on the way there', () => {
  let seed = 9
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const scene = walls(
    Array.from({ length: 300 }, () => [
      [random() * 300 - 150, 2, random() * 300 - 150],
      [1 + random() * 6, 4, 0.5 + random() * 4],
    ]),
  )
  for (let i = 0; i < 60; i++) {
    const mesh = new T.Mesh(new T.PlaneGeometry(6, 5), new T.MeshStandardMaterial())
    mesh.position.set(random() * 300 - 150, 2, random() * 300 - 150)
    mesh.rotation.y = random() * 6
    mesh.castShadow = true
    scene.add(mesh)
  }
  scene.updateMatrixWorld(true)
  const camera = eye()
  const walked = new Cover()
  let hidden = 0
  for (let step = 0; step < 90; step++) {
    // On foot, and a leap now and then.
    camera.position.x += step % 30 ? 0.7 : 60
    camera.position.z -= 0.4
    camera.rotation.y += 0.1
    camera.updateMatrixWorld()
    walked.prepare(scene, camera)
    const fresh = cover(scene, camera)
    for (let i = 0; i < 60; i++) {
      const b = box(random() * 300 - 150, 1.5, random() * 300 - 150)
      assert.equal(walked.hidden(b), fresh.hidden(b))
      hidden += walked.hidden(b)
    }
  }
  assert(hidden > 200)
})
