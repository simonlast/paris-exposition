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
const { cell, meadow, standing, standingGLSL } = await import('../src/plants/meadow.ts')
const { inMoserFloor } = await import('../src/places/outer/moserPlan.ts')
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
// Each tile that is drawn, by its place, with the number of its blades.
function drawn(scene) {
  const found = new Map()
  for (const mesh of scene.children.filter((m) => m.visible))
    for (let k = 0; k < mesh.count; k++) {
      const [x, z] = [12, 14].map((n) => mesh.instanceMatrix.array[16 * k + n])
      const key = [x + mesh.position.x, z + mesh.position.z].map((v) => v.toFixed(2)).join()
      assert.ok(!found.has(key), `${key} is drawn twice`)
      found.set(key, mesh.geometry.index.count / 3)
    }
  return found
}

test('Every blade that can stand is drawn, once, wherever the visitor goes', () => {
  const { scene, show } = lawn()
  const eye = new T.Vector3()
  for (const at of [
    [200, 1.62, -200],
    [200.2, 1.62, -200.1],
    [231, 1.62, -214],
    [231, 9, -214],
    [200, 1.62, -200],
    [183.6, 1.62, -182.9],
  ]) {
    show(eye.set(...at))
    const seen = drawn(scene)
    for (let i = Math.floor((at[0] - 42) / cell); i * cell < at[0] + 42; i++)
      for (let j = Math.floor((at[2] - 42) / cell); j * cell < at[2] + 42; j++)
        for (let k = 0; k < tiles * tiles; k++) {
          const x = (i + ((k % tiles) + 0.5) / tiles) * cell,
            z = (j + (Math.floor(k / tiles) + 0.5) / tiles) * cell
          if (i * cell < 126 || j * cell < -300 || (j + 1) * cell > -156) continue
          if ([-0.4, 0.4].some((a) => [-0.4, 0.4].some((b) => inMoserFloor(x + a, z + b)))) continue
          const flat = Math.hypot(...[x - at[0], z - at[2]].map((v) => Math.max(0, Math.abs(v) - 0.27)))
          const away = Math.hypot(flat, at[1] - 0.03)
          if (away >= 40) continue
          const own = seen.get([x, z].map((v) => v.toFixed(2)).join()) ?? 0
          assert.ok(own >= blades * standing(away) - 1, `${own} blades ${away.toFixed(1)} m away`)
        }
  }
  show(eye.set(0, 1.62, 0))
  assert.equal(drawn(scene).size, 0)
})

test('The shader lets blades down as they are left out', () => {
  const shader = Function('away', 'pow', 'min', 'return ' + standingGLSL)
  for (let away = 0.1; away < 45; away += 0.1)
    assert.ok(Math.abs(shader(away, Math.pow, Math.min) - standing(away)) < 1e-9)
})
