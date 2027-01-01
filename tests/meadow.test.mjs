import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'

// A ground picture that is lawn all over.
globalThis.OffscreenCanvas = class {
  constructor(w, h) {
    this.data = new Uint8ClampedArray(4 * w * h).fill(255)
  }
  getContext() {
    return { drawImage() {}, getImageData: () => ({ data: this.data }) }
  }
}
const { groundPicture } = await import('../src/places/city/groundPicture.ts')
const { cell, gardens, groves, meadow } = await import('../src/plants/meadow.ts')
const { inMoserFloor } = await import('../src/places/outer/moserPlan.ts')
const { inValley } = await import('../src/world/sunkenGarden.ts')
groundPicture.value = { image: { width: 3120, height: 2400 } }

const blades = 3400,
  tiles = 11
function lawn() {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(9 * blades), 3))
  g.setIndex(
    new T.BufferAttribute(
      Uint16Array.from({ length: 3 * blades }, (_, i) => i),
      1,
    ),
  )
  g.setAttribute(
    'normal',
    new T.BufferAttribute(
      Int8Array.from({ length: 12 * blades }, (_, i) =>
        i % 4 === 1 ? (127 * Math.floor(i / 12)) / blades : 0,
      ),
      4,
      true,
    ),
  )
  g.setAttribute('dim', new T.InstancedBufferAttribute(new Uint8Array(4 * tiles * tiles), 4, true))
  const mesh = new T.InstancedMesh(g, new T.MeshBasicMaterial(), tiles * tiles)
  for (let k = 0; k < tiles * tiles; k++)
    mesh.setMatrixAt(
      k,
      new T.Matrix4().makeTranslation(
        ((k % tiles) + 0.5) * (cell / tiles),
        0,
        (Math.floor(k / tiles) + 0.5) * (cell / tiles),
      ),
    )
  const scene = new T.Scene()
  return { scene, show: meadow(scene, mesh) }
}

test('Grass stands on every cell of the gardens once, but not where the ground lies deeper', () => {
  const { scene } = lawn()
  const [mesh] = scene.children
  const matrix = new T.Matrix4(),
    cells = new Set()
  for (let k = 0; k < mesh.count; k++) {
    mesh.getMatrixAt(k, matrix)
    cells.add([12, 14].map((n) => Math.round(matrix.elements[n] / cell)).join())
  }
  assert.equal(cells.size, mesh.count)
  let some = 0
  for (const [x0, x1, z0, z1] of [...gardens, groves])
    for (let i = Math.ceil(x0 / cell); (i + 1) * cell <= x1; i++)
      for (let j = Math.ceil(z0 / cell); (j + 1) * cell <= z1; j++) {
        const sunk = [inMoserFloor, inValley].some((inside) =>
          [0, cell].every((a) => [0, cell].every((b) => inside(i * cell + a, j * cell + b))),
        )
        assert.equal(cells.has(i + ',' + j), !sunk)
        some++
      }
  assert.ok(some > 2000 && cells.size > 0.9 * some)
  // The shader knows it by this.
  assert.ok(mesh.geometry.attributes.dim.getW(0) === 1)
  assert.ok(mesh.boundingSphere.radius > 200)
})
