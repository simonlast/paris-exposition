import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as T from 'three'
import { decodeCast, lateStatues, lightCasts, sculpture } from '../src/kit/sculpture.ts'
import { sites } from '../src/kit/sculptureSites.ts'
import { lightStatues } from '../tools/statues.mjs'

const full = (name) =>
  decodeCast(new Uint8Array(readFileSync(`public/sculpture/${name}.bin`)).buffer, name)
const light = lightCasts(new Uint8Array(lightStatues('.')))

test('The light file holds the light shape of every statue, number for number', () => {
  for (const name of new Set(sites.map((s) => s.cast))) {
    const { far } = full(name),
      own = light.get(name).far
    assert.equal(own.userData.unit, far.userData.unit)
    assert.deepEqual(own.index.array, far.index.array)
    for (const key of ['position', 'normal'])
      assert.deepEqual(own.attributes[key].array, far.attributes[key].array)
  }
})
test('A statue that waits for its full shape is drawn light from every distance', () => {
  const scene = new T.Scene()
  const maps = () => ({ normals: new T.Texture(), shade: new T.Texture() })
  const stock = new Map([...light].map(([name, cast]) => [name, { ...cast, ...maps(), late: true }]))
  const { waiting } = sculpture(scene, stock)
  assert.equal(waiting.length, sites.length)
  scene.updateMatrixWorld(true)
  const eye = new T.PerspectiveCamera()
  for (const { lod, near, far } of waiting) {
    eye.position.copy(lod.position)
    eye.updateMatrixWorld()
    lod.update(eye)
    assert.ok(far.visible && !near.visible)
  }
})

test('A statue that was joined with others stays out of the scene once its pictures are there', () => {
  const maps = () => ({ normals: new T.Texture(), shade: new T.Texture() })
  for (const joined of [false, true]) {
    const stock = new Map([...light].map(([name, cast]) => [name, { ...cast, ...maps(), late: 'maps' }]))
    const scene = new T.Scene()
    const statues = sculpture(scene, stock)
    scene.updateMatrixWorld(true)
    if (joined) for (const { near } of statues.waiting) near.removeFromParent()
    for (const late of lateStatues(statues)) late.show()
    const eye = new T.PerspectiveCamera()
    for (const { lod, near, far } of statues.waiting) {
      assert.ok(near.parent === (joined ? null : lod), 'Its close-up shape is back in the scene')
      eye.position.copy(lod.position)
      eye.updateMatrixWorld()
      lod.update(eye)
      assert.ok(near.visible && !far.visible)
      eye.position.x += 500
      eye.updateMatrixWorld()
      lod.update(eye)
      assert.ok(far.visible && !near.visible)
    }
  }
})
