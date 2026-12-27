import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {
  finishFinePlants,
  lateBeds,
  nursery,
  openWithoutFinePlants,
  grow,
  plantBedding,
  raisePlants,
} from '../src/plants/bedding.ts'
import { lateShapes } from '../src/renderer/late.ts'

test('The plants within arm’s reach and the others make up the whole nursery', () => {
  const fine = nursery.filter(({ level }) => level.fine).length
  assert.ok(fine > 20)
  const count = (late) => [0, 1, 2].reduce((n, share) => n + raisePlants(share, 3, late).length, 0)
  assert.equal(count(true), fine)
  assert.equal(count(false), nursery.length - fine)
})

test('A bed takes its finest plants late, but never while somebody stands close', async () => {
  openWithoutFinePlants()
  const at = (x) => ({
    x,
    y: 0,
    z: 0,
    size: 1,
    height: 1,
    turn: 0,
    tilt: new T.Vector3(0, 1, 0),
    colour: 0xffffff,
    shade: 1,
  })
  grow('salvia', [at(1), at(101)])
  const scene = new T.Scene()
  const show = plantBedding(scene, { value: 0 })
  const drawn = (name) => scene.children.filter((m) => m.name === name && m.visible && m.count).length
  const camera = new T.PerspectiveCamera()
  const late = lateShapes(camera)
  // Looking down at the bed below.
  camera.rotation.x = -Math.PI / 2
  const go = (x) => {
    camera.position.set(x, 1.6, 0)
    camera.updateMatrixWorld()
    late.step()
    show(camera.position)
  }
  go(1)
  assert.deepEqual([drawn('Bedding · salvia · fine'), drawn('Bedding · salvia')], [0, 1])

  await finishFinePlants()
  let asked = 0
  late.add(...lateBeds(async () => asked++))
  await late.start()
  assert.equal(asked, 1)
  go(1)
  assert.deepEqual([drawn('Bedding · salvia · fine'), drawn('Bedding · salvia')], [0, 1])

  // Arriving at the other bed in one leap, as from a photograph.
  go(101)
  assert.deepEqual([drawn('Bedding · salvia · fine'), drawn('Bedding · salvia')], [1, 0])
  // The first one took its own meanwhile.
  go(1)
  assert.deepEqual([drawn('Bedding · salvia · fine'), drawn('Bedding · salvia')], [1, 0])
})
