import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { drawTogether, joinSeeThrough } from '../src/renderer/seeThrough.ts'

/** Every corner that a mesh draws: place, normal and colour in the scene, in the order of drawing. */
function drawn(mesh) {
  const { index, attributes: a } = mesh.geometry
  const list = [],
    own = new T.Matrix4(),
    tint = new T.Color()
  for (let copy = 0; copy < (mesh.isInstancedMesh ? mesh.count : 1); copy++) {
    own.copy(mesh.matrixWorld)
    tint.setScalar(1)
    if (mesh.isInstancedMesh) {
      mesh.getMatrixAt(copy, own)
      own.premultiply(mesh.matrixWorld)
      mesh.getColorAt(copy, tint)
    }
    const turn = new T.Matrix3().getNormalMatrix(own)
    const some = index?.count ?? a.position.count
    for (let i = 0; i < some; i++) {
      const v = index ? index.getX(i) : i
      list.push([
        ...new T.Vector3().fromBufferAttribute(a.position, v).applyMatrix4(own),
        ...new T.Vector3().fromBufferAttribute(a.normal, v).applyMatrix3(turn).normalize(),
        a.color.getX(v) * tint.r,
        a.color.getY(v) * tint.g,
        a.uv.getX(v),
      ])
    }
  }
  return list
}
function pane(shape = new T.PlaneGeometry(2, 1)) {
  const { count } = shape.attributes.position
  const colour = Uint8Array.from({ length: 4 * count }, (_, i) => 40 * (i % 6))
  return shape.setAttribute('color', new T.BufferAttribute(colour, 4, true))
}
const close = (a, b) => {
  assert.equal(a.length, b.length)
  a.forEach((x, i) =>
    x.forEach((n, k) => assert.ok(Math.abs(n - b[i][k]) < 1e-3, `${i} ${k}: ${n}, ${b[i][k]}`)),
  )
}

test('Panes of one finish become one mesh that draws the same corners', () => {
  const scene = new T.Scene(),
    glass = new T.MeshStandardMaterial({ transparent: true })
  const meshes = [1, 2, 3].map((n) => {
    const mesh = new T.Mesh(pane(n === 3 ? new T.PlaneGeometry().toNonIndexed() : undefined), glass)
    mesh.position.set(90 * n, 2, -400)
    mesh.rotation.y = n
    mesh.scale.set(2, 1 / n, 1)
    drawTogether(mesh)
    scene.add(mesh)
    return mesh
  })
  const free = new T.Mesh(pane(), glass)
  scene.add(free)
  scene.updateMatrixWorld(true)
  const before = meshes.flatMap(drawn)
  joinSeeThrough(scene)
  assert.equal(scene.children.length, 2)
  assert.equal(scene.children[0], free)
  assert.ok(scene.children[1].renderOrder < free.renderOrder, 'its turn never changes')
  close(drawn(scene.children[1]), before)
})

test('A mirrored pane keeps its front', () => {
  const scene = new T.Scene(),
    glass = new T.MeshStandardMaterial({ transparent: true })
  for (const x of [1, -1]) {
    const mesh = new T.Mesh(pane(), glass)
    mesh.scale.x = x
    drawTogether(mesh)
    scene.add(mesh)
  }
  scene.updateMatrixWorld(true)
  joinSeeThrough(scene)
  const [{ geometry }] = scene.children
  const corner = (i) =>
    new T.Vector3().fromBufferAttribute(geometry.attributes.position, geometry.index.getX(i))
  for (let i = 0; i < geometry.index.count; i += 3)
    assert.ok(
      new T.Triangle(corner(i), corner(i + 1), corner(i + 2)).getNormal(new T.Vector3()).z > 0.99,
    )
})

test('Copies keep their tints, and the joined mesh still counts as copies', () => {
  const scene = new T.Scene(),
    glass = new T.MeshStandardMaterial({ transparent: true })
  const copies = [2, 3].map((n) => {
    const mesh = new T.InstancedMesh(pane(), glass, n)
    for (let i = 0; i < n; i++) {
      mesh.setMatrixAt(i, new T.Matrix4().makeRotationY(i).setPosition(10 * n, i, 5))
      mesh.setColorAt(i, new T.Color(0.013 * i, 0.5, 0.2))
    }
    drawTogether(mesh)
    scene.add(mesh)
    return mesh
  })
  scene.updateMatrixWorld(true)
  const before = copies.flatMap(drawn)
  joinSeeThrough(scene)
  const [mesh] = scene.children
  assert.ok(scene.children.length === 1 && mesh.isInstancedMesh && mesh.count === 1)
  close(drawn(mesh), before)
})

test('Large ones, solid ones and those of another finish or layer stay by themselves', () => {
  const scene = new T.Scene(),
    glass = new T.MeshStandardMaterial({ transparent: true })
  const add = (material, shape, layer = 0) => {
    const mesh = new T.Mesh(pane(shape), material)
    mesh.layers.set(layer)
    drawTogether(mesh)
    scene.add(mesh)
  }
  add(glass)
  add(glass, new T.PlaneGeometry(1, 1, 40, 40))
  add(glass, undefined, 3)
  add(glass.clone())
  add(new T.MeshStandardMaterial())
  add(new T.MeshStandardMaterial())
  scene.updateMatrixWorld(true)
  joinSeeThrough(scene)
  assert.equal(scene.children.length, 6)
})
