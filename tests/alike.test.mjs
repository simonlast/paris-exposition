import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { drawAlike } from '../src/renderer/alike.ts'

const format = (a) => a.array.constructor.name + a.itemSize + a.normalized

test('plain finishes carry the same maps and one vertex format, and keep their look', () => {
  const scene = new T.Scene()
  const map = new T.Texture()
  const bare = new T.MeshStandardMaterial({ color: 0x336699 })
  const mapped = new T.MeshStandardMaterial({ map, vertexColors: true })
  const box = new T.BoxGeometry()
  // Colours that this finish passes over must stay out of the picture.
  const ignored = new T.BoxGeometry()
  ignored.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(72), 3))
  const painted = new T.BoxGeometry()
  const half = new Uint16Array(72).fill(T.DataUtils.toHalfFloat(0.25))
  painted.setAttribute('color', new T.Float16BufferAttribute(half, 3))
  painted.setAttribute('normal', new T.Int16BufferAttribute(new Int16Array(72).fill(32767), 3, true))
  const [a, b, c] = [new T.Mesh(box, bare), new T.Mesh(ignored, bare), new T.Mesh(painted, mapped)]
  scene.add(a, b, c)
  drawAlike(scene)
  assert.ok(bare.map && bare.map !== map && mapped.map === map)
  assert.equal(bare.color.getHex(), 0x336699)
  assert.equal(bare.vertexColors, true)
  for (const name of ['position', 'normal', 'uv', 'color'])
    assert.equal(new Set([a, b, c].map((m) => format(m.geometry.attributes[name]))).size, 1, name)
  assert.equal(b.geometry.attributes.color.getX(0), 1)
  assert.equal(ignored.attributes.color.getX(0), 0)
  assert.equal(c.geometry.attributes.color.getX(0), 0.25)
  assert.ok(Math.abs(c.geometry.attributes.normal.getX(0) - 1) < 1e-4)
})

test('a finish that asks which maps are there is left alone', () => {
  const scene = new T.Scene()
  const code = () => (s) => {
    s.fragmentShader += '#ifdef USE_MAP\n#endif'
  }
  const materials = [new T.MeshStandardMaterial(), new T.MeshStandardMaterial({ map: new T.Texture() })]
  for (const m of materials) {
    m.onBeforeCompile = code()
    scene.add(new T.Mesh(new T.BoxGeometry(), m))
  }
  drawAlike(scene)
  assert.equal(materials[0].map, null)
})

// cover.ts hides what stands behind plain boxes, and knows them by their class.
test('Walls are still boxes after finishes have been given one layout', () => {
  const scene = new T.Scene()
  const painted = new T.BoxGeometry(1, 1, 1)
  const white = new Float32Array(3 * painted.attributes.position.count).fill(1)
  painted.setAttribute('color', new T.BufferAttribute(white, 3))
  const plain = new T.InstancedMesh(painted, new T.MeshStandardMaterial(), 1)
  const coloured = new T.InstancedMesh(
    painted.clone(),
    new T.MeshStandardMaterial({ vertexColors: true }),
    1,
  )
  scene.add(plain, coloured)
  drawAlike(scene)
  assert.notEqual(plain.geometry, painted)
  for (const { geometry } of [plain, coloured]) {
    assert.ok(geometry instanceof T.BoxGeometry)
    assert.equal(geometry.parameters.height, 1)
    assert.equal(geometry.index.count, 36)
  }
})
