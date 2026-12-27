import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { onLayers } from '../src/renderer/onLayers.ts'

test('A camera is given what is on its layers, whatever changes', () => {
  const scene = new T.Scene()
  const things = Array.from({ length: 40 }, (_, i) => {
    const o = new T.Mesh()
    o.layers.mask = 1 + (i % 7)
    return o
  })
  scene.add(...things)
  const right = () => {
    for (const mask of [1, 2, 4, 8]) {
      const layers = new T.Layers()
      layers.mask = mask
      const list = onLayers(scene, layers)
      assert.deepEqual(
        list.map((o) => o.id),
        scene.children.filter((o) => o.children.length || o.layers.mask & mask).map((o) => o.id),
      )
      assert.equal(onLayers(scene, layers), list)
    }
  }
  right()
  things[3].layers.set(3)
  right()
  things[5].layers.enable(3)
  things[5].layers.disable(0)
  right()
  // Something is hung on a thing that is on no layer of these.
  things[8].layers.mask = 16
  right()
  things[8].add(new T.Mesh())
  right()
  scene.remove(things[8], things[9])
  right()
  scene.add(things[9])
  right()
  things[9].layers.mask = 8
  right()
  const late = scene.children.splice(4, 3)
  right()
  scene.children.push(...late)
  late[0].layers.mask = 2
  right()
})
