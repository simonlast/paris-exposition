import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { gant } from '../src/places/gant/gant.ts'
import { decodeDisplay, pane } from '../src/places/gant/gantDisplay.ts'
import { gantGlass, gantGlobe, gantRoof, globe, roofHeight } from '../src/places/gant/gantFace.ts'
import { gantTile, gantTileSize } from '../src/places/gant/gantTile.ts'
import { flush, group } from '../src/kit/kit.ts'
import { approach, inside, places, walkable } from '../src/world/model.ts'

const p = places.find((site) => site.ref === '46')
const half = p.w / 2,
  end = p.d / 2
const scene = new T.Scene()
group(p.x, 0, p.z, 0, () => gant(p))
flush(scene, new T.MeshBasicMaterial())
// Painted shapes are pooled by distance. The tests only need the roof among them.
const meshes = scene.children.filter((o) => o.isInstancedMesh)
const glass = new T.Mesh(gantGlass(), new T.MeshBasicMaterial())
glass.position.set(p.x, p.h - gantRoof.sunk, p.z)
glass.updateMatrixWorld()
const origin = new T.Vector3(p.x, 0, p.z)
function hit(x, y, z, dx, dy, dz) {
  const eye = new T.Vector3(x, y, z).add(origin)
  const ray = new T.Raycaster(eye, new T.Vector3(dx, dy, dz))
  const [a] = ray.intersectObjects([...meshes, glass], false)
  assert.ok(a, `Open Ganterie face from ${eye.toArray()}`)
  return a.point.sub(origin)
}
const near = (v, target, tol = 0.002) => assert.ok(Math.abs(v - target) < tol, `${v} vs ${target}`)

test('Ganterie case recesses, open door and its cord, clipped shoulders and three flights', () => {
  for (const s of [-1, 1]) {
    for (const z of [-2.943, 2.943]) {
      const limit = (y) => s * hit(s * 6, y, z, -s, 0, 0).x - half
      // Through the glass to the back of the hollow behind it.
      near(limit(1.3), -0.76)
      assert.ok(limit(0.835) - limit(1.3) > 1.2)
      assert.ok(limit(2.07) - limit(1.3) > 1.2)
    }
    const rear = (x, y) => hit(s * x, y, 10, 0, 0, -1).z - end
    near(rear(0.19, 1.3), 0.012)
    near(rear(0.03, 1.6), 0.059, 0.004)
    assert.ok(rear(1.25, 3.73) > 0.98 && rear(1.25, 3.32) < 0.1)
    assert.ok(rear(1.66, 0.02) > 0.98)
    for (let i = 0; i < 4; i++) {
      const rise = 0.17 * (i + 1)
      near(hit(0.62 * s, 1.5, end + 1.97 - i * 0.318, 0, -1, 0).y, rise)
      near(hit(2.3 * s, 1.5, -end - 1.76 + i * 0.279, 0, -1, 0).y, rise)
    }
    near(hit(1.707 * s, 1.5, end + 1.63, 0, -1, 0).y, 0.848)
  }
})

test('Ganterie windows hold their goods behind the glass and inside the hollow', () => {
  const pack = gunzipSync(readFileSync(new URL('../src/places/gant/gantDisplay.bin', import.meta.url)))
  const data = pack.buffer.slice(pack.byteOffset, pack.byteOffset + pack.byteLength)
  const [south, north, ...panels] = decodeDisplay(data)
  for (const [name, g] of panels) {
    // Carved into the wall, never proud of it, and shallower than its hollow.
    g.computeBoundingBox()
    const { min, max } = g.boundingBox
    assert.ok(max.z < 0.001 && min.z > -0.0295, `${name} runs from ${min.z} to ${max.z}`)
    near(max.x, 2.0325)
  }
  for (const [side, g] of [south, north]) {
    g.computeBoundingBox()
    const { min, max } = g.boundingBox
    assert.ok(max.z < pane.z - 0.004, `${side} goods touch the glass at ${max.z}`)
    assert.ok(min.z > -0.76 && min.x > -2.05 && max.x < 2.05, side + ' goods leave the window')
    // The faces need fine triangles. Only a visitor at the glass draws them all:
    // farther off the distance tiers take over, and no view of perf:check changes.
    assert.ok(g.index.count / 3 < 110000)
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
  }
})
test('Ganterie covered front and hipped glass roof leave no slot against sky', () => {
  const front = (y) => -hit(0, y, -10, 0, 0, 1).z - end
  near(front(0.02), 1.315)
  near(front(1.3), 1.062)
  for (let x = -3.78; x < 3.82; x += 0.13) {
    near(hit(x, 3, -end - 0.37, 0, 1, 0).y, 3.635)
    const z = -hit(x, 3.85, -10, 0, 0, 1).z - end
    near(z, Math.sqrt(36 - x * x) - 4.08, 0.01)
  }
  // The plain parapet is level on all four sides, and the glass rises behind it
  // to a ridge that stops short of both ends. A45593S and A-144_0025.
  for (const s of [-1, 1]) {
    near(hit(0.27, p.h - 0.05, 10 * s, 0, 0, -s).z * s, end)
    near(hit(10 * s, p.h - 0.05, 0.3, -s, 0, 0).x * s, half)
    const above = (x, z) => hit(x, 9, z, 0, -1, 0).y - p.h
    near(above(0.12, 2.5 * s), gantRoof.rise - gantRoof.sunk, 0.06)
    near(above(0.12, 5.9 * s), roofHeight(0.12, 5.9) - gantRoof.sunk, 0.01)
    // The eaves lie behind the parapet.
    near(above(0.12, 6.6 * s), 0)
    for (const u of [0.15, 1.4, 2.9]) {
      const field = above(u * s, 0.28)
      near(field, roofHeight(u, 0.28) - gantRoof.sunk, 0.014)
      const rise = above(u * s, 0) - field
      assert.ok(rise > 0.008 && rise < 0.04, `bar stands ${rise} above the glass`)
    }
  }
})

test('Ganterie tiles are closed, face outwards and stay off the wall behind', () => {
  const { w, h, front, crown } = gantTileSize
  // Eight whole courses and the foot of a ninth fill the wall up to the coping.
  near(0.185 + 8 * h + crown, 4.97, 0.005)
  for (const left of [true, false])
    for (const short of [true, false]) {
      const g = gantTile(left, short),
        at = g.getAttribute('position')
      assert.ok(at.count / 3 < 1000, `${at.count / 3} triangles`)
      // Seen from the front, the cuts and the face cover the half tile once.
      let area = 0
      for (let i = 0; i < at.count; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => new T.Vector3().fromBufferAttribute(at, i + k))
        const turn = b.sub(a).cross(c.sub(a)).z / 2
        assert.ok(turn > -1e-6, `triangle ${i / 3} faces the wall`)
        if (a.z <= front + 1e-6) area += turn
      }
      const domes = short ? 0 : Math.PI * (0.18 * 0.106 + 0.13 * 0.086) * w * h
      assert.ok(Math.abs(area - w * (short ? crown : h)) < domes + 1e-4, `area ${area}`)
      g.computeBoundingBox()
      assert.ok(g.boundingBox.min.z > 0 && g.boundingBox.max.z < 0.055)
      near(g.boundingBox.max.x, w)
    }
})

test('Ganterie collision covers built toes and both outer walks remain clear', () => {
  const m = new T.Matrix4(),
    v = new T.Vector3()
  for (const mesh of meshes) {
    const pos = mesh.geometry.getAttribute('position')
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m)
      for (let j = 0; j < pos.count; j++) {
        v.fromBufferAttribute(pos, j).applyMatrix4(m)
        // The tiles reach the plan's edge to a hair.
        if (v.y < 2) assert.ok(inside(p, v.x, v.z, 0.001), `outside ${v.toArray()}`)
      }
    }
  }
  // The Lambert lawn begins 1.7 m behind the south wall on the east side.
  for (let z = p.z - 10; z <= p.z + 8.2; z += 0.25) {
    // The crated conifers of A47967S stand along the front, inside this line.
    for (const x of [0, p.x - 6.1, p.x + 5.5]) assert.ok(walkable(x, z), `blocked ${x}, ${z}`)
  }
  const a = approach(p)
  assert.ok(walkable(a.x, a.z))
})

test('Ganterie globes rest in their collars, and the collars on the steps', () => {
  const g = gantGlobe()
  g.computeBoundingBox()
  near(g.boundingBox.min.y, 0, 1e-6)
  assert.ok(globe.sunk > 0.01)
  near(g.boundingBox.max.y, globe.collar - globe.sunk + 2 * globe.r, 0.004)
  for (const s of [-1, 1])
    for (const z of [-2.943, 2.943])
      for (const a of [-1, 1])
        for (const [y, u] of [
          [5.95, 1.74],
          [6.27, 1.12],
        ]) {
          // The painted globe is pooled apart, so look for the coping under it.
          near(hit(s * (half + 0.2), 9, z + a * u, 0, -1, 0).y, y, 0.002)
        }
})
