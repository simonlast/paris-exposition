import * as T from 'three'
import assert from 'node:assert/strict'
import { farBank, northEdge } from '../src/world/model.ts'

// Reuse the assembled scene and full-district ray probe in abutmentSightlines.
export function checkNortheast(first, { walkable, standHeight }, mesh) {
  const k = Math.hypot(1, 0.1)
  const site = (u, d, y = 1.72) => new T.Vector3((u - 0.1 * d) / k, y, -56 - (d + 0.1 * u) / k)
  const down = (u, d) => first(site(u, d), site(u, d, -8))?.point.y
  const clear = (u, d) => {
    const { x, z } = site(u, d)
    return walkable(x, z)
  }
  // Wherever a visitor can stand, the floor of the scene is under their feet.
  const footed = (u, d, reach) => {
    const { x, z } = site(u, d)
    return !clear(u, d) || Math.abs(standHeight(x, z) - down(u, d)) < reach
  }
  assert.ok(mesh && mesh.geometry.index.count / 3 < 10000)
  // Sampling both the old bank line and the apron's interior exposes a
  // retained high block, an unsupported upper walk or a water gap.
  for (const u of [28, 32, 36, 45, 51]) {
    for (const d of [0.2, 8, 11]) {
      // (28,11) is inside the NE pedestal. Check the adjacent floor.
      const x = u === 28 && d === 11 ? 29 : u
      assert.ok(footed(x, d, 0.1) && Math.abs(down(x, d) + 6) < 0.16, 'NE deck at ' + [x, d])
    }
  }
  // Check the narrow wedge where the skewed coping slab meets the
  // square lamp bed, then the pavement on each side of the join.
  for (const [u, d] of [
    [27.001, -0.79],
    [27.018, -0.08],
    [26.8, 0.5],
    [27.2, 0.5],
    // Just behind the coping, which covers a foot of the low platform's edge.
    [38, 0.4 - northEdge(38)],
  ]) {
    const hit = first(site(u, d, -5.5), site(u, d, -6.1))
    assert.ok(hit?.object === mesh && Math.abs(hit.point.y + 5.965) < 0.005, 'NE paving at ' + [u, d])
  }
  // Look toward the solid support at (28,11) from both measured faces.
  assert.ok(!clear(28, 11))
  for (const y of [-5.2, -2.7, -0.08]) {
    const river = first(site(27, 8, y), site(27, 11, y))
    const east = first(site(30, 11, y), site(28, 11, y))
    assert.ok(river?.object === mesh && Math.abs(river.distance - 1.39) < 0.08, 'NE river face at ' + y)
    assert.ok(east?.object === mesh && Math.abs(east.distance - 1.66) < 0.08, 'NE end face at ' + y)
  }
  for (const [u, d] of [
    [29, 13.05],
    [31, 14.25],
    [33, 16.25],
    [35, 22.1],
    [41, 22.1],
    [47, 22.1],
  ]) {
    assert.ok(down(u, d) > 0.85 && !clear(u, d), 'Missing guard at ' + [u, d])
    assert.ok(Math.abs(down(u, d + 2)) < 0.06 && clear(u, d + 2), 'Upper walk at ' + [u, d + 2])
  }
  // IGN grade controls. Cover both landings and each sloping flight.
  for (const [u, y] of [
    [35.3, -0.53],
    [38.5, -1.81],
    [41.3, -3.03],
    [43.5, -3.81],
    [46.1, -4.83],
    [49, -5.59],
  ]) {
    assert.ok(Math.abs(down(u, 19.7) - y) < 0.2, 'NE grade at ' + u)
    assert.ok(clear(u, 19.7) && footed(u, 19.7, 0.2), 'NE stairs shut, or a visitor floats at ' + u)
  }
  // Check the rail foundation below the tread line and the plot 62 return.
  for (const u of [36.5, 41.5, 45.7]) {
    const hit = first(site(u, 15, -5.3), site(u, 18.5, -5.3))
    assert.ok(hit?.object === mesh, 'Unsupported cheek at ' + u + ': ' + hit?.object.name)
  }
  // Nearer the river the low platform runs on under the terraces of the Japanese
  // restaurant and Austria, and in the open to its round end at `farBank.quay`
  // (plan VI, D-117_0024).
  const across = first(site(28, 6, -3), site(143, 6, -3))
  assert.ok(!across, 'Low platform shut at ' + across?.distance + ' m: ' + across?.object.name)
  for (const [u, floor] of [
    [80, true],
    [112, true],
    [farBank.quay - 1, true],
    [farBank.quay + 3, false],
  ])
    assert.equal(!!first(site(u, 6, -5), site(u, 6, -6.3)), floor, 'Low platform at ' + u)
}
