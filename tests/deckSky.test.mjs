import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { inflateSync } from 'node:zlib'
import * as T from 'three'
import { places } from '../src/model.ts'
import { flush } from '../src/kit.ts'
import { quayBoat } from '../src/quayBoat.ts'

// Read the linear, single-channel, unfiltered PNG emitted by planarSky.
// Match the texture's bilinear samples, including TextureLoader's Y flip.
function visibility(png) {
  const w = png.readUInt32BE(16),
    h = png.readUInt32BE(20)
  const start = png.indexOf('IDAT') + 4
  const data = inflateSync(png.subarray(start, start + png.readUInt32BE(start - 8)))
  assert.equal(data.length, (w + 1) * h)
  for (let i = 0; i < h; i++) assert.equal(data[i * (w + 1)], 0)
  return ({ x: u, y: v }) => {
    const x = u * w - 0.5,
      y = (1 - v) * h - 0.5
    const i = Math.floor(x),
      j = Math.floor(y)
    assert.ok(i >= 0 && j >= 0 && i + 1 < w && j + 1 < h)
    const offset = j * (w + 1) + 1 + i
    const line = (k) => T.MathUtils.lerp(data[k], data[k + 1], x - i)
    return T.MathUtils.lerp(line(offset), line(offset + w + 1), y - j) / 255
  }
}

test('Poiret · the deck bake places a local contact at every chair foot and table base', () => {
  const sample = visibility(readFileSync(new URL('../src/deck-sky.png', import.meta.url)))
  const down = new T.Vector3(0, -1, 0),
    ray = new T.Raycaster(),
    m = new T.Matrix4()
  for (const boat of places.filter((p) => p.kind === 'boat')) {
    const scene = new T.Scene()
    quayBoat(boat)
    flush(scene, null)
    const deck = scene.children.find((o) => o.geometry.name === 'Poiret deck')
    function light(p) {
      ray.set(p.clone().addScaledVector(down, -1), down)
      const [hit] = ray.intersectObject(deck)
      assert.ok(hit, 'Furniture misses deck')
      return sample(hit.uv)
    }
    let chairs = 0,
      tables = 0
    for (const mesh of scene.children) {
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m)
        const s = new T.Vector3().setFromMatrixScale(m)
        const foot =
          mesh.geometry.type === 'BoxGeometry' &&
          Math.abs(s.x - 0.027) < 0.001 &&
          Math.abs(s.z - 0.024) < 0.001 &&
          s.y > 0.4
        const base =
          mesh.geometry.type === 'CylinderGeometry' &&
          Math.abs(s.x - 0.047) < 0.001 &&
          Math.abs(s.y - 0.7) < 0.001
        if (!foot && !base) continue
        const p = new T.Vector3(0, -0.5, 0).applyMatrix4(m)
        let ring = 0
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4
          ring += light(p.clone().add(new T.Vector3(0.07 * Math.cos(a), 0, 0.07 * Math.sin(a)))) / 8
        }
        const centre = light(p)
        const label = (foot ? 'chair' : 'table') + ' at ' + p.toArray()
        assert.ok(centre < 0.8 && ring - centre > 0.07, 'Weak or misplaced contact on ' + label)
        assert.ok(ring > 0.5, 'Over-dark contact on ' + label)
        if (foot) chairs++
        else tables++
      }
    }
    assert.ok(chairs > 0 && tables > 0)
  }
})
