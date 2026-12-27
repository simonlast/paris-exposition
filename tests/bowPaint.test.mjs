import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { berth, places } from '../src/world/model.ts'
import { group } from '../src/kit/kit.ts'
import { flush } from './boatFlush.mjs'
import { quayBoat } from '../src/places/quays/quayBoat.ts'
import { parisLight } from '../tools/light/photoHours.ts'
import { lens } from './galleryRoof.mjs'

// Native 751. Origin at the lower edge of the collar, x ±16 every 4 px.
// Each row is 20 px down from the previous one and compensates camera roll.
// '#' is a 5 × 5 greyscale mean over 100 in the original scan.
const cuffs = [
  [2574, 4943, '####..... ###...... ##....... #........ ......##. ....###.. ..#####..'],
  [3045, 5209, '##....... ####..... #####.... ######... #######.. ..######. ...#####.'],
  [3618, 4839, '######... #####.... ###...... ##....... #........ ......... #....#...'],
  [4136, 5044, '......... ......... #........ ##....... ###...... ###...... ###......'],
]
test('751 · four painted shafts follow the alternating diagonals and sit against their cores', () => {
  const scene = new T.Scene(),
    camera = lens('751'),
    ray = new T.Raycaster()
  const boat = places.find((p) => p.kind === 'boat' && berth(p).blue)
  group(boat.x, 0, boat.z, boat.rot, () => quayBoat(boat))
  flush(scene, null)
  const paint = scene.children.find((o) => o.geometry.name === 'Poiret shaft paint')
  assert.ok(paint)
  const shafts = []
  for (const m of scene.children.filter((o) => o.geometry.type === 'CylinderGeometry')) {
    for (let i = 0; i < m.count; i++) {
      const body = new T.Mesh(m.geometry, m.material)
      m.getMatrixAt(i, body.matrixWorld)
      if (Math.abs(body.matrixWorld.elements[5] - 1.16) > 0.0001) continue
      const head = new T.Vector3(0, 0.5, 0).applyMatrix4(body.matrixWorld)
      const radius = new T.Vector3().setFromMatrixScale(body.matrixWorld).x
      assert.ok(radius >= 0.12 && radius <= 0.125, 'shaft should almost fill the 130 mm cuff')
      const toward = camera.position.clone().sub(head).setY(0).setLength(radius)
      head.add(toward).project(camera)
      shafts.push({ body, x: 4235 * (1 + head.x), y: 3083.5 * (1 - head.y) })
    }
  }
  assert.equal(shafts.length, 4)
  // In the flared end the underside is already close to the top.
  // A down ray must enter above the post foot and exit below it.
  const shell = scene.children.find((o) => {
    if (!(o.geometry instanceof T.ExtrudeGeometry)) return false
    const b = new T.Box3().setFromBufferAttribute(o.geometry.attributes.position)
    return b.max.x - b.min.x > 30
  })
  const hull = new T.Mesh(shell.geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }))
  shell.getMatrixAt(0, hull.matrixWorld)
  function embedded(geometry, transform) {
    const p = geometry.attributes.position
    let ymin = Infinity
    for (let i = 0; i < p.count; i++) ymin = Math.min(ymin, p.getY(i))
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > ymin + 1e-5) continue
      const at = new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(transform)
      at.y += 0.05
      const hits = new T.Raycaster(at, new T.Vector3(0, -1, 0)).intersectObject(hull)
      assert.ok(hits[0]?.distance < 0.047 && hits.at(-1)?.distance > 0.053, 'exposed standard foot')
    }
  }
  for (const { body } of shafts) embedded(body.geometry, body.matrixWorld)
  const film = new T.Matrix4()
  paint.getMatrixAt(0, film)
  embedded(paint.geometry, film)
  shafts.sort((a, b) => a.x - b.x)
  for (const [i, { x, y }] of shafts.entries()) {
    const [u, v, source] = cuffs[i]
    assert.ok(Math.abs(x - u) < 45 && Math.abs(y - v) < 65, 'collar registration')
    let mismatch = 0
    for (const [j, r] of source.split(' ').entries()) {
      const h = 18 + 20 * j
      for (let k = 0; k < r.length; k++) {
        ray.setFromCamera(
          new T.Vector2((x + 0.044 * h - 16 + 4 * k) / 4235 - 1, 1 - (y + h) / 3083.5),
          camera,
        )
        const marked = ray.intersectObject(paint, false).length > 0
        mismatch += Number(marked !== (r[k] === '#'))
      }
    }
    console.log('751 shaft', i + 1, 'mismatches', mismatch, '/63')
    assert.ok(mismatch <= 20)
  }
  // Sample actual triangle interiors, including the stepped outer arrises.
  const g = paint.geometry,
    m = new T.Matrix4()
  paint.getMatrixAt(0, m)
  ray.far = 0.002
  for (let i = 0; i < g.index.count; i += 3) {
    const [a, b, c] = [0, 1, 2].map((j) =>
      new T.Vector3().fromBufferAttribute(g.attributes.position, g.index.getX(i + j)).applyMatrix4(m),
    )
    const tri = new T.Triangle(a, b, c)
    assert.ok(tri.getArea() > 1e-8)
    ray.set(tri.getMidpoint(new T.Vector3()), tri.getNormal(new T.Vector3()).negate())
    const hit = ray.intersectObjects(
      shafts.map((s) => s.body),
      false,
    )[0]
    assert.ok(hit?.distance > 0.0015, 'missing backing or insufficient depth separation')
  }
})

test('Rol 751 · spotted collars and turned finials are seated and share the observed alternating marks', () => {
  const scene = new T.Scene(),
    cam = lens('751'),
    ray = new T.Raycaster()
  const boat = places.find((p) => p.kind === 'boat' && berth(p).blue)
  group(boat.x, 0, boat.z, boat.rot, () => quayBoat(boat))
  flush(scene, null)
  const heads = scene.children.find((o) => o.geometry.name === 'Poiret standard head')
  assert.equal(heads.count, 4)
  const sun = parisLight('751').sun,
    onSun = sun.clone().setY(0).setLength(0.132)
  const collars = scene.children.filter((o) => o.geometry.type === 'CylinderGeometry')
  // In native pixels from the foot, +x right, +h up. Two near-frontal
  // centres and two oblique centres in the other two ranks per post.
  // Each centre is 27–106 grey levels brighter than its 24 px control
  // within the same column (5 px square means on 751).
  const marks = [
    [
      [2, 28],
      [0, 84],
      [-26, 54],
      [-28, 108],
    ],
    [
      [4, 63],
      [0, 125],
      [-25, 31],
      [-28, 93],
    ],
    [
      [-2, 20],
      [-5, 70],
      [18, 46],
      [17, 98],
    ],
    [
      [-3, 50],
      [-4, 106],
      [-29, 25],
      [-31, 84],
    ],
  ]
  const states = []
  for (let i = 0; i < heads.count; i++) {
    const m = new T.Matrix4()
    heads.getMatrixAt(i, m)
    const base = new T.Vector3().setFromMatrixPosition(m)
    const p = base.clone().add(cam.position.clone().sub(base).setY(0).setLength(0.13)).project(cam)
    states.push({ x: 4235 * (1 + p.x), y: 3083.5 * (1 - p.y) })
    // A pale dot must follow the actual opaque backing within 2 mm,
    // even on the two sides of each cylinder facet junction.
    const g = heads.geometry,
      tri = new T.Triangle()
    let count = 0
    for (let j = 0; j < g.index.count; j += 3) {
      tri.setFromAttributeAndIndices(g.attributes.position, ...[0, 1, 2].map((k) => g.index.getX(j + k)))
      assert.ok(tri.getArea() > 1e-8)
      const at = tri.getMidpoint(new T.Vector3())
      if (at.y > 0.475) continue
      count++
      ray.set(at.applyMatrix4(m), tri.getNormal(new T.Vector3()).negate().transformDirection(m))
      const hit = ray.intersectObjects(collars, false)[0]
      assert.ok(hit?.distance > 0.0015 && hit.distance < 0.002, 'paint gap ' + hit?.distance)
    }
    assert.equal(count, 16 * 12)
    // The sunward overhang shades the top margin and leaves the field exposed.
    for (const [h, blocked] of [
      [0.5, true],
      [0.47, false],
    ]) {
      const p = base.clone().add(onSun)
      p.y += h
      ray.set(p, sun)
      ray.far = 0.1
      assert.equal(ray.intersectObject(heads, false).length > 0, blocked)
      ray.far = Infinity
    }
  }
  states.sort((a, b) => a.x - b.x)
  for (const [i, { x, y }] of states.entries())
    for (const [u, h] of marks[i]) {
      for (const [a, b, white] of [
        [u, h, true],
        [u, h + (h < 90 ? 24 : -24), false],
      ]) {
        ray.setFromCamera(new T.Vector2((x + a) / 4235 - 1, 1 - (y - b) / 3083.5), cam)
        const hit = ray.intersectObjects([heads, ...collars], false)[0]
        assert.ok(hit)
        assert.equal(hit.object === heads, white, [i, a, b].join())
      }
    }
})
