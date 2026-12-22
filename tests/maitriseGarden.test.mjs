import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3, MeshBasicMaterial, Matrix4, Raycaster } from 'three'
import { group, flush } from '../src/kit.ts'
import { maitriseTrim } from '../src/maitriseTrim.ts'
import { maitriseGardenHeight, inMaitriseGarden, terrace } from '../src/maitriseGarden.ts'

const scene = new Scene()
group(40.9, 0, 228.89, 0, maitriseTrim)
flush(scene, new MeshBasicMaterial())
scene.updateMatrixWorld()

const down = new Raycaster()
function surface(x, z, y = 2) {
  down.set(new Vector3(x, y, z), new Vector3(0, -1, 0))
  return down.intersectObject(scene)[0]?.point.y ?? 0
}
test('The six edges of the garden stair and the south flight support the walking path', () => {
  function verify(x, z) {
    assert.ok(!inMaitriseGarden(x, z), `blocked at ${x},${z}`)
    const floor = surface(x, z)
    assert.ok(Math.abs(floor - maitriseGardenHeight(x, z)) < 0.067, `height at ${x},${z}`)
    return floor
  }
  for (const z of [206, 208.1, 210.2]) {
    for (let i = 0; i < 6; i++)
      assert.ok(Math.abs(verify(43.57 + 0.3 * i, z) - ((i + 1) * 0.8) / 6) < 1e-4)
    for (let x = 43.12; x < terrace.rear - 0.1; x += 0.137) verify(x, z)
  }
  for (const x of [52.3, 54.9]) for (let z = 199.2; z < 238; z += 0.13) verify(x, z)
  for (const z of [198, 212, 215, 220, 233, 235.1]) assert.ok(Math.abs(verify(58.55, z) - 0.8) < 1e-5)
})
test('June urns sit on closed plinths outside the stair. Rails and planting remain solid', () => {
  const vases = scene.children.filter((m) => m.geometry.name === 'Terrace urn')
  const axes = []
  for (const m of vases)
    for (let i = 0; i < m.count; i++) {
      const matrix = new Matrix4()
      m.getMatrixAt(i, matrix)
      const { x, y, z } = new Vector3().setFromMatrixPosition(matrix)
      axes.push(z)
      assert.ok(Math.abs(x - 45.03) < 0.001 && Math.abs(y - 1.075) < 0.001)
      assert.ok(inMaitriseGarden(x, z))
      assert.ok(Math.abs(surface(x, z, y + 0.1) - y) < 0.001)
      down.set(new Vector3(x + 0.32, 3, z), new Vector3(0, -1, 0))
      assert.ok(Math.abs(down.intersectObject(m)[0].point.y - 2.351) < 0.002)
    }
  assert.equal(axes.length, 2)
  assert.ok(Math.abs(Math.abs(axes[0] - axes[1]) - 7.05) < 0.001)
  for (const [x, z] of [
    [45.03, 200],
    [45.03, 216],
    [41.38, 216.78],
    [43.49, 215.03],
    [38.87, 218.17],
    [43.33, 205.21],
    [43.33, 211],
  ])
    assert.ok(inMaitriseGarden(x, z))
})

test('The southern ornament stands on the axis of the stair, behind the urn railing from the reverse station', () => {
  const x = 35.98,
    z = 208.12
  assert.ok(Math.abs(surface(x, z, 4) - 3.16) < 0.045)
  assert.ok(Math.abs(surface(x + 0.375, z) - 0.48) < 0.001)
  assert.ok(inMaitriseGarden(x, z))
  for (let i = 0; i < 40; i++) {
    const a = (Math.PI * i) / 20
    const X = x - 0.419 + 1.7 * Math.cos(a),
      Z = z + 0.526 + 2.9 * Math.sin(a)
    assert.ok(surface(X, Z) > 0 && inMaitriseGarden(X, Z))
  }
  for (let Z = 203; Z <= 215; Z += 0.125) {
    assert.ok(!inMaitriseGarden(32.8, Z))
    assert.ok(!inMaitriseGarden(40, Z) || Z >= 212.98)
  }
  // Two June lenses. The low point is blocked by a red rail or stile,
  // while the higher part of the same object clears it.
  function arrival(eye, y) {
    const to = new Vector3(x, y, z).sub(eye)
    const ray = new Raycaster(eye, to.normalize())
    return ray.intersectObject(scene)[0]?.point.x
  }
  const reverse = new Vector3(55.40277, 2.425049, 197.276573)
  assert.ok(Math.abs(arrival(reverse, 2.9) - x) < 0.5)
  assert.ok(Math.abs(arrival(reverse, 0.94) - 45.03) < 0.12)
  assert.ok(Math.abs(arrival(new Vector3(34.267232, 1.800967, 192.196745), 2.9) - x) < 0.5)
})
