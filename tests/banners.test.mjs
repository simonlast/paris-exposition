import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { britishBanners } from '../src/britishBanners.ts'
import { britain } from '../src/britain.ts'
import { britishSite, britishFrame } from '../src/britishMetal.ts'
import { group, flush } from '../src/kit.ts'
import { matches } from '../src/matches.ts'
import { rad, groundHeight } from '../src/model.ts'
import { britishPlaster } from './britishScene.mjs'
import { parisLight } from '../src/parisLight.ts'

test('A45534 · the pennants hang clear of all three masts and the curved wall', () => {
  const scene = new T.Scene()
  britishBanners(scene)
  assert.equal(scene.children.length, 1)
  const mesh = scene.children[0],
    g = mesh.geometry,
    p = g.attributes.position
  assert.ok(mesh.castShadow && mesh.receiveShadow && g.index.count / 3 < 14000)
  assert.ok(g.attributes.normal.array.every(Number.isFinite))
  const hems = [0, 0, 0]
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (y > 11.62 || z > -3.1) continue
    assert.ok(Math.abs(x) > 7.59, 'cloth penetrates masonry')
    const d = Math.hypot(Math.abs(x) - 7.83, z + (z > -6 ? 4.3 : 9.7))
    assert.ok(d > 0.092, 'cloth penetrates mast')
    hems[x > 0 ? 2 : z > -6 ? 0 : 1]++
  }
  assert.ok(hems.every((n) => n > 200))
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
  britishBanners(flags)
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

test('four tapered standards · calm and gust keep rods fixed and folded hems clear', () => {
  const scene = new T.Scene()
  const wind = britishBanners(scene)
  const p = scene.children[0].geometry.attributes.position
  const peak = [0, 0, 0, 0]
  let calm = 0
  // Sweep a minute of the analytic field over the actual vertices.
  for (let step = 0; step < 240; step++) {
    wind(step / 4)
    if (wind.bends.every((v) => v.length() < 0.04)) calm++
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const mast = z > 0 ? 3 : x > 0 ? 2 : z > -6 ? 0 : 1
      const wave = wind.bends[mast]
      const d = Math.max(0, 15.18 - y) / 6.4
      const dx = d * d * (wave.x + wave.z * (1 - d))
      const dz = d * d * (wave.y + wave.w * (1 - d))
      const offset = Math.hypot(dx, dz)
      if (y >= 15.28 || !step) assert.equal(offset, 0)
      peak[mast] = Math.max(peak[mast], offset)
      if (y > 11.62 || mast === 3) continue
      assert.ok(Math.abs(x + dx) > 7.59)
      assert.ok(Math.hypot(Math.abs(x + dx) - 7.83, z + dz + (mast ? 9.7 : 4.3)) > 0.092)
    }
  }
  assert.ok(calm > 30, 'no quiet intervals')
  assert.ok(
    peak.every((m) => m > 0.026 && m < 0.19),
    String(peak),
  )
  wind(0)
  assert.ok(
    wind.bends.every((v) => v.length() === 0),
    'archive and reduced-motion hold',
  )
})

test('Each pennant samples its own device continuously over the upper pleats', () => {
  const scene = new T.Scene(),
    sheet = new T.Texture()
  britishBanners(scene, sheet)
  const mesh = scene.children[0]
  assert.equal(mesh.material.map, sheet)
  const { position: p, uv } = mesh.geometry.attributes
  const spans = [
    [1, 0],
    [1, 0],
    [1, 0],
  ]
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i) * 832,
      v = (1 - uv.getY(i)) * 320
    if (Math.abs(u - 800) < 0.01) continue // rods, cords, plain field
    const panel = p.getX(i) > 0 ? 2 : p.getZ(i) > -6 ? 0 : 1
    const across = (u - 8 - panel * 256) / 240
    assert.ok(across > -0.001 && across < 1.001)
    if (v < 220) assert.ok(p.getY(i) > 13.9)
    spans[panel][0] = Math.min(spans[panel][0], across)
    spans[panel][1] = Math.max(spans[panel][1], across)
  }
  for (const [lo, hi] of spans) assert.ok(hi - lo > 0.999)
})
