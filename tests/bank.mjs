import { riverBehindBank, riverThroughStreet } from '../src/renderer/riverCamera.ts'
import { landEast, landWest, southTurn } from '../src/archive/surveys/bridgeSurvey.ts'
import { court } from '../src/places/south/gardenSites.ts'
import { farBank, invalidesRoad, westApron } from '../src/world/model.ts'
import assert from 'node:assert/strict'
import { overLine } from '../src/places/outer/quayLinePlan.ts'
import { well as moserWell } from '../src/places/outer/moserPlan.ts'
import { clichyCourt, clichyFloor } from '../src/ground/clichyFloor.ts'
import { valley } from '../src/world/sunkenGarden.ts'
import * as T from 'three'
// Call in geometry.mjs on the assembled district. The four inside planes
// use a 30 mm setback on the high wall faces and clear every opening.
export function checkBankShadows(scene, openings) {
  assert.deepEqual(openings, [
    // The low platform runs on under the terraces of Japan and Austria.
    [-216, 108.3],
    // The low quay runs on past plots 54 and 53 to the bend by the Concorde.
    [westApron.start, 340],
    // The low quay of the right bank runs from West Africa to the Pont des Invalides.
    [-850, -252],
  ])
  checkBankCoverage(scene)
  const [north, south, quay] = openings
  // East of the terraces the land steps back behind the tram's ledge.
  assert.equal(north[1], farBank.start)
  // On the left bank the opening runs up to the bend itself.
  assert.equal(south[1], southTurn)
  const walls = [
    [-1, -landWest, quay[0]],
    [-1, quay[1], invalidesRoad[0]],
    // Under the road, which closes the 26 cm above it.
    [-1, ...invalidesRoad, 0.26],
    [-1, invalidesRoad[1], north[0]],
    [1, -landWest, south[0]],
  ]
  const runs = walls.map(([, a, b]) => b - a)
  const slabs = []
  const m = new T.Matrix4(),
    size = new T.Vector3()
  for (const o of scene.children) {
    if (!o.isInstancedMesh || !o.material.userData.bankShadow) continue
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      size.setFromMatrixScale(m)
      if (
        // An end may stand 2 cm out from the ground behind it.
        runs.some((run) => size.x - run > -0.001 && size.x - run < 0.021) &&
        walls.some(([, , , low = 0]) => size.y + low - 9 > -0.001 && size.y + low - 9 < 0.011) &&
        Math.abs(size.z - 1.46) < 0.001
      )
        slabs.push(m.clone().invert())
    }
  }
  assert.equal(slabs.length, walls.length)
  for (const [side, west, east, low = 0] of walls) {
    const a = west + (west === -landWest ? 1.01 : 0.01),
      b = east - 0.01
    // A convex box containing all four corners contains the rectangle.
    const corners = []
    for (const u of [a, b])
      for (const y of [-8.99, -0.01 - low]) {
        const x = (u - side * 0.02985112) / 1.00498756
        corners.push(new T.Vector3(x, y, side * 55.7 - 0.1 * x))
      }
    assert.ok(
      slabs.some((inv) =>
        corners.every((p) =>
          p
            .clone()
            .applyMatrix4(inv)
            .toArray()
            .every((n) => Math.abs(n) < 0.5),
        ),
      ),
      'Bank shadow exceeds wall ' + [side, a, b],
    )
  }
  // Concorde. The pre-widening crossing has five clear masonry spans.
  // Sight through each at y=-5, then check both faces of every pier.
  const near = (b, u) =>
    new T.Vector3(
      444.8 + (0.398 * b + u) / Math.hypot(1, 0.398),
      -5,
      (0.398 * u - b) / Math.hypot(1, 0.398),
    )
  const ray = new T.Raycaster()
  ray.far = 24
  for (const b of [-62, -48, -32, -17, 0, 17, 32, 48, 62]) {
    const pier = Math.abs(b) === 48 || Math.abs(b) === 17
    for (const side of [-1, 1]) {
      const start = near(b, 12 * side)
      ray.set(start, near(b, 0).sub(start).normalize())
      const hit = ray.intersectObjects(scene.children, false)[0]
      assert.ok(
        pier ? hit && hit.distance > 3 && hit.distance < 5 : !hit,
        'Concorde station ' + [b, side],
      )
    }
  }
}

// Verify the analytic rejection against the assembled opaque slabs. Every sight
// line to the water must meet one of them. The land is open only round the sunken
// Vacherot garden, under Moser's canal and pool, and over the railway's cutting beside the
// amusement park, whose floors and walls close them lower down. The court of Place Clichy
// is a bent sheet, up to 18 cm deep, looked at from above first.
function checkBankCoverage(scene) {
  const solids = []
  const m = new T.Matrix4()
  for (const mesh of scene.children) {
    if (
      !mesh.isInstancedMesh ||
      !['BoxGeometry', 'PlaneGeometry'].includes(mesh.geometry.type) ||
      mesh.material.transparent ||
      !mesh.material.depthWrite
    )
      continue
    // The Cours Albert Ier is a level sheet up to its parapet. A sheet closes the
    // view down as a slab does.
    const top = mesh.geometry.type === 'BoxGeometry' ? 0.5 : 0
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      const size = new T.Vector3().setFromMatrixScale(m)
      if (size.x * size.z > 60) solids.push({ inv: m.clone().invert(), top })
    }
  }
  const { west, east, north, south } = clichyCourt
  const down = new T.Raycaster()
  down.far = 0.4
  for (const x of [west + 0.05, (west + east) / 2, east - 0.05])
    for (const z of [north + 0.05, south - 0.05]) {
      const floor = clichyFloor(x, z)
      down.set(new T.Vector3(x, floor + 0.2, z), new T.Vector3(0, -1, 0))
      assert.ok(down.intersectObjects(scene.children, false).length, 'No paving at ' + [x, z])
    }
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  let rejected = 0
  for (const x of [-750, -20, 8, 51.3, 104, 260])
    for (const z of [-500, -177, -142, -103, 103, 141, 169, 208.4, 500])
      for (const y of [0.9, 1.62, 2.42, 9]) {
        eye.position.set(x, y, z)
        // Views share most of the river. Each piece of it is checked once for an eye, all are under 60 m long.
        const checked = new Set()
        for (let turned = 0; turned < 8; turned++) {
          eye.rotation.y = (turned * Math.PI) / 4
          eye.updateMatrixWorld()
          const view = new T.Frustum().setFromProjectionMatrix(
            new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
          )
          if (!riverBehindBank(eye, view)) continue
          rejected++
          for (const sheet of riverThroughStreet(eye.position, view)) {
            if (checked.has(String(sheet))) continue
            checked.add(String(sheet))
            const [a, b, c, d] = sheet.map(([x, z]) => new T.Vector3(x, 0, z))
            for (let i = 0; i <= 3; i++)
              for (let j = 0; j <= 3; j++) {
                const at = a
                  .clone()
                  .lerp(b, j / 3)
                  .lerp(c.clone().lerp(d, j / 3), i / 3)
                if (Math.hypot(at.x - court.x, at.z - court.z) < court.half * 1.5) continue
                // The city covers the slivers beside the railway's cutting with ground of its own.
                if (overLine(at.x, at.z, 3)) continue
                // The sunken garden has its own floor below the street.
                if (
                  at.x > valley.west &&
                  at.x < valley.east &&
                  at.z > valley.north &&
                  at.z < valley.south
                )
                  continue
                if (at.x > west && at.x < east && at.z > north && at.z < south) continue
                if (
                  Math.abs(at.x - moserWell.x) < moserWell.long + 2.5 &&
                  Math.abs(at.z - moserWell.z) < moserWell.wide + 2.5
                )
                  continue
                assert.ok(
                  solids.some(({ inv, top }) => {
                    const p = at.clone().applyMatrix4(inv)
                    return Math.abs(p.x) < 0.5 && Math.abs(p.z) < 0.5 && Math.abs(p.y - top) < 0.01
                  }),
                  'Missing solid bank ' + [x, y, z] + ' at ' + [at.x.toFixed(1), at.z.toFixed(1)],
                )
              }
          }
        }
      }
  assert.ok(rejected > 30)
}
