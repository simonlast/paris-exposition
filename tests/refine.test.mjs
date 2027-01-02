import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { markOf } from '../src/marquetry/library.ts'
import { prepare, standIn } from '../src/marquetry/ready.ts'
import { cutShape } from '../src/marquetry/shape.ts'
import { card } from './marquetry/card.mjs'
import { own } from '../src/marquetry/lists.ts'

// As fine as the dial goes, so that there is much to come.
globalThis.location = { search: '?quality=4' }
const { joinParts, movesAlone } = await import('../src/renderer/joined.ts')
delete globalThis.location

// The triangles of a frame as the shader would place them.
function frame(renderer, scene, joined, eye, pass = 'eye') {
  renderer.calls.length = 0
  if (pass === 'eye') joined.prepare(eye, undefined, false)
  const seen = []
  for (const group of joined.groups) {
    const { mesh } = group
    if (!mesh.visible) continue
    renderer.bind(mesh.geometry.index.buffer)
    const from = renderer.calls.length
    if (pass === 'sun') {
      mesh.onBeforeShadow(renderer, mesh, eye, eye, mesh.geometry, mesh.customDepthMaterial)
      renderer.bind(mesh.geometry.index.buffer)
      mesh.onAfterShadow(renderer, mesh, eye, eye, mesh.geometry, mesh.customDepthMaterial)
    } else {
      if (pass === 'mirror') mesh.onBeforeRender(renderer, scene, eye)
      renderer.bind(mesh.geometry.index.buffer)
      mesh.onAfterRender(renderer, scene, eye, mesh.geometry, mesh.material)
    }
    const shader = { vertexShader: 'void main() {}', fragmentShader: '', uniforms: {} }
    mesh.material.onBeforeCompile(shader)
    const image = (name) => shader.uniforms[name].value.image.data
    for (const call of renderer.calls.slice(from)) {
      const places = image('joinedTable')
      const numbers = new Float32Array(call.sheet.data.buffer)
      const corner = (base, vertex, first = 0) => {
        const at = 4 * Math.abs(base)
        const m = new T.Matrix4().set(...places.subarray(at, at + 12), 0, 0, 0, 1)
        const v = 4 * (first + call.joinedStride * vertex)
        return new T.Vector3(...numbers.subarray(v, v + 3)).applyMatrix4(m).toArray()
      }
      const found = call.list.map((name) => {
        if (call.joinedShift !== -(1 << 30))
          return corner(image('joinedOrder')[call.id - 1 - call.joinedShift], name)
        const [base, first] = call.slots.data.subarray(4 * (name >> own))
        return base && corner(base, name & ((1 << own) - 1), 4 * first)
      })
      for (let i = 0; i < found.length; i += 3) if (found[i]) seen.push(found.slice(i, i + 3))
    }
  }
  return seen
}
const names = (triangles) =>
  triangles
    .map((t) => {
      const [a, b, c] = t.map((v) => v.map((n) => n.toFixed(3)).join())
      return [a + b + c, b + c + a, c + a + b].sort()[0]
    })
    .sort()

test('a shape in pieces is drawn whole near by, simpler far off, and never twice', async () => {
  const renderer = card()
  const scene = new T.Scene(),
    material = new T.MeshStandardMaterial()
  const small = new T.Mesh(new T.BoxGeometry(), material)
  const ball = new T.SphereGeometry(1, 72, 48)
  const balls = [0, 6].map((x) => {
    const mesh = new T.Mesh(ball, material)
    mesh.position.set(x, 0, -300)
    mesh.scale.setScalar(2)
    return mesh
  })
  scene.add(small, ...balls)
  scene.updateMatrixWorld()
  const joined = joinParts(renderer, scene, true)
  const eye = new T.PerspectiveCamera(75, 1.5, 0.1, 1000)
  const look = (z, x = 3) => {
    eye.position.set(x, 0, z)
    eye.updateMatrixWorld()
    return frame(renderer, scene, joined, eye)
  }
  const before = names(look(-290))
  await joined.refine(cutShape)
  // The finest pieces come once they are wanted, and show from the next frame.
  look(-296.4, 0)
  while (joined.store().waits()) look(-296.4, 0)
  look(-290)
  assert.equal(joined.groups.length, 2)
  const [, { views, colour }] = joined.groups
  assert.ok(views)
  // Up close every triangle of the nearer ball is there as it was, though some are thin
  // as a hair. The other ball is partly out of view.
  const near = names(look(-296.4, 0))
  const whole = new Set(before)
  assert.ok(near.filter((name) => whole.has(name)).length > whole.size / 2)
  for (const z of [-290, -270, -200, 0, 200, -100, -290, -296.4]) {
    const all = look(z)
    assert.equal(new Set(names(all)).size, names(all).length, 'twice at ' + z)
    assert.ok(Math.abs(colour.triangles - all.length + (z > 5 ? 12 : 0)) < 13)
    // Nothing is missing: seen from the middle, the triangles of a ball that is
    // wholly in view close round it.
    if (z < -280) continue
    for (const { position } of balls) {
      let angle = 0
      for (const t of all) {
        const [a, b, c] = t.map((v) => new T.Vector3(...v).sub(position).divideScalar(2))
        if (a.length() > 1.5) continue
        assert.ok(Math.abs(a.length() - 1) < 0.01)
        const wide = a.dot(b.clone().cross(c))
        const near = 1 / (a.length() * b.length() * c.length())
        angle +=
          2 *
          Math.atan2(
            wide * near,
            1 +
              a.dot(b) / a.length() / b.length() +
              b.dot(c) / b.length() / c.length() +
              c.dot(a) / c.length() / a.length(),
          )
      }
      assert.ok(Math.abs(angle / (4 * Math.PI) - 1) < 0.001, `open by ${angle / (4 * Math.PI)} at ${z}`)
    }
  }
  assert.ok(look(200).length < before.length / 8)
  // A mirror and the sun have lists of their own and leave those of the eye alone.
  const mine = names(look(-290))
  const other = eye.clone()
  other.position.set(3, 0, -200)
  other.updateMatrixWorld()
  const mirrored = names(frame(renderer, scene, joined, other, 'mirror'))
  assert.ok(mirrored.length > 100 && mirrored.length < mine.length)
  const sun = new T.OrthographicCamera(-20, 20, 20, -20, 1, 200)
  sun.position.set(3, 0, -200)
  sun.updateMatrixWorld()
  const shaded = names(frame(renderer, scene, joined, sun, 'sun'))
  assert.equal(new Set(shaded).size, shaded.length)
  assert.ok(shaded.length > 100)
  assert.deepEqual(names(look(-290)), mine)
})

test('a shape that was cut before the page opened comes piece by piece', async () => {
  const ball = new T.SphereGeometry(1, 90, 60)
  const { about, job } = prepare(ball)
  const { head, body } = await cutShape(job)
  const parts = []
  const source = async (from, to) => (parts.push(to - from), body.slice(from, to))
  const material = new T.MeshStandardMaterial()
  const drawn = []
  for (const g of [ball, standIn(JSON.parse(JSON.stringify(about)), { head, source })]) {
    const scene = new T.Scene()
    const mesh = new T.Mesh(g, material)
    mesh.position.z = -10
    scene.add(new T.Mesh(new T.BoxGeometry(), material), mesh)
    scene.updateMatrixWorld()
    const renderer = card()
    const joined = joinParts(renderer, scene, true)
    await joined.refine(cutShape, true)
    const eye = new T.PerspectiveCamera(75, 1.5, 0.1, 1000)
    eye.position.z = 5
    eye.updateMatrixWorld()
    const simple = frame(renderer, scene, joined, eye).length
    for (let i = 0; i < 4; i++) {
      await new Promise(setImmediate)
      frame(renderer, scene, joined, eye)
    }
    drawn.push([simple, names(frame(renderer, scene, joined, eye))])
  }
  assert.ok(drawn[1][0] < drawn[0][0] / 4)
  assert.deepEqual(drawn[1][1], drawn[0][1])
  // Close to the start only its simplest piece was needed.
  assert.ok(parts[0] < body.length / 20)
})

test('shapes that are found in pieces bring no vertices, unless they move', async () => {
  const material = new T.MeshStandardMaterial()
  const known = new Map()
  const make = async (find) => {
    const scene = new T.Scene(),
      ball = new T.SphereGeometry(1, 90, 60)
    const { count } = ball.attributes.position
    const still = new T.Mesh(ball, material),
      door = new T.Mesh(ball.clone(), material)
    still.position.z = -10
    door.position.set(4, 0, -10)
    scene.add(new T.Mesh(new T.BoxGeometry(), material), still, door)
    movesAlone(door)
    scene.updateMatrixWorld()
    const renderer = card()
    const joined = joinParts(renderer, scene, true, false, find)
    const vertices = [...joined.groups[0].shapes.values()].reduce((n, { vertices }) => n + vertices, 0)
    await joined.refine(async (job) => {
      const made = await cutShape(job)
      const { head, body } = made
      if (!find)
        known.set(JSON.stringify(markOf(job)), {
          head,
          source: async (from, to) => body.slice(from, to),
        })
      return made
    }, true)
    const eye = new T.PerspectiveCamera(75, 1.5, 0.1, 1000)
    eye.position.z = 5
    eye.updateMatrixWorld()
    for (let i = 0; i < 5; i++) {
      await new Promise(setImmediate)
      frame(renderer, scene, joined, eye)
    }
    return [vertices, names(frame(renderer, scene, joined, eye)), count]
  }
  const [all, before, count] = await make()
  const [left, after] = await make((job) => known.get(JSON.stringify(markOf(job))))
  assert.equal(known.size, 1)
  assert.deepEqual(after, before)
  assert.equal(all - left, count)
})
