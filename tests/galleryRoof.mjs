import assert from 'node:assert/strict'
import * as T from 'three'
import { shoes } from '../src/places/bridge/shops/cecilPlan.ts'
import { potter } from '../src/places/bridge/shops/jourdainPlan.ts'
import { decorator } from '../src/places/bridge/shops/herbstPlan.ts'
import { centralAt, deck, galleryAt, portals, westAxis } from '../src/world/model.ts'
import { lens } from '../tools/lens.mjs'
export { lens }

// The two standard returns butt on the mid-plane of each pair. Check the
// assembled edges after station scaling and displacement of the Lina shop.
function checkGalleryJoints(scene) {
  const boxes = [],
    t = new T.Matrix4()
  for (const mesh of scene.children) {
    if (!mesh.isInstancedMesh || mesh.geometry.type !== 'BoxGeometry') continue
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, t)
      const e = t.elements
      if (Math.abs(e[5] - 4.2) < 1e-5 || Math.abs(e[5] - 3.788) < 1e-5 || Math.abs(e[5] - 0.222) < 1e-5)
        boxes.push({ x: e[12], z: e[14], half: Math.abs(e[2]) / 2, depth: Math.abs(e[8]) })
    }
  }
  let count = 0
  for (const x of [-14, -8.5, 8.5, 14])
    for (const sign of [-1, 1]) {
      const p = galleryAt(sign, x).piers
      for (let j = 0; j < 3; j++) {
        // Bespoke shopfronts replace four standard pairs.
        if ((x === -8.5 && j === (sign > 0 ? 0 : 1)) || (x === 14 && sign < 0 && j === 0)) continue
        if (x === 8.5 && sign < 0 && j === 2) {
          const centre = -(p[2] + p[3]) / 2
          const pier = boxes.filter((b) => Math.abs(b.z - centre) < 1e-5 && Math.abs(b.x - 8.874) < 1e-5)
          assert.equal(pier.length, 1)
          // Read in metres from the plate of the two shops. src/places/bridge/shops/reinePlan.ts
          assert.ok(Math.abs(pier[0].half - 0.236) < 1e-5)
          continue
        }
        const mid = (sign * (p[j] + p[j + 1])) / 2
        for (const depth of [0.762, 0.833]) {
          const pair = boxes.filter(
            (b) =>
              Math.abs(b.x - x) < 0.5 && Math.abs(b.z - mid) < 1.5 && Math.abs(b.depth - depth) < 1e-5,
          )
          const where = 'Gallery joint ' + [x, mid, depth]
          assert.equal(pair.length, 2, where)
          const [left, right] = pair.sort((a, b) => a.z - b.z)
          assert.ok(
            Math.abs(left.z + left.half - mid) < 0.00001 &&
              Math.abs(right.z - right.half - mid) < 0.00001,
            where,
          )
          count++
        }
      }
    }
  assert.equal(count, 40)
}

export function checkGalleryRoof(scene) {
  checkGalleryJoints(scene)
  checkSouthEast(scene)
  checkEastFrames(scene)
  checkFirstWestPair(scene)
  checkCentralRoof(scene)
  const ray = new T.Raycaster()
  const hit = () => ray.intersectObjects(scene.children, false)[0]?.point
  const delza = lens('A45530')
  const rol = lens('751')
  const row = (x, y, z) => (1 - new T.Vector3(x, y, z).project(rol).y) * (6167 / 2)
  for (const side of [-1, 1]) {
    ray.layers.set(side > 0 ? 1 : 2)
    const x = 11.25 * side
    // Cast normal to each inclined soffit from the walkway side. These are
    // actual first hits, including the return beneath the first row of lights.
    const { opening, axis: center } = centralAt(side)
    const { half, flat, high, spring } = opening
    const slope = Math.atan2(high - spring, half - flat)
    const cs = Math.cos(slope),
      sn = Math.sin(slope)
    const inward = new T.Vector3(0, cs, -side * sn)
    const surface = (s, w, facing = side) => {
      const normal = facing === side ? inward : new T.Vector3(0, cs, -facing * sn)
      const p = new T.Vector3(
        x + facing * w,
        deck(0, center) + spring + sn * s,
        center + facing * (cs * s - half),
      )
      ray.set(p.addScaledVector(normal, -0.22), normal)
      const contact = ray.intersectObjects(scene.children, false)[0]
      assert.ok(contact, `Missing underside at ${side}, ${s}, ${w}`)
      return [0.22 - contact.distance, contact.point, contact]
    }
    // Both slopes use the same full board. From either spring the motif
    // must grow uphill, with opposite transverse directions in world space.
    const boards = [-1, 1].map((facing) => {
      const hit = (s, w) => surface(s, w, facing)[2]
      const lo = hit(2.21, -1.31),
        hi = hit(2.81, -1.31)
      const left = hit(2.51, -1.46),
        right = hit(2.51, -1.16)
      for (const sample of [lo, hi, left, right]) {
        assert.equal(sample.object.geometry.name, 'Painted soffit')
        assert.equal(sample.instanceId, lo.instanceId)
      }
      assert.ok(hi.uv.y - lo.uv.y > 0.42, 'Paint climbs from springing')
      assert.ok(right.uv.x - left.uv.x > 0.31, 'Two slopes turned in plan')
      return lo.object
    })
    assert.ok(boards[0] === boards[1], 'Full painted panels share one draw')
    for (const [s, w, d] of [
      [1.12, 0.2, side < 0 ? 0.0545 : 0.038],
      [1.12, 0, side < 0 ? 0.0377 : 0.0548],
      [1.12, 0.655, 0.054],
      [1.12, 0.689, 0.074],
      [1.12, 0.77, 0.067],
      [1.68, 0, 0.052],
      [0.14, 0, 0.052],
      [0.14, 0.655, 0.054],
      [0.14, 2.455, 0.091],
    ]) {
      const [actual] = surface(s, w)
      assert.ok(Math.abs(actual - d) < 0.002, `Soffit at ${side}, ${s}, ${w} projects ${actual}`)
    }
    const z = center - side * half
    ray.set(new T.Vector3(x, deck(0, z) + 4.245, z + side * 0.24), new T.Vector3(0, 0, -side))
    const arris = (hit()?.z - z) * side
    assert.ok(arris > 0.099 && arris < 0.102, `Missing impost thread at ${side}, ${arris}`)
    const camera = side > 0 ? delza : lens('A47154')
    // Withhold the painted-board centres from the lamp fit. Native targets
    // are diagonal intersections of the quadrilaterals in soffit/check.py.
    const panels =
      side > 0
        ? [
            [2.51, 1.31, 1171, 471],
            [2.51, -1.31, 746, 521],
            [0.98, 0, 1047, 746],
          ]
        : [
            [2.51, -1.31, 2293, 339],
            [0.98, 0, 2312, 605],
          ]
    let sum = 0
    for (const [s, w, u, v] of panels) {
      const [, , { object, instanceId }] = surface(s, w)
      assert.equal(object.geometry.name, 'Painted soffit')
      const m = new T.Matrix4()
      object.getMatrixAt(instanceId, m)
      const q = new T.Vector3(0, -0.5, 0).applyMatrix4(m.premultiply(object.matrixWorld)).project(camera)
      sum += (1280 * (1 + q.x) - u) ** 2 + (950 * (1 - q.y) - v) ** 2
    }
    const panelRMS = Math.sqrt(sum / panels.length)
    assert.ok(panelRMS < (side > 0 ? 38 : 73), `Soffit centres ${side} RMS ${panelRMS} px`)
    // A73764X x406–465. Check the near edge, centre and far edge of the
    // dark strip, separately from the carved crown above the flat soffit.
    if (side < 0) {
      const far = lens('A73764X')
      for (const [px, y] of [
        [-13.99, 748.3],
        [-11.25, 751.5],
        [-8.51, 753.9],
      ]) {
        ray.set(new T.Vector3(px, 5, center), new T.Vector3(0, 1, 0))
        const row = 949.5 * (1 - hit().project(far).y)
        assert.ok(Math.abs(row - y) < 2.5, `Western soffit at ${px} projects to row ${row}`)
      }
    }
    const rows =
      side > 0
        ? [
            [
              [784, 865],
              [973, 852],
              [1173, 837],
              [1387, 822],
            ],
            [
              [699, 679],
              [892, 660],
              [1101, 640],
              [1325, 613],
            ],
            [
              [572, 417],
              [778, 383],
              [998, 355],
              [1237, 317],
            ],
          ]
        : [
            [
              [2037, 654],
              [2197, 679],
              [2371, 706],
            ],
            [
              [2145, 469],
              [2311, 500],
              [2473, 526],
            ],
            [[2296, 212]],
          ]
    const errors = rows.flatMap((row, i) =>
      row.map(([u, v], k) => {
        const [d, tip] = surface([0.35, 1.68, 3.34][i], (k - 1.5) * 1.31)
        assert.ok(d > 0.106 && d < 0.115, `Missing soffit bulb at ${side}, ${i}, ${k}`)
        const q = tip.addScaledVector(inward, 0.033).project(camera)
        return (1280 * (1 + q.x) - u) ** 2 + (950 * (1 - q.y) - v) ** 2
      }),
    )
    const rms = Math.sqrt(errors.reduce((a, b) => a + b) / errors.length)
    assert.ok(rms < (side > 0 ? 35 : 67), `Soffit lights ${side} RMS ${rms} px`)
    for (const sign of [-1, 1]) {
      for (const [i, station] of galleryAt(sign, x).piers.entries()) {
        const z = station * sign
        const y = deck(x, z)
        function top(offset, dx = 0) {
          ray.set(new T.Vector3(x + dx, 15, z + offset), new T.Vector3(0, -1, 0))
          return hit()?.y - y
        }
        const ridge = top(0)
        const crest = sign > 0 ? [10.22, 9.2, 8.31, 7.41, 7.32] : [10.25, 9.2, 8.31, 7.41, 7.32]
        const level = side < 0 ? crest[i] : [10.37, 9.4, 8.65, 7.7, 7.45][i]
        const scale = (level - y) / 8.92
        if (side > 0 && sign < 0 && i < 4) {
          // At the corner nearest the camera, sample the upper crest,
          // projecting lip and held-out visor through the actual geometry.
          const row = (dx, dz) => {
            const h = top(dz, dx)
            const p = new T.Vector3(x + dx, y + h, z + dz).project(delza)
            return (1 - p.y) * 950
          }
          const crestRow = row(3.13, 0.47)
          const lipRow = row(3.46, 0.75)
          const target = [316, 795, 1023, 1170][i]
          const lip = [369, 839, 1056, 1201][i]
          assert.ok(Math.abs(crestRow - target) < [26, 15, 15, 18][i], 'Eastern crown at ' + z)
          assert.ok(Math.abs(lipRow - lip) < [17, 18, 18, 32][i], 'Eastern cornice at ' + z)
          // Upwards from above the arch moulding, which ends under the lamp,
          // a ray into the visor should hit the rolled lower edge before
          // the main capital.
          ray.set(new T.Vector3(14.656, y + 6.8 * scale, z + 0.855), new T.Vector3(0, 1, 0))
          const hood = hit()
          assert.ok(hood && Math.abs(hood.y - y - 7.115 * scale) < 0.004)
          const visor = (1 - hood.project(delza).y) * 950
          assert.ok(Math.abs(visor - [577, 995, 1144, 1260][i]) < 38, 'Eastern visor at ' + z)
          // The last eave must stand proud of the main roof. A shorter
          // cap loses it below the horizontal deck of the gallery. The deck
          // steps down at this pair, so the eave clears it as it does elsewhere.
          if (i === 3) {
            const rise = top(0.727) - top(1.55)
            assert.ok(rise > 0.015, 'Buried eastern eave')
            for (const dx of [-1.8, 0, 1.8])
              assert.ok(top(0, dx) > top(0.36, dx) && top(0.36, dx) > top(0.727, dx))
          }
        }
        const roof = (level - y) / 9.04
        const intoBay = (i === 3 || i === 5 ? -1 : 1) * sign
        const label = `Gallery at ${x},${z}`
        for (const dx of [-1.8, 1.8]) assert.ok(Math.abs(top(0, dx) - ridge) < 0.01, label)
        assert.ok(Math.abs(top(0.36 * intoBay) + 0.91 * (1 - roof) - 7.59 * roof) < 0.03, label)
        assert.ok(Math.abs(top(0.727 * intoBay) + 0.91 * (1 - roof) - 6.99 * roof) < 0.02, label)
        // Preserve the sky between piers in A73764X and A47104S.
        assert.ok(top(1.55 * intoBay) < 6.3, label)
        if (side < 0 && sign > 0 && i < 3) {
          if (i === 0) {
            // Heights at the crown and ridge, co-registered in 751 and A73764X.
            const outer = new T.Vector3(x - 3.25, y + top(0, -3.25), z)
            assert.ok(Math.abs((1 - outer.clone().project(rol).y) * 3083.5 - 1854) < 8)
            assert.ok(Math.abs((1 - outer.clone().project(lens('A73764X')).y) * 949.5 - 736) < 3)
            assert.ok(Math.abs(row(x, y + ridge, z) - 1953) < 8)
            const inner = new T.Vector3(x + 3.25, y + top(0, 3.25), z)
            assert.ok(Math.abs((1 - inner.project(lens('A47154')).y) * 950 - 152) < 32)
            // Both shoulders of the gable must overlap the rear scallop.
            for (const dz of [-0.178, 0.178]) {
              ray.set(new T.Vector3(x, 9.034, z + dz), new T.Vector3(1, 0, 0))
              const back = hit().x
              ray.set(new T.Vector3(-8.91, 9.034, z + dz), new T.Vector3(-1, 0, 0))
              const end = hit().x
              assert.ok(end - back > 0.004 && end - back < 0.45, 'Open S1 roof joint')
            }
          }
          const projected = row(x, y + ridge, z) - row(-14.5, y + top(0, -3.25), z)
          const measured = [1953 - 1854, 1945 - 1825, 1905 - 1766][i]
          assert.ok(Math.abs(projected - measured) < 12, `Rol 751 pier ${i} roof offset ${projected} px`)
        }
      }
    }
  }
  // The far-side crown behind the southern portal is clipped by the
  // black edge of Rol. Measure the surviving outline in both photographs.
  ray.layers.set(2)
  for (const [camera, halfWidth, halfHeight, controls] of [
    [
      rol,
      4235,
      3083.5,
      [
        [7520, 1545, 36],
        [7630, 1554, 38],
        [7710, 1549, 38],
        [7800, 1557, 38],
        [8000, 1275, 25],
        [8110, 1257, 25],
        [8200, 1249, 25],
        [8270, 1266, 30],
      ],
    ],
    [
      lens('A73764X'),
      1280,
      949.5,
      [
        [1663, 806, 7],
        [1677, 804, 7],
        [1685, 805, 7],
      ],
    ],
  ]) {
    for (const [x, y, tolerance] of controls) {
      for (const dy of [-tolerance, tolerance]) {
        ray.setFromCamera(new T.Vector2(x / halfWidth - 1, 1 - (y + dy) / halfHeight), camera)
        const p = hit()
        assert.equal(Boolean(p && p.z > 45 && p.z < 59), dy > 0, `SW profile at ${x},${y + dy}`)
      }
    }
  }
  // The outward S5 shaft has a longer fluted neck than the inner pier.
  // Probe the actual front surface rather than the instancing parameters.
  for (const [height, fluted] of [
    [4.85, true],
    [4.55, true],
    [4.18, false],
    [3.94, false],
  ]) {
    ray.set(new T.Vector3(-17, height, 56.56), new T.Vector3(1, 0, 0))
    const first = ray.intersectObjects(scene.children, false)[0]
    assert.ok(first && first.point.x < -14.81)
    assert.equal(
      first.object.geometry.type,
      fluted ? 'CylinderGeometry' : 'PlaneGeometry',
      'S5 at ' + height,
    )
  }
  // The eave must close against both end walls and the transverse roof.
  for (const x of [-13.55, -12.2, -11.25, -9.2]) {
    for (const z of [54.55, 55.74, 56.56, 57.32, 59.63, 60.34, 61.02]) {
      ray.set(new T.Vector3(x, 12, z), new T.Vector3(0, -1, 0))
      assert.ok(hit()?.y > 4.48, `Open SW roof at ${x},${z}`)
    }
  }
  // South approach from Lambert. Probe the built piers, not the nominal
  // plan. Both shoulders stay clear of the awning and the three windows
  // sit on a continuous base across the previously hollow recess.
  for (const s of [-1, 1]) {
    ray.set(new T.Vector3(-11.9 + s * 3.67, 2.46, 70), new T.Vector3(0, 0, -1))
    assert.ok(Math.abs(hit()?.z - 64.55) < 0.17)
    for (const z of [57.54, 59.7, 61.48, 62.16]) {
      ray.set(new T.Vector3(-11.25 + s * 6, 0.042, z), new T.Vector3(-s, 0, 0))
      assert.ok(Math.abs(hit()?.x - (-11.25 + s * 2.75)) < 0.08, 'Redfern base ' + [s, z])
    }
  }
  ray.layers.set(3)
  for (const dx of [-2.52, -1.7, 0, 1.7, 2.52]) {
    ray.set(new T.Vector3(-11.9 + dx, 1.64, 69), new T.Vector3(0, 0, -1))
    assert.ok(Math.abs(hit()?.z - 64.5) < 0.02, 'Redfern glazing ' + dx)
  }
  for (const s of [-1, 1]) {
    ray.set(new T.Vector3(-11.25 + s * 6, 1.64, 59.825), new T.Vector3(-s, 0, 0))
    assert.ok(Math.abs(hit()?.x - (-11.25 + s * 2.726)) < 0.01, 'Redfern lateral glazing')
  }
  // At Lina, the ridge should be visible between the pier and the curved coping.
  const lina = lens('A47154')
  ray.layers.set(2)
  for (const [x, y] of [
    [1125, 718],
    [1140, 720],
    [1160, 722],
  ]) {
    for (const dy of [-12, 12]) {
      ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - (y + dy) / 950), lina)
      const p = hit()
      assert.equal(Boolean(p && Math.abs(p.z - 22.61) < 0.5), dy > 0, `Lina roof at ${x},${y + dy}`)
    }
  }
  // A47154. Four pairs of lips on the street return. Find both
  // shoulders of each groove by depth, including the cut over the core.
  for (const [y, marks] of [
    [990, [1695, 1746, 1801, 1859]],
    [1230, [1696, 1748, 1803, 1862]],
    [1410, [1696, 1747, 1802, 1859]],
  ]) {
    for (const centre of marks) {
      const channel = []
      for (let x = centre - 14; x <= centre + 14; x += 2) {
        ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), lina)
        const p = hit()
        assert.ok(p && p.x > -8.5 && p.x < -8.39, 'Lina return contact at ' + x + ',' + y)
        if (p.x < -8.464) channel.push(x)
      }
      assert.ok(channel.length >= 3 && channel.length <= 10, 'Lina cut at ' + centre + ',' + y)
      const mid = (channel[0] + channel.at(-1)) / 2
      assert.ok(Math.abs(mid - centre) <= 6, 'Lina cut registration at ' + centre + ',' + y)
    }
  }
  // A45530. Follow the actual visible surface through the return, not
  // just the unoccluded geometry. A square core can bury the last fold.
  ray.layers.set(1)
  for (const [y, marks] of [
    [1174, [1550, 1580, 1610, 1635]],
    [1324, [1547, 1577, 1606, 1632]],
    [1580, [1544, 1572, 1600, 1625]],
  ]) {
    let previous = 0
    const peaks = []
    for (let x = 1535; x <= 1646; x += 2) {
      ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), delza)
      const p = hit()
      assert.ok(p && p.x > 13.984 && p.x < 14.122, 'DELZA return profile at ' + x + ',' + y)
      if (previous - p.x > 0.02) peaks.push(x - 2)
      previous = p.x
    }
    assert.equal(peaks.length, 4)
    assert.ok(
      peaks.every((x, j) => Math.abs(x - marks[j]) <= 10),
      'Check DELZA cuts at row ' + y,
    )
  }
}
// The A73764X section fixes the two peaks. Rol 751 sees through the
// intervening saddle to the first pier and the north-east sculpture.
function checkCentralRoof(scene) {
  const ray = new T.Raycaster()
  ray.layers.set(2)
  const west = scene.children.filter((o) => o.isMesh && o.layers.isEnabled(2))
  for (const [camera, w, h, tol, marks] of [
    [
      lens('751'),
      4235,
      3083.5,
      16,
      [
        [3810, 1884],
        [3900, 1874],
        // Farther right the corner of the first pier's cap stands in front.
        [3950, 1874],
      ],
    ],
    [
      lens('A73764X'),
      1280,
      949.5,
      7,
      [
        [375, 704],
        [430, 725],
        [483, 706],
      ],
    ],
  ]) {
    for (const [x, y] of marks)
      for (const sign of [-1, 1]) {
        ray.setFromCamera(new T.Vector2(x / w - 1, 1 - (y + sign * tol) / h), camera)
        const p = ray.intersectObjects(west, false)[0]?.point
        assert.equal(Boolean(p && Math.abs(p.z - westAxis) < 5), sign > 0, 'Central crest at ' + x)
      }
  }
  const masonry = west.filter((o) => o.geometry.type === 'ExtrudeGeometry')
  const down = new T.Vector3(0, -1, 0)
  const level = deck(0, westAxis)
  for (const sign of [-1, 1]) {
    const z = westAxis + sign * portals.central.crown
    for (const dx of [-2.8, -2.69, -2.55, 0, 2.55, 2.69, 2.8]) {
      ray.set(new T.Vector3(-11.25 + dx, level + 11, z), down)
      const top = ray.intersectObjects(masonry, false)[0]?.point.y
      assert.ok(Math.abs(top - level - (Math.abs(dx) > 2.6 ? 10.455 : 9.815)) < 0.01)
    }
  }
}

// A47154. Follow the visible lower lip just behind its arris, projecting
// actual triangle hits. Check its spacing independently on the river side.
function checkFirstWestPair(scene) {
  const casts = scene.children.filter(
    (o) => o.layers.isEnabled(2) && o.geometry?.type === 'ExtrudeGeometry',
  )
  const ray = new T.Raycaster()
  ray.layers.set(2)
  const up = new T.Vector3(0, 1, 0)
  for (const side of [-1, 1]) {
    const street = side > 0
    const x = street ? -8.5 : -14
    const points = Array.from({ length: 169 }, (_, i) => {
      ray.set(new T.Vector3(x + side * 0.08695, 5.91, 17.43 + (i - 84) * 0.05), up)
      const hit = ray.intersectObjects(casts, false)[0]
      assert.ok(hit, 'Open west coping')
      return hit.point
    })
    const lower = (a, b) => (a.y < b.y ? a : b)
    const p = points.slice(0, 84).reduce(lower),
      q = points.slice(85).reduce(lower)
    assert.ok(Math.abs(q.z - p.z - 4.1) < 0.22 && Math.abs(q.y - p.y) < 0.03)
    const camera = lens(street ? 'A47154' : '751')
    const edge = points.map((v) => v.project(camera)).sort((a, b) => a.x - b.x)
    if (!street) {
      // Rol 751. The two low points lie near x4125 and x4335.
      const lo = (a, b) => (a.y < b.y ? a : b)
      const span = (edge.slice(85).reduce(lo).x - edge.slice(0, 84).reduce(lo).x) * 4235
      assert.ok(Math.abs(span - 210) < 16)
      continue
    }
    let sum = 0
    const marks = [
      [1026, 870],
      [1044, 881],
      [1065, 887],
      [1080, 888],
      [1095, 886],
      [1110, 880],
      [1125, 872],
      [1140, 862],
      [1155, 848],
      [1170, 832],
      [1185, 811],
      [1200, 786],
      [1253, 820],
      [1268, 824],
      [1283, 827],
      [1298, 828],
      [1313, 826],
      [1328, 823],
      [1343, 817],
      [1358, 809],
      [1373, 800],
      [1388, 789],
      [1403, 775],
    ]
    for (const [u, v] of marks) {
      const a = u / 1280 - 1
      const j = edge.findIndex((p) => p.x > a)
      assert.ok(j > 0)
      const l = edge[j - 1],
        r = edge[j]
      const y = l.y + ((r.y - l.y) * (a - l.x)) / (r.x - l.x)
      sum += ((1 - y) * 950 - v) ** 2
    }
    assert.ok(Math.sqrt(sum / marks.length) < 9, 'A47154 west coping')
  }
}
// Two vertical returns at the southern passage and the short closing wall
// after the single last shop. Include the band above the fluted course.
function checkSouthEast(scene) {
  const ray = new T.Raycaster()
  ray.layers.set(1)
  const masonry = scene.children.filter(
    (o) => o.isInstancedMesh && o.layers.isEnabled(1) && !o.geometry.attributes.collapse,
  )
  for (const [x, dir] of [
    [14, 1],
    [8.5, -1],
  ]) {
    for (const [edge, end] of [
      [41.6, 38.8],
      [50, 52.5],
    ]) {
      for (const t of [0.04, 0.35, 0.57, 0.76, 0.98]) {
        const z = edge + (end - edge) * t
        for (const h of [1.6, 3.7, 4.27, 4.56]) {
          ray.set(new T.Vector3(x + dir * 2, deck(0, z) + h, z), new T.Vector3(-dir, 0, 0))
          const hit = ray.intersectObjects(masonry, false)[0]
          assert.ok(hit && hit.distance < 2.45, 'Open SE return at ' + [x, z, h])
        }
      }
    }
  }
}

// Check both the frame and the clear opening on every actual SE pane.
// The added metal must run into the reveal without covering more glass.
function checkEastFrames(scene) {
  const ray = new T.Raycaster()
  ray.layers.set(1)
  const boxes = scene.children.filter(
    (m) => m.isInstancedMesh && m.layers.isEnabled(1) && m.geometry.type === 'BoxGeometry',
  )
  const matrix = new T.Matrix4()
  const lights = new Set()
  let count = 0,
    cecil = 0,
    herbst = 0,
    jourdain = 0
  for (const mesh of scene.children) {
    if (!mesh.isInstancedMesh || !mesh.layers.isEnabled(3) || mesh.geometry.type !== 'PlaneGeometry')
      continue
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      matrix.premultiply(mesh.matrixWorld)
      // A pane that lies flat is a polished floor, not a window.
      if (Math.abs(matrix.elements[9]) > 0.5) continue
      const { x, y, z } = new T.Vector3().setFromMatrixPosition(matrix)
      const span = Math.abs(matrix.elements[2])
      // Cécil has a single, small glazed case between two opaque folded
      // wings. The other eleven openings have full-width glazing.
      if (x > 8 && x < 9 && Math.abs(z - 31) < 0.2 && span < 2) {
        const { left, right, bottom, top, lip } = shoes.box
        assert.ok(
          Math.abs(span - ((right - left - 2 * lip) * 5.2) / 5.75) < 1e-5 &&
            Math.abs(matrix.elements[5] - (top - bottom - 2 * lip)) < 1e-5,
        )
        cecil++
      }
      if (x < 8 || z < 10 || z > 52 || span < 2) continue
      // Jourdain's window stops short of its door. tests/jourdain.test.mjs
      // reads the baked iron round it.
      if (x > 13 && Math.abs(z - 36.2) < 1) {
        const { half, post } = potter
        assert.ok(Math.abs(span - ((half + post.x - post.width / 2) * 5.2) / 5.75) < 1e-5)
        jourdain++
        continue
      }
      const direction = new T.Vector3(x > 11 ? -1 : 1, 0, 0)
      const contact = (offset, h) => {
        const origin = new T.Vector3(x, y + h, z + offset)
        ray.set(origin.addScaledVector(direction, -1), direction)
        return ray.intersectObjects(boxes, false)[0]?.distance < 1.05
      }
      // Herbst glazes the back of a porch. Its posts are baked, and
      // tests/herbst.test.mjs reads them. The asymmetrical river light
      // has its own head and reveals.
      if (z > 20 && z < 21.2) {
        const blocked = (u, h) => contact(21.06 + u - z, deck(0, 20.6) + h - y)
        if (x > 11) {
          for (const u of [-1.29, 0, 1.19]) assert.ok(blocked(u, 3.037), 'E3 head ' + [x, u])
          for (const u of [-1.29, 1.15]) {
            assert.ok(blocked(u, 1.5), 'E3 jamb ' + [x, u])
            assert.ok(!blocked(u - Math.sign(u) * 0.05, 2.937), 'E3 aperture ' + [x, u])
          }
        } else assert.ok(Math.abs(x - 8.5 - decorator.porch) < 0.02, 'E3 porch glass at ' + x)
        lights.add(mesh)
        herbst++
        continue
      }
      const framed = (u, h) => contact((u * span) / 3.61, h)
      // The upper slot used to expose the back wall 1.56 m behind the pane.
      for (const u of [-1.831, 0, 1.831]) assert.ok(framed(u, 1.75), 'SE head at ' + [x, z, u])
      for (const sign of [-1, 1]) {
        assert.ok(framed(sign * 1.831, 0), 'SE reveal at ' + [x, z, sign])
        assert.ok(!framed(sign * 1.78, 1.62), 'SE aperture at ' + [x, z, sign])
      }
      count++
    }
  }
  // Gants Alexandre has a bow and set-back cases, read by tests/alexandre.test.mjs.
  assert.equal(count, 6)
  assert.equal(jourdain, 1)
  assert.equal(cecil, 1)
  assert.equal(herbst, 4)
  // Transparent draws sort by projected sphere centre. Collinearity
  // keeps the cloth between the two distinct panes on oblique views.
  const veil = scene.children.find((o) => o.geometry?.name === 'Herbst veil')
  assert.ok(veil?.material.transparent && !veil.material.depthWrite)
  assert.equal(lights.size, 2)
  const centre = (mesh) => {
    mesh.computeBoundingSphere()
    return mesh.boundingSphere.clone().applyMatrix4(mesh.matrixWorld).center
  }
  const [a, b] = [...lights].map(centre),
    c = centre(veil)
  const line = new T.Line3(a, b)
  assert.ok(c.distanceTo(line.closestPointToPoint(c, true, new T.Vector3())) < 0.001)
  assert.ok(Math.min(c.distanceTo(a), c.distanceTo(b)) > 0.25)
  const g = veil.geometry,
    p = new T.Vector3()
  for (let i = 0; i < g.attributes.position.count; i++)
    assert.ok(g.boundingSphere.containsPoint(p.fromBufferAttribute(g.attributes.position, i)))
  // Between the pendant and display a view of the opposite side
  // crosses two single-sided glass skins in either direction.
  ray.layers.enable(3)
  ray.far = 6.4
  for (const d of [-1, 1]) {
    ray.set(new T.Vector3(d > 0 ? 8 : 14.5, deck(0, 20.6) + 2.24, 21.304), new T.Vector3(d, 0, 0))
    // Only voile may hang between them.
    const hits = ray.intersectObjects(scene.children, false).filter((h) => h.object !== veil)
    assert.equal(hits.length, 2, 'Herbst through-light')
    for (const hit of hits) assert.ok(hit.object.material.transparent && hit.object.layers.isEnabled(3))
    assert.ok(Math.abs(hits[1].distance - hits[0].distance - (5.5085 - decorator.porch)) < 0.02)
  }
}
