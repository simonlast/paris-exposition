import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { drift, station, transverse } from '../src/archive/surveys/bridgeSurvey.ts'
import { matches } from '../src/archive/matches.ts'
import {
  deckHidesBox,
  deckOcclusionHeight,
  crownHeight,
  riverBehindBank,
  riverBehindDeck,
  reflectCamera,
  waterLevel,
  mirrorScale,
  mirrorScaleMoving,
  riverFrom,
  riverMirrorAhead,
  riverMirrorLasts,
  lateMirror,
  waterPart,
} from '../src/renderer/riverCamera.ts'
import { stripOf } from '../src/renderer/strips.ts'
import { nearFrom } from '../src/app/near.ts'
import { softer } from '../src/renderer/joined.ts'
import { groundLevel } from '../src/ground/ground.ts'
import { rad, deck, deckSlope, groundHeight } from '../src/world/model.ts'

test('Seine · shifted plates and walking cameras meet their reflections at the waterline', () => {
  for (const m of [
    ...matches.filter((m) => ['751', 'A73764X'].includes(m.id)),
    { x: -125, z: 10, eye: 7, yaw: 92, pitch: -8, fov: 55, aspect: 1.6, shift: 0 },
    { x: 18, z: 0, eye: 2, yaw: 91, pitch: -36, fov: 70, aspect: 0.5, shift: 0 },
  ]) {
    const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
    camera.position.set(m.x, m.eye, m.z)
    camera.rotation.set(m.pitch * rad, -m.yaw * rad, (m.roll ?? 0) * rad, 'YXZ')
    camera.projectionMatrix.elements[9] = 2 * m.shift
    camera.updateMatrixWorld()
    const mirror = new T.PerspectiveCamera()
    const original = camera.projectionMatrix.clone()
    assert.ok(reflectCamera(camera, mirror))
    assert.ok(original.equals(camera.projectionMatrix))
    for (const r of [13, 38, 118]) {
      const p = new T.Vector3(
        m.x + r * Math.sin(m.yaw * rad),
        waterLevel,
        m.z - r * Math.cos(m.yaw * rad),
      )
      const a = p.clone().project(camera),
        b = p.clone().project(mirror)
      assert.ok(Math.abs(b.x - a.x * mirrorScale) < 1e-8)
      assert.ok(Math.abs(b.y + a.y * mirrorScale) < 1e-8)
      assert.ok(Math.abs(b.z + 1) < 1e-8)
      assert.ok(
        p
          .clone()
          .setY(waterLevel - 0.2)
          .project(mirror).z < -1,
      )
      assert.ok(
        p
          .clone()
          .setY(waterLevel + 0.2)
          .project(mirror).z > -1,
      )
      assert.ok(b.unproject(mirror).distanceTo(p) < 1e-8)
    }
  }
})

test('Visible water remains enabled from the flank, over the Seine, in flight and across the deck', () => {
  for (const [x, z, y, yaw] of [
    [-105, 11, 7, 92],
    [15, 0, 1.72, 75],
    [0, 0, 25, 0],
    [1, 1, 1.72, 90],
    [0, 1, 1.72, 180],
  ]) {
    const c = new T.PerspectiveCamera(55, 1.54, 0.12, 2500)
    c.position.set(x, y + groundHeight(x, z), z)
    c.rotation.y = (yaw * Math.PI) / 180
    c.updateMatrixWorld()
    assert.equal(riverBehindDeck(c), yaw === 180)
  }
})
test('Along the avenue every ray to the open channel crosses the deck first', () => {
  for (let x = -19; x <= 19; x += 0.25)
    for (let z = -43; z <= 43; z += 0.25)
      assert.ok(deck(x, z) + groundLevel(x, z, Math.abs(x) > 6.4) > deckOcclusionHeight)
  const c = new T.PerspectiveCamera(55, 1512 / 982, 0.12, 2500)
  const ray = new T.Vector3()
  let cases = 0
  for (const yaw of [0, 180, 4, 29, 52, 90])
    for (const z of [-21, -4, 0, 12, 21])
      for (const x of [-16, -4, 0, 4, 16])
        for (const shift of [0, 0.18]) {
          c.projectionMatrix.elements[9] = shift
          c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
          c.position.set(x, 1.72 + groundHeight(x, z), z)
          c.rotation.set(0.07, (-yaw * Math.PI) / 180, 0, 'YXZ')
          c.updateMatrixWorld()
          const skip = riverBehindDeck(c)
          if (!shift && !x && !yaw) assert.ok(skip)
          if (!skip) continue
          cases++
          for (let j = 0; j <= 40; j++)
            for (let i = 0; i <= 40; i++) {
              ray
                .set(i / 20 - 1, j / 20 - 1, 0)
                .unproject(c)
                .sub(c.position)
                .normalize()
              if (ray.y >= 0) continue
              const far = ray
                .clone()
                .multiplyScalar((waterLevel - c.position.y) / ray.y)
                .add(c.position)
              if (Math.abs(far.z + 0.1 * far.x) > 57) continue
              const d = (deckOcclusionHeight - c.position.y) / ray.y
              const hit = ray.clone().multiplyScalar(d).add(c.position)
              assert.ok(Math.abs(hit.x) < 19 && Math.abs(hit.z) < 43)
            }
        }
  assert.ok(cases >= 10)
})

test('Reflected shop bounds stay behind the physical slab, including the corners of the far face', () => {
  // Match the 2.03 m deck segments, including their local inclination.
  const point = new T.Vector3()
  const ray = new T.Ray()
  const plane = new T.Plane(new T.Vector3(0, 1, 0), -deckOcclusionHeight)
  let hits = 0,
    misses = 0
  const sign = new T.Box3(new T.Vector3(10.55, 3.65, -6.98), new T.Vector3(11.95, 5.04, -6.97))
  assert.ok(deckHidesBox(new T.Vector3(-103, -23, 10), sign))
  assert.ok(!deckHidesBox(new T.Vector3(-103, 7, 10), sign))
  assert.ok(!deckHidesBox(new T.Vector3(-250, -23, 10), sign))
  const size = new T.Vector3(3.4, 1.6, 2.75)
  for (const from of [-125, -103, -31, 17, 108])
    for (const z of [-60, 10, 42])
      for (const y of [-17, -23, -47]) {
        const eye = new T.Vector3(from, y, z)
        for (const x of [-18, -11, 1, 11, 18])
          for (let end = -60; end <= 60; end += 4)
            for (const h of [1, 3, 5, 9]) {
              const box = new T.Box3().setFromCenterAndSize(new T.Vector3(x, h, end), size)
              if (!deckHidesBox(eye, box)) {
                misses++
                continue
              }
              assert.ok(box.min.y > deckOcclusionHeight)
              for (let k = 0; k < 8; k++) {
                point.set(
                  (k & 1 ? box.min : box.max).x,
                  (k & 2 ? box.min : box.max).y,
                  (k & 4 ? box.min : box.max).z,
                )
                ray.set(eye, point.sub(eye).normalize())
                assert.ok(ray.intersectPlane(plane, point))
                const centre = Math.floor(point.z / 2) * 2 + 1
                point.sub(new T.Vector3(drift * centre, deck(0, centre) - 0.435, centre))
                point.applyAxisAngle(new T.Vector3(1, 0, 0), -deckSlope(centre))
                assert.ok(
                  Math.abs(point.x) < 20 && Math.abs(point.y) < 0.435 && Math.abs(point.z) < 1.015,
                )
                hits++
              }
            }
      }
  assert.ok(hits > 35000 && misses > 5000)
})

test('DELZA footway · only skip the Seine behind the solid crown', () => {
  const c = new T.PerspectiveCamera(55, 1512 / 982, 0.12, 2500)
  function pose(x, z, yaw, pitch, shift = 0, horizontal = 0, roll = 0, y = 1.72 + groundHeight(x, z)) {
    c.position.set(x, y, z)
    c.rotation.set(pitch * rad, -yaw * rad, roll * rad, 'YXZ')
    c.projectionMatrix.elements[8] = horizontal
    c.projectionMatrix.elements[9] = shift
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    c.updateMatrixWorld()
    return riverBehindDeck(c)
  }
  for (let i = 0; i <= 32; i++) assert.ok(pose(11.25, -3.7 + i / 10, 0, 17))
  for (const z of [-9, -4, 0, 2, 7]) assert.equal(pose(11.25, z, 0, 17), false)
  assert.equal(pose(11.25, -3, 78, -18), false)
  assert.equal(pose(11.25, -3, 0, 17, 0, 0.25), false)
  assert.equal(pose(11.25, -3, 0, 17, 0, 0, 0, 4.1), false)
  assert.equal(pose(11.25, -3, 0, 17, 11), false)
  // Every extremum in each panel lies at a corner of the interval,
  // because slab coordinates are affine in world x,z at fixed height.
  const point = new T.Vector3()
  for (let m = -15; m <= 15; m += 2) {
    for (const x of [-19.8, 19.8])
      for (const z of [Math.max(-15, m - 1), Math.min(15, m + 1)]) {
        point.set(x - drift * m, crownHeight - deck(0, m) + 0.435, z - m)
        point.applyAxisAngle(new T.Vector3(1, 0, 0), -deckSlope(m))
        assert.ok(Math.abs(point.x) < 20 && Math.abs(point.y) < 0.435 && Math.abs(point.z) < 1.015)
      }
  }
  // A real water ray can be hidden by either the central or outer slab.
  let rays = 0
  for (const yaw of [0, 2, 178, 180, 33, 90])
    for (const pitch of [-5, 10, 17])
      for (const [dx, dy, roll] of [
        [0, 0, 0],
        [-0.12, -0.18, 1],
        [0.07, 0.09, -2],
      ])
        for (const x of [11.25, -11.25, 12.5, -10, -5.5, 0, 5.5])
          for (const z of [-3.7, -2, 1, 4]) {
            if (!pose(x, z, yaw, pitch, dy, dx, roll)) continue
            for (let i = 0; i <= 24; i++)
              for (let j = 0; j <= 24; j++) {
                const ray = point
                  .set(i / 12 - 1, j / 12 - 1, -1)
                  .unproject(c)
                  .sub(c.position)
                if (ray.y >= 0) continue
                const d = (waterLevel - c.position.y) / ray.y
                if (Math.abs(z + d * ray.z + 0.1 * (x + d * ray.x)) > 57) continue
                function hit(y, w, l) {
                  const t = (y - c.position.y) / ray.y
                  return t > 1 && Math.abs(x + t * ray.x) < w && Math.abs(z + t * ray.z) < l
                }
                assert.ok(hit(crownHeight, 19.8, 15) || hit(deckOcclusionHeight, 19, 43))
                rays++
              }
          }
  assert.ok(rays > 1000)
})

test('DELZA · the rail extension intercepts the cone above the slab, including cropped lenses', () => {
  const eye = new T.PerspectiveCamera(55, 1569 / 1019, 0.12, 2500)
  const ray = new T.Vector3(),
    p = new T.Vector3()
  let intercepted = 0,
    open = 0,
    cases = 0
  for (const yaw of [-155, -2, 0, 5, 15, -26, 90, 180])
    for (const side of [-1, 1])
      for (const [u, z] of [
        [5.5, -1.65],
        [5.34, -2.14],
        [11.25, 0],
        [10.79, 3.94],
        [14.31, 1.02],
        [14.14, 2.98],
        [15.9, 0],
      ])
        for (const [dx, dy, roll] of [
          [0, 0, 0],
          [0.1, -0.08, 1],
          [-0.08, 0.2, -2],
        ]) {
          const x = side * u
          eye.position.set(x, groundHeight(x, z) + 1.72, z)
          eye.rotation.set(5 * rad, -yaw * side * rad, roll * rad, 'YXZ')
          eye.projectionMatrix.elements[8] = dx
          eye.projectionMatrix.elements[9] = dy
          eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
          eye.updateMatrixWorld()
          if (riverBehindDeck(eye)) continue
          if (!riverBehindDeck(eye, true)) {
            open++
            continue
          }
          cases++
          for (let j = 0; j <= 32; j++)
            for (let i = 0; i <= 32; i++) {
              ray
                .set(i / 16 - 1, j / 16 - 1, -1)
                .unproject(eye)
                .sub(eye.position)
              if (ray.y >= 0) continue
              const t = (waterLevel - eye.position.y) / ray.y
              p.copy(eye.position).addScaledVector(ray, t)
              if (Math.abs(p.z + 0.1 * p.x) > 57) continue
              const floor = (0.6 - eye.position.y) / ray.y
              p.copy(eye.position).addScaledVector(ray, floor)
              const across = transverse(p.x, p.z)
              if (Math.abs(across) <= 19.92) {
                const m = 2 * Math.floor(p.z / 2) + 1
                p.sub(new T.Vector3(drift * m, deck(0, m) - 0.435, m)).applyAxisAngle(
                  new T.Vector3(1, 0, 0),
                  -deckSlope(m),
                )
                assert.ok(Math.abs(p.x) < 20 && Math.abs(p.y) < 0.435 && Math.abs(p.z) < 1.015)
              } else {
                const start = transverse(x, z)
                const hit = (floor * (Math.sign(across) * 19.92 - start)) / (across - start)
                p.copy(eye.position).addScaledVector(ray, hit)
                const b = Math.abs(station(p.x, p.z))
                assert.ok(hit > 1 && b <= 19 && p.y <= (b <= 16 ? 1.07 : 1.02))
                intercepted++
              }
            }
        }
  assert.ok(cases > 10 && intercepted > 20 && open > 20, [cases, intercepted, open].join())
})

test('Orbit frames still use the physical deck when a window can see the river', () => {
  const c = new T.PerspectiveCamera(55, 1440 / 932, 0.12, 2500)
  for (const [x, z, yaw, hidden] of [
    [-5.5, -1.65, 15.78, true],
    [-1.12, -5.68, 78.44, false],
    [5.34, -2.14, 157.77, true],
    [5.56, 1.34, 193.77, true],
  ]) {
    c.position.set(x, groundHeight(x, z) + 1.72, z)
    c.rotation.set(6 * rad, -yaw * rad, 0, 'YXZ')
    c.updateMatrixWorld()
    assert.equal(riverBehindDeck(c, true), hidden)
  }
})

test('Seine · retain the mirror for a partial view of the Concorde bend', () => {
  // The former 57 m proof rejected all these walkable views. The
  // downstream wall can still obscure the water on the final render.
  const eye = new T.PerspectiveCamera(55, 1, 0.12, 2500)
  eye.position.set(-13, groundHeight(-13, 0) + 1.72, 0)
  for (const [fov, aspect, yaw, pitch] of [
    [70, 0.49, 119, 17],
    [55, 2.12, 147, 17],
  ]) {
    eye.fov = fov
    eye.aspect = aspect
    eye.rotation.set(pitch * rad, -yaw * rad, 0, 'YXZ')
    eye.updateProjectionMatrix()
    eye.updateMatrixWorld()
    const uv = new T.Vector3(490, waterLevel, 97.5).project(eye)
    assert.ok(Math.max(Math.abs(uv.x), Math.abs(uv.y), Math.abs(uv.z)) < 1)
    assert.equal(riverBehindDeck(eye, true), false)
  }
})

test('Seine · bank culling respects the bend, near plane, flight and upper quay limits', () => {
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  for (const [x, y, z, hidden] of [
    [-9.38, 1.62, -174, true],
    [-22.15, 1.62, -170, true],
    [8.75, 1.62, 149, true],
    [0, 1.62, 95, false],
    [0, 9, -164, false],
    [0, -0.5, -180, false],
    [250, 1.62, 164, false],
    [10, 1.62, 1500, false],
    [1700, 1.62, -378, false],
    [-88, 7, 11, false],
  ]) {
    eye.position.set(x, y, z)
    eye.updateMatrixWorld()
    assert.equal(riverBehindBank(eye), hidden, [x, y, z].join(','))
  }
  eye.position.set(0, 1.62, 169)
  eye.rotation.x = -Math.PI / 4
  eye.updateMatrixWorld()
  eye.near = 1.5
  eye.updateProjectionMatrix()
  assert.equal(riverBehindBank(eye), false, 'Near plane crosses pavement')
})

test('Seine · from the air a mirror serves for many metres, with all that the water looks up in it', () => {
  const eye = new T.PerspectiveCamera(35, 1.6, 0.12, 2500),
    drawn = new T.PerspectiveCamera(),
    lasts = riverMirrorLasts()
  eye.rotation.order = 'YXZ'
  const fly = (z, y = 45) => {
    eye.position.set(0, y, z)
    eye.rotation.set(-0.24, Math.PI, 0)
    eye.updateMatrixWorld()
    const matrix = new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
    return riverFrom(new T.Frustum().setFromProjectionMatrix(matrix), eye.position)
  }
  assert.ok(fly(-300) > 200 && fly(-300) <= 243)
  assert.ok(fly(-100) < 70)
  for (let from = -300; from < -90; from += 10) {
    const near = fly(from)
    reflectCamera(eye, drawn, mirrorScaleMoving)
    lasts.drawn(eye, mirrorScaleMoving)
    const seen = new T.Matrix4().multiplyMatrices(drawn.projectionMatrix, drawn.matrixWorldInverse)
    // To the bank and back, as a mirror is drawn for a place on the way ahead.
    for (const way of [-1, 1]) {
      let served = 0
      for (let on = 0; lasts.serves(eye, fly(from + way * on)); on += 0.25) {
        served = on
        for (const x of [-1, 0, 1])
          for (const y of [-1, -0.5, 0]) {
            const ray = new T.Vector3(x, y, 0.5).unproject(eye).sub(eye.position)
            if (ray.y >= 0) continue
            const water = eye.position
              .clone()
              .addScaledVector(ray, (waterLevel - eye.position.y) / ray.y)
            if (Math.abs(water.z + 0.1 * water.x) > 57) continue
            // What is mirrored there may stand on the quay or as far off as the sky.
            for (const far of [0, 20, 200, 20000]) {
              const thing = water.clone().addScaledVector(ray.clone().setY(-ray.y).normalize(), far)
              const { x: u, y: v } = thing.applyMatrix4(seen)
              assert.ok(Math.abs(u) < 1 && Math.abs(v) < 1, `${from}, ${way * on}, ${far}: ${u}, ${v}`)
            }
          }
      }
      assert.ok(served > 0.04 * near, `${served} m from ${near}`)
      fly(from)
    }
  }
})

test('Seine · a mirror drawn on the way serves a step and a small turn, and all the water it is asked for', () => {
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500),
    drawn = new T.PerspectiveCamera(),
    lasts = riverMirrorLasts()
  eye.rotation.order = 'YXZ'
  eye.position.set(0, 4, -20)
  eye.rotation.set(-0.1, 0.4, 0)
  eye.updateMatrixWorld()
  reflectCamera(eye, drawn, mirrorScaleMoving)
  lasts.drawn(eye, mirrorScaleMoving)
  const seen = new T.Matrix4().multiplyMatrices(drawn.projectionMatrix, drawn.matrixWorldInverse)
  const looks = (turn, step = 0) => {
    eye.position.x = step
    eye.rotation.y = 0.4 + turn
    eye.updateMatrixWorld()
    return lasts.serves(eye)
  }
  assert.ok(looks(0))
  assert.ok(!looks(0, 0.2))
  assert.ok(!looks(0.3))
  let most = 0
  for (let turn = 0; looks(turn); turn += 0.005) {
    most = turn
    // Every dot of water in the view lies in the mirror.
    for (const x of [-1, 0, 1])
      for (const y of [-1, -0.5]) {
        const way = new T.Vector3(x, y, 0.5).unproject(eye).sub(eye.position)
        const water = eye.position.clone().addScaledVector(way, (waterLevel - eye.position.y) / way.y)
        const { x: u, y: v } = water.applyMatrix4(seen)
        assert.ok(Math.abs(u) < 0.98 && Math.abs(v) < 0.98, `${turn}: ${u}, ${v}`)
      }
  }
  assert.ok(most > 0.05, `lasts for a turn of ${most}`)
})

// Moves an eye and tells for each picture how much of a mirror was drawn: all of it, a part or none.
function drawnOnTheWay(eye, pictures, move, lives = Infinity) {
  const lasts = riverMirrorLasts(),
    ahead = riverMirrorAhead(),
    list = []
  let next,
    since = 0
  for (let n = 0; n < pictures; n++) {
    move(eye, n)
    eye.updateMatrixWorld()
    const matrix = new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
    const from = riverFrom(new T.Frustum().setFromProjectionMatrix(matrix), eye.position)
    let share = 0
    ahead.follow(eye)
    if (!next && lasts.serves(eye, from, lateMirror)) {
      const of = ahead.begin(eye, from, lasts, n - since >= lives)
      if (of > 1) next = { part: 0, of }
    }
    if (next) {
      share = 1 / next.of
      if (++next.part === next.of) {
        next = undefined
        since = n
        lasts.drawn(ahead.eye, mirrorScaleMoving)
      }
    }
    if (!lasts.serves(eye, from, lateMirror)) {
      next = undefined
      share += 1
      since = n
      lasts.drawn(eye, mirrorScaleMoving)
      assert.ok(lasts.serves(eye, from))
    }
    list.push(share)
  }
  return list
}
const turned = () => {
  const eye = new T.PerspectiveCamera(35, 1.6, 0.12, 2500)
  eye.rotation.order = 'YXZ'
  return eye
}

test('Seine · whoever flies evenly gets the next mirror in strips, and never a whole one', () => {
  const shares = drawnOnTheWay(turned(), 190, (eye, n) => {
    eye.position.set(0, 45, -300 + n)
    eye.rotation.set(-0.24, Math.PI, 0)
  })
  assert.deepEqual(
    shares.map((s, n) => (s >= 1 ? n : -1)).filter((n) => n >= 0),
    [0],
  )
  assert.ok(Math.max(...shares.slice(1)) <= 1 / 3)
  // This eye moves a metre in each picture.
  const drawn = [
    [1, 111],
    [111, 190],
  ].map(([from, to]) => shares.slice(from, to).reduce((a, b) => a + b, 0))
  assert.ok(drawn[0] <= 6 && drawn[1] <= 9, `${drawn} mirrors on 110 and 79 m`)
})

test('Seine · clouds and finer shapes come in strips too, at an even hand and an uneven one', () => {
  let seed = 7
  const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (const uneven of [0, 0.4, 0.9]) {
    let z = -300
    const shares = drawnOnTheWay(
      turned(),
      600,
      (eye) => {
        eye.position.set(0, 60, (z += 0.15 * (1 + uneven * (2 * any() - 1))))
        eye.rotation.set(-0.24, Math.PI, 0)
      },
      60,
    )
    const whole = shares.slice(1).filter((s) => s >= 1).length
    const all = shares.slice(1).reduce((a, b) => a + b, 0)
    assert.equal(whole, 0)
    assert.ok(all >= 7 && all <= 14, `${all} mirrors in ten seconds`)
  }
})

test('Seine · a strip is that part of the whole mirror, dot for dot', () => {
  const eye = turned(),
    mirror = new T.PerspectiveCamera()
  eye.position.set(20, 45, -200)
  eye.rotation.set(-0.24, Math.PI + 0.3, 0)
  eye.updateMatrixWorld()
  assert.ok(reflectCamera(eye, mirror, mirrorScaleMoving, waterPart(eye, mirrorScaleMoving)))
  const whole = mirror.projectionMatrix.clone(),
    p = new T.Vector4(),
    q = new T.Vector4()
  let next = 0
  for (let part = 0; part < 7; part++) {
    mirror.projectionMatrix.copy(whole)
    const { from, wide } = stripOf(mirror, 1024, { part, of: 7 })
    assert.equal(from, next)
    next += wide
    for (const at of [
      [3, 2, -50, 1],
      [-40, 9, -300, 1],
    ]) {
      p.set(...at).applyMatrix4(whole)
      q.set(...at).applyMatrix4(mirror.projectionMatrix)
      const dot = (v, x, w) => x + ((v.x / v.w + 1) / 2) * w
      assert.ok(Math.abs(dot(p, 0, 1024) - dot(q, from, wide)) < 1e-6)
      for (const k of ['y', 'z', 'w']) assert.ok(Math.abs(p[k] - q[k]) < 1e-9)
      const back = q.clone().applyMatrix4(mirror.projectionMatrixInverse)
      assert.ok(Math.abs(back.x / back.w - at[0]) < 1e-4)
    }
  }
  assert.equal(next, 1024)
})

test('Seine · from the air a mirror holds the water of the view and little more', () => {
  const mirror = new T.PerspectiveCamera(),
    full = new T.PerspectiveCamera()
  const p = new T.Vector3(),
    q = new T.Vector3()
  const taken = []
  for (const [x, z, yaw] of [
    [0, -190, 180],
    [184, -176, 268],
    [0, 60, 0],
    [-250, 90, 35],
  ])
    for (const pitch of [3, -25, -60])
      for (const y of [1.62, 15, 40, 80, 117])
        for (const scale of [mirrorScale, mirrorScaleMoving]) {
          const eye = new T.PerspectiveCamera(55, 1.54, nearFrom(y), 2500)
          eye.position.set(x, y, z)
          eye.rotation.set(pitch * rad, -yaw * rad, 0, 'YXZ')
          eye.updateMatrixWorld()
          const part = waterPart(eye, scale)
          assert.ok(reflectCamera(eye, mirror, scale, part) && reflectCamera(eye, full, scale))
          let seen = 0
          for (let u = -900; u < 1600; u += 9)
            for (let v = -56; v < 57; v += 4) {
              p.set(u, waterLevel, v - 0.1 * u)
              if (u > 400 || q.copy(p).applyMatrix4(eye.matrixWorldInverse).z > -eye.near) continue
              q.copy(p).project(eye)
              if (Math.max(Math.abs(q.x), Math.abs(q.y)) > 1) continue
              seen++
              q.copy(p).project(full)
              p.project(mirror)
              assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y)) < 1, `${[x, z, y, pitch]}`)
              // The same picture, only cut out.
              assert.ok(Math.abs(p.x * part.w + part.x - q.x) < 1e-6)
              assert.ok(Math.abs(p.y * part.h + part.y - q.y) < 1e-6)
              // Beside it there is as much as waves turn aside, but where the whole ends.
              const [beside, over] = [0.2, 0.3].map((more) => more * scale - 1e-6)
              for (const [at, middle, share, more] of [
                [q.x, part.x, part.w, beside],
                [q.y, part.y, part.h, over],
              ]) {
                assert.ok(at + more <= middle + share || middle + share > 0.999)
                assert.ok(at - more >= middle - share || middle - share < -0.999)
              }
            }
          if (seen && y > 10) taken.push(part.w * part.h)
        }
  const mean = taken.reduce((a, b) => a + b, 0) / taken.length
  assert.ok(taken.length > 20 && mean < 0.65, `${mean} of the whole mirror`)
})

// From the ground to 117 m in three seconds, as fast as a hand turns the wheel.
const rising = (pictures, near) =>
  drawnOnTheWay(turned(), pictures, (eye, n) => {
    eye.position.set(0, 1.62 * (117 / 1.62) ** (n / (pictures - 1)), -190)
    eye.rotation.set(-0.3, Math.PI, 0)
    eye.near = near(eye.position.y)
    eye.updateProjectionMatrix()
  })
test('Seine · whoever rises does not have a new mirror drawn in every picture', () => {
  const whole = (y) => Math.max(0.12, y * 0.01, (y - 50) * 0.1)
  for (const pictures of [180, 90])
    for (const near of [nearFrom, whole]) {
      const shares = rising(pictures, near),
        sum = shares.reduce((a, b) => a + b, 0)
      assert.ok(sum <= 20, `${sum} mirrors in ${pictures} pictures`)
    }
})

test('Seine · walking and turning evenly, too', () => {
  const shares = drawnOnTheWay(turned(), 300, (eye, n) => {
    eye.position.set(0.03 * n, 9.7, 0)
    eye.rotation.set(-0.1, 0.004 * n, 0)
  })
  assert.equal(shares.filter((s) => s >= 1).length, 1)
})

test('Seine · a stop, a jump and an uneven way still get a mirror that fits', () => {
  let seed = 7
  const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const shares = drawnOnTheWay(turned(), 600, (eye, n) => {
    if (n % 90 === 0) eye.position.set(200 * any() - 100, 10 + 40 * any(), -250)
    // It runs, halts for ten pictures and then goes another way.
    const pace = n % 40 < 10 ? 0 : 0.8 * (0.5 + any())
    eye.position.z += pace
    eye.rotation.set(-0.24, Math.PI + 0.3 * Math.sin(n / 25), 0)
  })
  // A mirror that is dropped halfway costs no more than its parts.
  assert.ok(shares.every((s) => s <= 1.5))
})

test('Seine · what the river gives back faintly may be mirrored more coarsely', () => {
  const coarser = (y, z, pitch) => {
    const eye = turned(),
      mirror = new T.PerspectiveCamera()
    eye.position.set(0, y, z)
    eye.rotation.set(pitch * rad, Math.PI, 0)
    eye.updateMatrixWorld()
    reflectCamera(eye, mirror)
    return softer.get(mirror)
  }
  // The horizon is in all three views, but no water that is seen at so flat an angle.
  const [far, near, above] = [-300, -120, -60].map((z) => coarser(45, z, -14))
  assert.ok(1 < far && far < near && near < above, `${far}, ${near}, ${above}`)
  assert.ok(above <= 8)
  // Low over the water it gives back nearly all.
  assert.ok(coarser(waterLevel + 1.5, 0, 0) < 1.3)
})

test('Seine · a hand that moves in fits and starts never pays for strips and a whole mirror', () => {
  let seed = 11
  const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (const [name, push] of [
    // Now nothing, now two steps in one picture.
    ['trackpad', (n) => (n % 60 < 40 ? Math.floor(3 * any()) * 0.5 * Math.exp(-(n % 60) / 25) : 0)],
    ['wheel', (n) => 2.2 * Math.exp(-(n % 24) / 7) * (0.5 + any())],
  ]) {
    const shares = drawnOnTheWay(turned(), 480, (eye, n) => {
      if (!n) eye.position.set(0, 45, -300)
      else eye.position.z += push(n)
      eye.rotation.set(-0.24 + 0.004 * Math.sin(n / 9), Math.PI + 0.02 * Math.sin(n / 40), 0)
    })
    const whole = shares.slice(1).filter((s) => s >= 1).length
    // 41 whole ones and 86 mirrors' worth of work with the wheel, before one could come late.
    const all = shares.reduce((a, b) => a + b, 0)
    assert.ok(whole <= 20 && all <= 55, `${name}: ${whole} whole ones, ${all} mirrors`)
  }
})

test('Seine · a mirror that comes late still fills the view', () => {
  const lasts = riverMirrorLasts(),
    eye = turned()
  const p = new T.Vector3()
  for (const fov of [35, 55, 70]) {
    eye.fov = fov
    eye.updateProjectionMatrix()
    eye.rotation.set(-0.24, 0, 0)
    eye.updateMatrixWorld()
    lasts.drawn(eye, mirrorScaleMoving)
    const from = eye.clone()
    let turn = 0
    while (lasts.serves(eye, 100, lateMirror)) {
      eye.rotation.y = turn += 0.002
      eye.updateMatrixWorld()
    }
    eye.rotation.y -= 0.002
    eye.updateMatrixWorld()
    // The edge of the view, half way up, in the picture of the mirror.
    p.set(1, 0, 0.5).unproject(eye).project(from)
    const q = Math.abs(p.x)
    p.set(-1, 0, 0.5).unproject(eye).project(from)
    assert.ok(Math.max(q, Math.abs(p.x)) * mirrorScaleMoving <= 1, `${fov}: ${q} ${p.x}`)
  }
})
