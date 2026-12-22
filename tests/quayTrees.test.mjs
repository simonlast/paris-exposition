import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { drawn, everything, plot } from './plants.mjs'
import { upstreamCrown, upstreamRow } from '../src/quayTrees.ts'
import { matches } from '../src/matches.ts'
import { groundHeight, places, rad } from '../src/model.ts'

test('A73764X · upstream crowns register above the arch and clear both stained-glass pavilions', () => {
  const trees = [...Object.values(upstreamRow), upstreamCrown]
  const m = matches.find((m) => m.id === 'A73764X')
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.updateMatrixWorld()
  const targets = [
    [1330, 734],
    [1490, 723],
    [1670, 745],
  ]
  const skyline = targets.map(() => Infinity)
  const walls = places
    .filter((p) => ['53', '54'].includes(p.ref))
    .map(({ x, z, w, d, h }) =>
      new T.Box3(
        new T.Vector3(x - w / 2, 0, z - d / 2),
        new T.Vector3(x + w / 2, h, z + d / 2),
      ).expandByScalar(0.4),
    )
  assert.equal(walls.length, 2)
  const { scene, advance } = plot(trees)
  // Test entire triangles of the finest leaves, including overhang and
  // clearance for wind, one tree at a time.
  const p = new T.Vector3()
  for (const site of trees) {
    advance(
      0,
      new T.Vector3(site.x, 1.72, site.z),
      everything,
      (box) => !box.containsPoint(new T.Vector3(site.x, 3, site.z)),
    )
    let count = 0
    for (const { mesh, tri } of drawn(
      scene,
      (m) => m.name.endsWith('leaves') || m.name.endsWith('twigs'),
    )) {
      count++
      // The middle of a leaf counts, not its transparent corners.
      tri.getMidpoint(p).project(camera)
      for (const [n, [u]] of targets.entries())
        if (Math.abs(1280 * (1 + p.x) - u) < 30) skyline[n] = Math.min(skyline[n], 949.5 * (1 - p.y))
      assert.ok(
        !walls.some((w) => w.intersectsTriangle(tri)),
        'Canopy enters the roof at x=' + site.x + ' ' + mesh.name,
      )
    }
    assert.ok(count > 1000)
  }
  console.log('A73764X canopy top y', skyline.map(Math.round))
  targets.forEach(([, v], i) =>
    assert.ok(Math.abs(skyline[i] - v) < 16, 'Crown drift ' + i + ' ' + skyline[i]),
  )
})
