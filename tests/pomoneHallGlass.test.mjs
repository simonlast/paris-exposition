import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { hallLights } from '../src/places/pomone/hallGlass.ts'
import { pomoneFront } from '../src/world/model.ts'
import { pomoneHall } from '../src/places/pomone/pomoneHall.ts'

test('What the show cases mirror are the windows that really stand round the hall', () => {
  const scene = new T.Scene()
  const pictures = { floor: new T.Texture(), rooms: new T.Texture() }
  pomoneHall(scene, new T.Matrix4(), pictures)
  scene.updateMatrixWorld()
  const lit = scene.children.find((m) => m.geometry?.name === 'Pomone hall · light')
  const glass = scene.children.find((m) => m.geometry?.name === 'Pomone hall · glass')
  lit.layers.enableAll()
  const ray = new T.Raycaster()
  for (const { across, at, lights } of hallLights)
    for (const { middle, half, foot, head } of lights)
      for (const [u, v] of [
        [0, 0.5],
        [-0.95, 0.05],
        [0.95, 0.95],
      ]) {
        const y = pomoneFront.landing + foot + v * (head - foot)
        const place = (deep) =>
          across === 'z'
            ? new T.Vector3(middle + u * half, y, deep)
            : new T.Vector3(deep, y, middle + u * half)
        const from = place(at - Math.sign(at) * 0.5)
        ray.set(from, place(at).sub(from).normalize())
        const hit = ray.intersectObject(lit)[0]
        assert.ok(hit && Math.abs(hit.point[across] - at) < 0.03, `no light at ${place(at).toArray()}`)
      }
  // How much each sheet gives back: 8 in a hundred for glass, 2 for the water.
  const sent = new Set(
    Array.from({ length: glass.geometry.attributes.color.count }, (_, i) =>
      glass.geometry.attributes.color.getW(i).toFixed(2),
    ),
  )
  assert.deepEqual([...sent].sort(), ['0.02', '0.08'])
})
