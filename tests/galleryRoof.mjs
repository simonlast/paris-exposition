import assert from 'node:assert/strict'
import * as T from 'three'
import { deck, galleryAt, groundHeight, rad } from '../src/model.ts'
import { matches } from '../src/matches.ts'

export function lens(id) {
  const m = matches.find((v) => v.id === id)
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
  const rol = lens('751')
  const row = (x, y, z) => (1 - new T.Vector3(x, y, z).project(rol).y) * (6167 / 2)
  for (const side of [-1, 1]) {
    ray.layers.set(side > 0 ? 1 : 2)
    const x = 11.25 * side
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
        const scale = side < 0 && i < crest.length ? (crest[i] - y) / 9.04 : 1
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
}
