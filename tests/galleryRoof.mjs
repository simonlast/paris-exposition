import assert from 'node:assert/strict'
import * as T from 'three'
import { deck, galleryAt, groundHeight, rad } from '../src/model.ts'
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
}
