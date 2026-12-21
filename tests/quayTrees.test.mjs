import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { grove } from '../src/foliage.ts'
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
  const scene = new T.Scene()
  const advance = grove(
    scene,
    { atlas: new T.Texture(), blades: new T.Texture(), surface: new T.Texture(), bark: new T.Texture() },
    trees,
  )
  // Admit all near tips in small clusters. Test entire physical triangles,
  // including overhang beyond a branch centre and clearance for wind.
  const frustum = new T.Frustum()
  for (const plane of frustum.planes) plane.constant = 1000
  const matrix = new T.Matrix4(),
    tri = new T.Triangle(),
    p = new T.Vector3()
  const inspected = new Set()
  for (const site of trees) {
    advance(0, new T.Vector3(site.x, 1.72, site.z), frustum)
    for (const mesh of scene.children) {
      const {
        index,
        attributes: { position },
      } = mesh.geometry
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        if (Math.abs(matrix.elements[12] - site.x) > 0.001) continue
        inspected.add(site.x + '-' + mesh.castShadow)
        for (let k = 0; k < index.count; k += 3) {
          for (const [j, corner] of [tri.a, tri.b, tri.c].entries()) {
            corner.fromBufferAttribute(position, index.getX(k + j)).applyMatrix4(matrix)
          }
          // Use the uppermost triangle centres in the core seen from
          // Invalides. The atlas is transparent at the outside corners.
          if (mesh.castShadow) {
            tri.getMidpoint(p).project(camera)
            for (const [n, [u]] of targets.entries())
              if (Math.abs(1280 * (1 + p.x) - u) < 30)
                skyline[n] = Math.min(skyline[n], 949.5 * (1 - p.y))
          }
          assert.ok(
            !walls.some((w) => w.intersectsTriangle(tri)),
            'Canopy enters the roof at x=' + site.x,
          )
        }
      }
    }
  }
  assert.equal(inspected.size, 2 * trees.length)
  console.log('A73764X canopy top y', skyline.map(Math.round))
  targets.forEach(([, v], i) =>
    assert.ok(Math.abs(skyline[i] - v) < 16, 'Crown drift ' + i + ' ' + skyline[i]),
  )
})
