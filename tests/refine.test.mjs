import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { joinParts } from '../src/renderer/joined.ts'
import { cutShape } from '../src/renderer/refine.ts'

test('a shape that is exchanged for its pieces is drawn whole near by, in its place', async () => {
  const uploads = []
  const drawn = [],
    shifts = []
  const gl = {
    getExtension: () => ({ multiDrawElementsInstancedWEBGL: (...a) => drawn.push(a) }),
    bufferSubData: (_, at, data) => uploads.push([at / 4, data]),
    TRIANGLES: 4,
    getUniformLocation: () => 'shift',
    uniform1i: (_, from) => shifts.push(from),
    UNSIGNED_INT: 5125,
  }
  const card = {
    getContext: () => gl,
    initTexture() {},
    state: { enable() {}, disable() {} },
    info: { render: { calls: 0, triangles: 0 } },
    properties: { get: () => ({ currentProgram: { program: gl } }) },
  }
  const scene = new T.Scene(),
    material = new T.MeshStandardMaterial()
  const small = new T.Mesh(new T.BoxGeometry(), material)
  const ball = new T.SphereGeometry(1, 90, 60)
  const big = new T.Mesh(ball, material)
  big.position.set(2, 0, -300)
  big.scale.setScalar(2)
  scene.add(small, big)
  scene.updateMatrixWorld()
  const joined = joinParts(card, scene, true)
  const [group] = joined.groups
  const eye = new T.PerspectiveCamera(55, 1.5, 0.1, 1000)
  const look = (z) => {
    eye.position.set(2, 0, z)
    eye.updateMatrixWorld()
    joined.prepare(eye, undefined, false)
    group.mesh.onAfterRender(card, scene, eye, group.mesh.geometry, group.mesh.material)
    return group.colour.triangles
  }
  const { index } = group.mesh.geometry
  const list = Uint32Array.from(index.array)
  const whole = look(-290)
  await joined.refine(cutShape)
  // The exchange follows a draw, and shows from the next one.
  look(-290)
  assert.ok(look(-290) > whole / 2)
  for (const [at, data] of uploads) list.set(data, at)
  assert.ok(uploads.length === 2)
  const near = look(-296.5)
  assert.ok(near > 0 && near <= ball.index.count / 3)
  assert.ok(look(200) < whole / 4)
  // Every corner drawn belongs to the ball, and the table still leads to its place.
  const shader = { vertexShader: 'void main() {}', fragmentShader: '', uniforms: {} }
  group.mesh.material.onBeforeCompile(shader)
  const { data } = shader.uniforms.joinedTable.value.image
  const first = group.mesh.geometry.attributes.joinedFirst.getX(0)
  const base = group.mesh.geometry.attributes.position.count - ball.attributes.position.count
  group.colour.counts.forEach((n, i) => {
    // The box has twelve triangles.
    if (!n || n === 36) return
    const start = group.colour.starts[i] / 4
    for (const v of list.subarray(start, start + n)) assert.ok(v >= base || base === 0)
    const row = Math.abs(data[first + i]) * 4
    assert.deepEqual(Array.from(data.subarray(row, row + 4)), [2, 0, 0, 2])
  })
})
