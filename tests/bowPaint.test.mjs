import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { berth, places } from '../src/model.ts'
import { group, flush } from '../src/kit.ts'
import { quayBoat } from '../src/quayBoat.ts'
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
      if (Math.abs(body.matrixWorld.elements[5] - 2.08) > 0.0001) continue
      const head = new T.Vector3(0, 0.5, 0).applyMatrix4(body.matrixWorld)
      const toward = camera.position.clone().sub(head).setY(0).setLength(0.108)
      head.add(toward).project(camera)
      shafts.push({ body, x: 4235 * (1 + head.x), y: 3083.5 * (1 - head.y) })
    }
  }
  assert.equal(shafts.length, 4)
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
