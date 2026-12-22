import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { joinParts } from '../src/renderer/joined.ts'
import { cutShape } from '../src/renderer/refine.ts'
import { own } from '../src/renderer/pool.ts'

// Stands in for a card: keeps what is sent and tells the corners of every triangle
// that is drawn, in the world.
function card() {
  const told = {},
    calls = []
  let elements, sheet
  const read = (list, from, count) => Array.from(list.subarray(from, from + count))
  const gl = new Proxy(
    {
      getExtension: () => ({
        multiDrawElementsInstancedWEBGL(_, counts, at, _type, starts, _at, copies, _to, many) {
          for (let i = 0; i < many; i++)
            if (counts[at + i])
              calls.push({
                ...told,
                id: i,
                sheet,
                list: read(elements.data, starts[at + i] / 4, counts[at + i]),
              })
        },
      }),
      getUniformLocation: (_, name) => name,
      uniform4fv: (name, value) => void (told[name] = value),
      uniform1i: (name, value) => void (told[name] = value),
      getParameter: () => 32,
      createBuffer: () => ({}),
      createTexture: () => ({}),
      bindBuffer: (target, buffer) => target === 'ELEMENT_ARRAY_BUFFER' && (elements = buffer),
      bufferData: (_, data) =>
        void (elements.data = typeof data === 'number' ? new Uint32Array(data / 4) : data.slice()),
      bufferSubData: (_, at, data, from, count) =>
        void elements.data.set(data.subarray(from, from + count), at / 4),
      texStorage2D: (_t, _l, _f, width, height) =>
        void (sheet.data = new Uint32Array(4 * width * height)),
      texSubImage2D: (_t, _l, _x, y, width, height, _f, _k, data, from) =>
        void sheet.data.set(data.subarray(from, from + 4 * width * height), 4 * width * y),
      drawElements: (_, count) => calls.push({ ...told, sheet, list: read(elements.data, 0, count) }),
      deleteBuffer: (buffer) => void (buffer.data = undefined),
    },
    // Anything else is a name or does nothing.
    { get: (own, name) => own[name] ?? (/^[A-Z_\d]+$/.test(name) ? name : () => {}) },
  )
  return {
    calls,
    getContext: () => gl,
    initTexture() {},
    state: {
      enable() {},
      disable() {},
      pixelStorei() {},
      bindTexture: (_, texture) => (sheet = texture),
    },
    info: { render: { calls: 0, triangles: 0 } },
    properties: { get: () => ({ currentProgram: { program: gl } }) },
    bind: (buffer) => (elements = buffer),
  }
}

// The triangles of a frame as the shader would place them.
function frame(renderer, scene, joined, eye) {
  renderer.calls.length = 0
  joined.prepare(eye, undefined, false)
  const seen = []
  for (const group of joined.groups) {
    const { mesh } = group
    if (!mesh.visible) continue
    renderer.bind(mesh.geometry.index.buffer)
    const from = renderer.calls.length
    mesh.onAfterRender(renderer, scene, eye, mesh.geometry, mesh.material)
    const shader = { vertexShader: 'void main() {}', fragmentShader: '', uniforms: {} }
    mesh.material.onBeforeCompile(shader)
    const image = (name) => shader.uniforms[name].value.image.data
    for (const call of renderer.calls.slice(from)) {
      const places = image('joinedTable')
      const numbers = new Float32Array(call.sheet.data.buffer)
      const corner = (base, vertex) => {
        const at = 4 * Math.abs(base)
        const m = new T.Matrix4().set(...places.subarray(at, at + 12), 0, 0, 0, 1)
        const v = 4 * call.joinedStride * vertex
        return new T.Vector3(...numbers.subarray(v, v + 3)).applyMatrix4(m).toArray()
      }
      const found = call.list.map((name) => {
        if (call.joinedShift === -(1 << 30) - 1) return corner(call.joinedBases[call.id], name)
        if (call.joinedShift !== -(1 << 30))
          return corner(image('joinedOrder')[call.id - 1 - call.joinedShift], name)
        const [base, first] = image('joinedSlots').subarray(4 * (name >> own))
        return base && corner(base, first + (name & ((1 << own) - 1)))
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
  const ball = new T.SphereGeometry(1, 90, 60)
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
  // The pieces come to the card a part a frame, and show from the next one.
  look(-290)
  assert.equal(joined.groups.length, 2)
  const [, { pool, colour }] = joined.groups
  assert.ok(pool)
  // Up close every triangle is there as it was, though some are thin as a hair.
  const near = names(look(-296.4, 0))
  assert.ok(near.length > 0.9 * new Set(before).size - 1000)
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
})
