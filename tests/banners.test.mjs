import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { britishBanners } from '../src/places/britain/banners.ts'
import { britain } from '../src/places/britain/index.ts'
import { britishSite, britishFrame } from '../src/places/britain/metal.ts'
import { group, flush } from '../src/kit/kit.ts'
import { matches } from '../src/archive/matches.ts'
import { rad, groundHeight } from '../src/world/model.ts'
import { britishPlaster } from './britishScene.mjs'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { hoistFlags } from '../src/kit/flags/index.ts'
import { clothKind, keepCloth, unpackCloth } from '../src/kit/flags/cloth.ts'
import { parisLight } from '../tools/light/photoHours.ts'

const pack = gunzipSync(readFileSync(new URL('../src/kit/flags/cloth.bin', import.meta.url)))
keepCloth(unpackCloth(pack.buffer.slice(pack.byteOffset, pack.byteOffset + pack.byteLength)))
function hung(scene) {
  britishBanners(scene)
  hoistFlags(scene)
  scene.updateMatrixWorld(true)
  return scene.children.find((o) => o.name === 'Flags gonfalon')
}

test('A45534 · four banners hang clear of the masts and the curved wall at every moment', () => {
  const mesh = hung(new T.Scene())
  assert.equal(mesh.count, 4)
  const kind = clothKind('gonfalon')
  const points = (kind.nx + 1) * (kind.ny + 1)
  const local = britishFrame().invert()
  const p = new T.Vector3(),
    m = new T.Matrix4()
  const masts = [
    [-7.83, -4.3],
    [-7.83, -9.7],
    [7.83, -9.7],
  ]
  masts.forEach(([x, z], i) => {
    mesh.getMatrixAt(i, m)
    m.premultiply(local)
    let nearest = 9,
      inside = 9
    for (let f = 0; f < kind.count; f += 6)
      for (let k = 0; k < points; k += 3) {
        const at = (e) =>
          kind.mean[3 * k + e] + T.DataUtils.fromHalfFloat(kind.places[4 * (f * points + k) + e])
        p.set(at(0), at(1), at(2)).applyMatrix4(m)
        nearest = Math.min(nearest, Math.hypot(p.x - x, p.z - z))
        if (p.y < 11.62) inside = Math.min(inside, Math.abs(p.x))
      }
    assert.ok(nearest > 0.03, `banner ${i} runs through its mast, ${nearest}`)
    assert.ok(inside > 7, `banner ${i} runs into the wall, ${inside}`)
  })
})

test('A45534 · rays through the photographed shadow hit the banner, adjacent sunlit rays miss it', () => {
  const m = matches.find((o) => o.id === 'A45534')
  const c = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
  c.position.set(m.x, m.eye + groundHeight(m.x, m.z), m.z)
  c.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  c.projectionMatrix.elements[9] = 2 * m.shift
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
  c.updateMatrixWorld()
  const flags = new T.Scene(),
    building = new T.Scene()
  hung(flags)
  const site = britishSite
  group(site.x, 0, site.z, site.rot, () => britain(site))
  flush(building, new T.MeshStandardMaterial())
  building.add(...britishPlaster(britishFrame()))
  flags.updateMatrixWorld()
  building.updateMatrixWorld()
  const local = britishFrame().invert(),
    sun = parisLight(m.id).sun
  const ray = new T.Raycaster()
  function occluded(x, y) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), c)
    const wall = ray.intersectObject(building)[0].point
    assert.ok(wall.clone().applyMatrix4(local).z < -1.6)
    ray.set(wall, sun)
    return ray.intersectObject(flags).length > 0
  }
  for (const [x, y] of [
    [1665, 860],
    [1690, 923],
    [1720, 1000],
    [1754, 1110],
    [1763, 1175],
  ])
    assert.ok(occluded(x, y), 'missed ' + x + ',' + y)
  for (const [x, y] of [
    [1665, 705],
    [1610, 952],
    [1675, 1140],
    [1763, 1280],
  ])
    assert.ok(!occluded(x, y), 'stray shadow at ' + x + ',' + y)
})
