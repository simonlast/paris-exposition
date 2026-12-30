import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { laterOf } from '../src/marquetry/store.ts'
import { keepLooks } from '../src/renderer/looks.ts'

test('Plants keep what makes them look like themselves', () => {
  const scene = new T.Scene()
  const add = (radius, { loose, ...says } = {}) => {
    const mesh = new T.Mesh(new T.SphereGeometry(radius), new T.MeshStandardMaterial())
    Object.assign(mesh.geometry.userData, says)
    mesh.material.userData.loose = loose
    scene.add(mesh)
    return () => mesh.geometry.userData.everywhere
  }
  const mass = { by: 'data', at: 2 }
  const bamboo = add(1.88, { massed: mass }),
    near = add(0.5, { massed: mass }),
    wall = add(8),
    palm = add(1.5, { loose: true }),
    told = add(2, { massed: mass, everywhere: { later: 0.5 } })
  keepLooks(scene)
  assert.equal(wall(), undefined)
  assert.equal(told().later, 0.5, 'who says so already is left alone')
  assert.equal(palm().later, 0.2)
  // Its coarsest step is off by 18 cm, no more than that is.
  const steps = [0, 0, 0, 2.5, 0.18, 0, 0, 0, 1, 0.08]
  assert.ok(laterOf(bamboo(), { steps }) < 0.18)
  assert.ok(laterOf(bamboo(), { steps }) > 0.08)
  assert.equal(laterOf({ later: 0.3 }, { steps }), 0.3)
  // One seen from close by is off by 4 cm only as four shards. From the next steps on it has flowers.
  const close = [0, 0, 0, 0.5, 0.038, 0, 0, 0, 0.4, 0.032, 0, 0, 0, 0.3, 0.027, 0, 0, 0, 0.3, 0.019]
  assert.ok(laterOf(near(), { steps: close }) <= 0.027)
  assert.ok(laterOf(near(), { steps: close }) > 0.019)
})

test("A lawn at one's feet is never bare", async () => {
  const { grow, plantBedding } = await import('../src/plants/bedding.ts')
  const { clusters, ready } = await import('../src/marquetry/cut.ts')
  await ready
  grow('sward', [{ x: 0, y: 0, z: 0 }])
  const scene = new T.Scene()
  plantBedding(scene, { value: 0 })
  keepLooks(scene)
  const lawns = scene.children.filter(({ name }) => name.includes('sward'))
  assert.ok(lawns.length >= 6)
  for (const { name, geometry } of lawns) {
    const plain = ({ count, itemSize }, of) =>
      Float32Array.from({ length: count * itemSize }, (_, i) =>
        of.getComponent(Math.floor(i / itemSize), i % itemSize),
      )
    const { position, normal } = geometry.attributes
    const { steps } = clusters(
      plain(position, position),
      Uint32Array.from(geometry.index.array),
      plain(normal, normal),
      [0, 0, 0],
      [6, 6, 6],
    )
    // Without its steps a tile has some 30 of its hundreds of blades.
    const from = laterOf(geometry.userData.everywhere, { steps })
    for (let i = 4; i < steps.length; i += 5) assert.ok(steps[i] >= from, `${name}: ${steps[i]}`)
  }
})

test('A shrub throws its shade before its crisp shadow shows', async () => {
  const { grow, plantBedding } = await import('../src/plants/bedding.ts')
  const { clusters, cut, ready } = await import('../src/marquetry/cut.ts')
  const { offWithout } = await import('../src/marquetry/store.ts')
  await ready
  // They stand around Moser's garden.
  const kinds = ['privet', 'laurel', 'olive', 'rhododendron']
  for (const kind of kinds) grow(kind, [{ x: 0, y: 0, z: 0 }])
  const scene = new T.Scene()
  plantBedding(scene, { value: 0 })
  keepLooks(scene)
  const shrubs = scene.children.filter((mesh) => mesh.castShadow)
  assert.equal(shrubs.length, kinds.length)
  // How much of the light from above each stops, in squares of 2 cm.
  const shade = (made, position, there) => {
    const { index, first, count, stand, steps } = made
    const here = Uint8Array.from({ length: steps.length / 5 }, (_, s) => there(s))
    const at = (v, k) =>
      v < position.length / 3 ? position[3 * v + k] : stand[3 * v - position.length + k]
    const dark = new Set()
    cut({ ...made, here }, 0, 1e-3, 0, 1e-9, (i) => {
      for (let j = first[i]; j < first[i] + count[i]; j += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => [0, 2].map((axis) => at(index[j + k], axis) / 0.02))
        const side = (p, q, x, z) => (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0])
        const all = Math.sign(side(a, b, ...c))
        const [xs, zs] = [0, 1].map((k) => [a[k], b[k], c[k]])
        for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++)
          for (let z = Math.floor(Math.min(...zs)); z <= Math.max(...zs); z++)
            if (
              [
                [a, b],
                [b, c],
                [c, a],
              ].every(([p, q]) => all * side(p, q, x + 0.5, z + 0.5) >= 0)
            )
              dark.add(1e4 * x + z)
      }
    })
    return dark.size
  }
  for (const { name, geometry } of shrubs) {
    const list = ({ count }, of) =>
      Float32Array.from({ length: 3 * count }, (_, i) => of.getComponent(Math.floor(i / 3), i % 3))
    const { position, normal } = geometry.attributes
    const places = list(position, position)
    const made = clusters(
      places,
      Uint32Array.from(geometry.index.array),
      list(normal, normal),
      [0, 0, 0],
      [6, 6, 6],
    )
    const { everywhere } = geometry.userData
    assert.ok(everywhere.shade, name)
    const { steps } = made
    const from = laterOf(everywhere, { steps })
    const whole = shade(made, places, () => 1)
    const waits = (s) => steps[5 * s + 4] >= from || offWithout(made, s) > 0
    assert.ok(shade(made, places, waits) > 0.9 * whole, `${name} lacks shade`)
    // What has its outline alone would not do.
    assert.ok(shade(made, places, (s) => offWithout(made, s) > 0) < 0.7 * whole, name)
  }
})
