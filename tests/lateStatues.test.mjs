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
const waitingFor = (late) => {
  const maps = () => ({ normals: new T.Texture(), shade: new T.Texture() })
  const scene = new T.Scene()
  const statues = sculpture(
    scene,
    new Map([...light].map(([name, cast]) => [name, { ...cast, ...maps(), late }])),
  )
  scene.updateMatrixWorld(true)
  return statues
}
test('A statue shows its plain stone until its shape and pictures have come, then the full one', () => {
  for (const late of ['shape', 'maps']) {
    const statues = waitingFor(late)
    assert.equal(statues.waiting.length, sites.length)
    for (const { full, first } of statues.waiting) {
      assert.ok(first.visible && !full.visible)
      assert.notEqual(first.material, full.material)
    }
    for (const one of lateStatues(statues)) one.show()
    for (const { full, first } of statues.waiting) assert.ok(full.visible && !first.visible)
  }
})

test('A statue that was joined with others stays out of the scene once its pictures are there', () => {
  const statues = waitingFor('maps')
  for (const { full } of statues.waiting) full.removeFromParent()
  for (const late of lateStatues(statues)) late.show()
  for (const { full } of statues.waiting) assert.ok(!full.parent && full.visible)
})
