import assert from 'node:assert/strict'
import * as T from 'three'
import { deck, galleryAt, groundHeight, portals, rad, westAxis } from '../src/model.ts'
import { matches } from '../src/matches.ts'

export function lens(id) {
  const m = typeof id === 'string' ? matches.find((v) => v.id === id) : id
  const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  camera.position.set(m.x, m.eye + groundHeight(m.x, m.z), m.z)
  camera.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
  camera.projectionMatrix.elements[9] = 2 * m.shift
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
  return camera
}

export function checkGalleryRoof(scene) {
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
    const { half, flat, high, spring } = portals.central
    const center = side > 0 ? 0 : westAxis
    const slope = Math.atan2(high - spring, half - flat)
    const cs = Math.cos(slope),
      sn = Math.sin(slope)
    const inward = new T.Vector3(0, cs, -side * sn)
    const surface = (s, w) => {
      const p = new T.Vector3(
        x + side * w,
        deck(0, center) + spring + sn * s,
        center + side * (cs * s - half),
      )
      ray.set(p.addScaledVector(inward, -0.22), inward)
      const contact = ray.intersectObjects(scene.children, false)[0]
      assert.ok(contact, `Missing underside at ${side}, ${s}, ${w}`)
      return [0.22 - contact.distance, contact.point, contact]
    }
    for (const [s, w, d] of [
      [1.12, 0.2, 0.025],
      [1.12, 0, side < 0 ? 0.03 : 0.0325],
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
        const crest = sign > 0 ? [9.95, 9.2, 8.31, 7.41] : [10.25, 9.2, 8.31, 7.41, 7.32]
        const eastLevel = [null, 9.5, 8.9, 8.35][i]
        const level = side < 0 ? crest[i] : sign < 0 ? eastLevel : null
        const scale = level ? (level - y) / 9.04 : 1
        if (side > 0 && sign < 0 && i < 4) {
          // At the corner nearest the camera, sample the upper crest,
          // projecting lip and held-out visor through the actual geometry.
          const row = (dx, dz) => {
            const h = top(dz, dx)
            const p = new T.Vector3(x + dx, y + h, z + dz).project(delza)
            return (1 - p.y) * 950
          }
          const crestRow = row(3.25, 0.47)
          const lipRow = row(3.55, 0.86)
          const target = [316, 795, 1023, 1170][i]
          const lip = [369, 839, 1056, 1201][i]
          assert.ok(Math.abs(crestRow - target) < [26, 15, 15, 18][i], 'Eastern crown at ' + z)
          assert.ok(Math.abs(lipRow - lip) < [10, 18, 18, 32][i], 'Eastern cornice at ' + z)
          // Upwards from the pavement, a ray into the visor should hit
          // the rolled lower edge before the main capital.
          ray.set(new T.Vector3(14.715, 5, z + 0.798), new T.Vector3(0, 1, 0))
          const hood = hit()
          assert.ok(hood && Math.abs(hood.y - y - 7.275 * scale) < 0.004)
          const visor = (1 - hood.project(delza).y) * 950
          assert.ok(Math.abs(visor - [577, 995, 1144, 1260][i]) < 38, 'Eastern visor at ' + z)
          // The last eave must stand proud of the main roof. A shorter
          // cap loses it below the horizontal deck of the gallery.
          if (i === 3) {
            const rise = top(0.727) - top(1.55)
            assert.ok(rise > 0.015 && rise < 0.045, 'Buried eastern eave')
            for (const dx of [-1.91, 0, 1.91])
              assert.ok(top(0, dx) > top(0.36, dx) && top(0.36, dx) > top(0.727, dx))
          }
        }
        const intoBay = (i === 3 ? -1 : 1) * sign
        const label = `Gallery at ${x},${z}`
        for (const dx of [-1.91, 1.91]) assert.ok(Math.abs(top(0, dx) - ridge) < 0.01, label)
        assert.ok(Math.abs(top(0.36 * intoBay) + 0.91 * (1 - scale) - 7.59 * scale) < 0.03, label)
        assert.ok(Math.abs(top(0.727 * intoBay) + 0.91 * (1 - scale) - 6.99 * scale) < 0.02, label)
        // Preserve the sky between piers in A73764X and A47104S.
        assert.ok(top(1.55 * intoBay) < 6.3, label)
        if (side < 0 && sign > 0 && i < 3) {
          const projected = row(x, y + ridge, z) - row(-14.5, y + top(0, -3.25), z)
          const measured = [1953 - 1854, 1945 - 1825, 1905 - 1766][i]
          assert.ok(Math.abs(projected - measured) < 12, `Rol 751 pier ${i} roof offset ${projected} px`)
        }
      }
    }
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
