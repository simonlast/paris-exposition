import { courtFloor } from '../src/places/clichy/clichySites.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3, MeshBasicMaterial, Matrix4, Raycaster } from 'three'
import { group, flush } from '../src/kit/kit.ts'
import { maitriseTrim } from '../src/places/maitrise/maitriseTrim.ts'
import {
  maitriseGardenHeight,
  inMaitriseGarden,
  terrace,
  thirdJar,
} from '../src/places/maitrise/maitriseGarden.ts'
import { lawnNude } from '../src/kit/sculptureSites.ts'

const scene = new Scene()
group(40.9, 0, 226, 0, maitriseTrim)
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
    assert.ok(Math.abs(floor - maitriseGardenHeight(x, z)) < 0.082, `height at ${x},${z}`)
    return floor
  }
  for (const z of [203.1, 205.2, 207.3]) {
    for (let i = 0; i < 6; i++)
      assert.ok(
        Math.abs(verify(43.57 + 0.3 * i, z) - (courtFloor + ((i + 1) * (0.8 - courtFloor)) / 6)) < 1e-4,
      )
    // Nothing stands on the landing: the mast of June had gone by September.
    for (let x = 43.12; x < terrace.rear - 0.1; x += 0.137) verify(x, z)
  }
  assert.ok(!inMaitriseGarden(51.6, 205.8))
  for (const x of [54.5, 54.9]) for (let z = 197; z < 235; z += 0.13) verify(x, z)
  for (const z of [197, 209, 212, 217, 230, 232.2]) assert.ok(Math.abs(verify(58.55, z) - 0.8) < 1e-5)
})
test('Three June urns sit on closed plinths outside the stair. Rails and planting remain solid', () => {
  const vases = scene.children.filter((m) => m.geometry?.name === 'Terrace urn')
  const axes = []
  for (const m of vases)
    for (let i = 0; i < m.count; i++) {
      const matrix = new Matrix4()
      m.getMatrixAt(i, matrix)
      const { x, y, z } = new Vector3().setFromMatrixPosition(matrix)
      axes.push(z)
      // The third one stands lower, at the corner of the pavilion (A45532S).
      const third = Math.abs(z - thirdJar.z) < 0.001
      assert.ok(
        Math.abs(x - (third ? thirdJar.x : 45.03)) < 0.001 &&
          Math.abs(y - (third ? 0.972 : 1.075)) < 0.001,
      )
      assert.ok(inMaitriseGarden(x, z))
      assert.ok(Math.abs(surface(x, z, y + 0.1) - y) < 0.001)
      down.set(new Vector3(x + 0.37, 3, z), new Vector3(0, -1, 0))
      assert.ok(Math.abs(down.intersectObject(m)[0].point.y - y - 1.345) < 0.002)
    }
  assert.equal(axes.length, 3)
  axes.sort()
  assert.ok(Math.abs(Math.abs(axes[0] - axes[1]) - 7.05) < 0.001)
  for (const [x, z] of [
    [45.03, 199],
    [45.03, 213.1],
    [41.38, 213.89],
    [43.49, 212.14],
    [38.87, 215.28],
    [43.33, 202.32],
    [43.33, 208.1],
  ])
    assert.ok(inMaitriseGarden(x, z))
})

test('The southern ornament stands on the axis of the stair, behind the urn railing from the reverse station', () => {
  // The stone nude is a cast. Only the block she stands on is drawn here.
  const { x, z } = lawnNude
  assert.ok(Math.abs(surface(x, z, 4) - lawnNude.block) < 0.001)
  assert.ok(inMaitriseGarden(x, z))
  // It stands near the eastern edge of the great lawn, which fills the court
  // to the west and leaves the walk before the stair open.
  for (const [X, Z] of [
    [35.2, 199],
    [33, 211],
    [28, 205],
    [25, 214],
  ])
    assert.ok(surface(X, Z) > 0 && inMaitriseGarden(X, Z), `lawn at ${X},${Z}`)
  for (let Z = 200; Z <= 209; Z += 0.125) assert.ok(!inMaitriseGarden(40, Z), `walk at ${Z}`)
  // Two June lenses. The low point is blocked by a red rail or stile,
  // while the higher part of the same object clears it.
  function arrival(eye, y) {
    const to = new Vector3(x, y, z).sub(eye)
    const ray = new Raycaster(eye, to.normalize())
    return ray.intersectObject(scene)[0]?.point.x
  }
  // Nothing stands between the lens and her head.
  function clear(eye, y) {
    const to = new Vector3(x, y, z).sub(eye)
    const hit = new Raycaster(eye, to.clone().normalize()).intersectObject(scene)[0]
    return !hit || hit.distance > to.length() - 0.5
  }
  const reverse = new Vector3(55.704, 2.506, 194.73)
  assert.ok(clear(reverse, 2.9))
  assert.ok(Math.abs(arrival(reverse, 1.12) - 45.03) < 0.13)
  assert.ok(clear(new Vector3(34.417, 1.367, 188.6), 2.9))
})
