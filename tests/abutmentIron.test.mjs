import views from '../research/bridge-survey/return/poses.json' with { type: 'json' }
import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { bridgeIron, ironDatum, railLimit, underBridge } from '../src/places/bridge/bridgeIron.ts'
import { bridgePoint, station, transverse } from '../src/archive/surveys/bridgeSurvey.ts'
import { bed } from '../src/ground/ground.ts'
import { closeCity, reflectedCity } from '../src/kit/kit.ts'
import { deck, groundHeight, rad } from '../src/world/model.ts'
import { quay } from '../src/places/quays/quay.ts'
import { lens } from './galleryRoof.mjs'

const scene = new T.Scene()
bridgeIron(scene)
quay(scene, new T.MeshStandardMaterial())
scene.updateMatrixWorld()

test('Rol 751 and A73764X · a separate lower elbow behind the thin post', () => {
  const ray = new T.Raycaster()
  ray.layers.enable(underBridge)
  ray.layers.enable(closeCity)
  const pipe = scene.getObjectByName('Southwest upright')
  const rol = lens('751'),
    leon = lens('A73764X')
  function hit(camera, x, y) {
    const [w, h] = camera === rol ? [8470, 6167] : [2560, 1899]
    ray.setFromCamera(new T.Vector2((2 * x) / w - 1, 1 - (2 * y) / h), camera)
    return ray.intersectObjects(scene.children)[0]
  }
  // Both sides of the bend are visible in Rol. Check the penultimate
  // bay in Léon, where the bright edge is a weak secondary control.
  for (const [x, y] of [
    [6415, 4000],
    [6490, 4056],
    [6535, 4030],
    [6585, 3988],
  ]) {
    const h = hit(rol, x, y)
    assert.ok(h?.object === pipe, 'Rol elbow at ' + [x, y])
    assert.ok(h.point.y < -3.9 && h.point.x > -21)
  }
  for (const [x, y] of [
    [1577, 1080],
    [1585, 1076],
    [1597, 1071],
  ]) {
    assert.ok(hit(leon, x, y)?.object === pipe, 'Léon elbow at ' + [x, y])
  }
  const web = hit(leon, 1606, 1066)
  assert.ok(web?.object.layers.isEnabled(underBridge), 'Léon foreground web at 1606,1066')
  assert.ok(Math.abs(transverse(web.point.x, web.point.z) + 19.91) < 0.12)
  assert.ok(Math.abs(station(web.point.x, web.point.z) - 51.23) < 0.12)
  assert.ok(ray.intersectObject(pipe)[0].distance > web.distance)
})

test('The stepped fascia reaches the rail return in eye and reflected views', () => {
  const ray = new T.Raycaster()
  const dir = bridgePoint(1, 0)
  for (const layer of [closeCity, reflectedCity]) {
    ray.layers.set(layer)
    for (const b of [54.04, 54.65, railLimit - 0.02]) {
      const p = bridgePoint(-22, b)
      ray.set(new T.Vector3(p.x, ironDatum(b) - 0.52, p.z), new T.Vector3(dir.x, 0, dir.z).normalize())
      const [h] = ray.intersectObjects(scene.children)
      assert.ok(h && transverse(h.point.x, h.point.z) < -20.42)
    }
  }
})

test('The skew return meets the pedestal without breaking through the footway', () => {
  const walk = new T.Mesh(bed(-13.13, 13.48, deck))
  const stone = scene.getObjectByName('Bridge bearings')
  const eye = new T.PerspectiveCamera(55, 1.6, 0.12, 2500)
  eye.position.set(-17.4, 1.72 + groundHeight(-17.4, 60), 60)
  eye.rotation.set(0, 65 * rad, 0, 'YXZ')
  eye.updateMatrixWorld()
  const ray = new T.Raycaster()
  for (const [x, y] of [
    [540, 804],
    [580, 816],
    [623, 833],
    [641, 832],
    [686, 855],
  ]) {
    ray.setFromCamera(new T.Vector2(x / 720 - 1, 1 - y / 450), eye)
    const [p] = ray.intersectObject(walk)
    const [s] = ray.intersectObject(stone)
    assert.ok(p && s && s.distance > p.distance + 0.02)
  }
  const end = bridgePoint(-20.14, railLimit)
  // Aim along the true horizontal normal to the diagonal panel.
  const outward = new T.Vector3(59.22 - end.z, 0, 22.82 + end.x).normalize()
  for (let i = 0; i <= 16; i++) {
    const x = T.MathUtils.lerp(end.x, -22.82, i / 16)
    const z = T.MathUtils.lerp(end.z, 59.22, i / 16)
    for (const y of [0.145, 0.162, 0.22, 0.72, 1.16]) {
      ray.set(new T.Vector3(x, y, z).addScaledVector(outward, 1), outward.clone().negate())
      const [hit] = ray.intersectObject(stone)
      assert.ok(hit && hit.distance < 0.75)
    }
  }
})

test('The short end swags preserve both 1925 profiles in the eye and reflection meshes', () => {
  const ray = new T.Raycaster()
  for (const layer of [closeCity, reflectedCity]) {
    ray.layers.set(layer)
    ray.layers.enable(0)
    if (layer === closeCity) ray.layers.enable(underBridge)
    // In Rol the opposite end is almost head on. Léon sees the nearer
    // end along the river. Both show daylight between head and leaves.
    for (const [id, w, h, x, hole, upper, lower, below] of [
      ['751', 8470, 6167, 2020, 3080, 3096, 3115, 3134],
      ['A73764X', 2560, 1899, 1665, 998, 1007, 1013, 1021],
    ]) {
      const camera = lens(id)
      for (const y of [hole, upper, lower, below]) {
        ray.setFromCamera(new T.Vector2((2 * x) / w - 1, 1 - (2 * y) / h), camera)
        const hit = ray.intersectObjects(scene.children)[0]
        // Rol sees the outward turn. Léon looks straight at the first
        // run between the two shafts, inboard of that turn (W29).
        const u = hit && -transverse(hit.point.x, hit.point.z)
        const b = hit && Math.abs(station(hit.point.x, hit.point.z))
        const swag =
          hit?.object.layers.isEnabled(layer) &&
          (id === '751'
            ? u > 21 && u < 21.5 && b > 54.97 && b < 55.5
            : u > 20.6 && u < 20.95 && b > 53.3 && b < 53.8)
        assert.equal(Boolean(swag), y === upper || y === lower, [layer, id, x, y].join(' '))
      }
    }
  }
})

test('All four iron returns enter the stone behind the last gathered leaves', () => {
  const ray = new T.Raycaster()
  for (const side of [-1, 1])
    for (const bank of [-1, 1]) {
      for (const u of [21.91, 22.04, 22.11])
        for (const y of [-0.5, -0.72, -0.84]) {
          const at = (b) => {
            const p = bridgePoint(side * u, bank * b)
            return new T.Vector3(p.x, y, p.z)
          }
          // Probe the abutment from the river and the end cap from the
          // masonry. A gap would put the cap closer to the midspan.
          const dir = at(56).sub(at(53)).normalize()
          ray.layers.set(0)
          ray.set(at(53), dir)
          const face = ray.intersectObjects(scene.children)[0].point
          ray.set(at(56), dir.clone().negate())
          for (const layer of [closeCity, reflectedCity]) {
            ray.layers.set(layer)
            const cap = ray.intersectObjects(scene.children)[0].point
            const overlap = bank * (station(cap.x, cap.z) - station(face.x, face.z))
            assert.ok(overlap > 0.04 && overlap < 0.5, [side, bank, u, y, layer, overlap].join(' '))
          }
        }
    }
})

// Compare vertical envelopes of the actual end casting, apart from the
// masonry and post that can mask it. Existing first-hit rays check visibility.
test('Two terminal swags in the Rol, Léon and W29 projections', () => {
  const { width, height, pose } = views.w29
  const [x, y, z, yaw, pitch, roll, fov, shift] = pose
  const w29 = new T.PerspectiveCamera(fov, width / height)
  w29.position.set(x, y, z)
  w29.rotation.set(pitch * rad, -yaw * rad, roll * rad, 'YXZ')
  w29.projectionMatrix.elements[9] = 2 * shift
  w29.updateMatrixWorld()
  for (const layer of [closeCity, reflectedCity]) {
    const rail = scene.children.find((o) => o.layers.isEnabled(layer) && o.matrixWorld.elements[0] < 0)
    const { index, attributes } = rail.geometry
    const point = new T.Vector3()
    const p = attributes.position
    // Native scan column and the upper and lower visible rows. Léon and
    // W29 look across the straight portion, Rol shows the turn. In W29
    // only the bottom of the foreshortened turn is consistently legible.
    // prettier-ignore
    const controls = [
      ['A73764X', 2560, 1899, 1, 3, 2, [
        [1657,1002,1013],[1663,1006,1016],[1669,1006,1018],[1675,1005,1015],[1681,1001,1011],
      ]],
      ['751', 8470, 6167, -1, 11, 4, [
        [1990,3091,3115],[1995,3093,3119],[2000,3094,3125],[2005,3093,3121],[2010,3094,3124],
        [2015,3093,3124],[2025,3090,3105],[2030,3086,3106],
      ]],
      ['w29', width, height, 1, 13, 7, [
        [4360,2284,2324],[4380,2286,2317],[4390,2292,2331],[4400,2288,2333],
        [4420,2286,2322],[4440,2278,2316],[4450,2262,2308],
        [4560,null,2314],[4580,null,2315],[4600,null,2317],
      ]],
    ]
    for (const [id, w, h, bank, rms, minimumSag, traces] of controls) {
      const camera = id === 'w29' ? w29 : lens(id)
      const xy = new Map()
      for (let i = 0; i < p.count; i++) {
        // Below the scalloped band and beyond the last regular upright.
        if (-bank * p.getZ(i) < 52.55 || p.getY(i) < -2 || p.getY(i) > -0.92 || p.getX(i) < 19.95)
          continue
        point.fromBufferAttribute(p, i).applyMatrix4(rail.matrixWorld).project(camera)
        xy.set(i, [((1 + point.x) * w) / 2, ((1 - point.y) * h) / 2])
      }
      const spans = traces.map(() => [Infinity, -Infinity])
      for (let k = 0; k < index.count; k++) {
        const a = xy.get(index.array[k]),
          b = xy.get(index.array[k % 3 === 2 ? k - 2 : k + 1])
        if (!a || !b) continue
        traces.forEach(([col], i) => {
          if (col < Math.min(a[0], b[0]) || col >= Math.max(a[0], b[0])) return
          const v = a[1] + ((b[1] - a[1]) * (col - a[0])) / (b[0] - a[0])
          spans[i][0] = Math.min(v, spans[i][0])
          spans[i][1] = Math.max(v, spans[i][1])
        })
      }
      const errors = []
      const tops = []
      traces.forEach(([col, top, bottom], i) => {
        const [u, v] = spans[i]
        if (top !== null) {
          errors.push(u - top)
          tops.push(u)
        } else assert.ok(Math.abs(v - bottom) < 14, 'W29 turn at ' + col)
        errors.push(v - bottom)
      })
      const score = Math.sqrt(errors.reduce((s, d) => s + d * d, 0) / errors.length)
      const sag = Math.max(...tops) - (tops[0] + tops.at(-1)) / 2
      assert.ok(
        score < rms && sag > minimumSag,
        [layer, id, 'terminal RMS', score, 'sag', sag].join(' '),
      )
    }
  }
})
