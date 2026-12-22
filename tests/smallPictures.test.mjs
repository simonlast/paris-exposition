import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { keepPictures } from '../src/renderer/keep.ts'
import { cameFrom, nameOf, originOf, starting } from '../src/renderer/pictures.ts'
import { halved } from '../tools/smallPictures.mjs'

test('A small picture is halved as the card does it', () => {
  const black = [0, 0, 0, 255],
    white = [255, 255, 255, 255]
  const half = [...black, ...white, ...black, ...white]
  // Colours are averaged as light, numbers as they are.
  assert.deepEqual([...halved(half, 2, 2, 1, true).data], [188, 188, 188, 255])
  assert.deepEqual([...halved(half, 2, 2, 1, false).data], [128, 128, 128, 255])
  const long = halved(new Uint8Array(7 * 2 * 4).fill(9), 7, 2, 2, false)
  assert.deepEqual([long.width, long.height, long.data.length], [1, 1, 4])
})
test('A picture has one name, whatever address the build gives it', () => {
  assert.equal(nameOf('./bridge/oak.webp?0123456789'), 'bridge/oak.webp')
  assert.equal(nameOf('/paris-exposition/assets/aisle-sky-BznZ1HIT.png'), 'aisle-sky.png')
  assert.equal(nameOf('./assets/max-B_-q1_x2.webp'), 'max.webp')
})

test('The scene opens with full pictures only where they show, or where that cannot be told', async (t) => {
  const fetched = []
  t.mock.method(globalThis, 'fetch', async (url) => {
    fetched.push(url)
    return { ok: true, blob: async () => url }
  })
  globalThis.createImageBitmap = async () => ({ width: 2048, height: 2048, close() {} })
  t.after(() => delete globalThis.createImageBitmap)
  const renderer = {
    getContext: () => ({ getExtension: () => null, createFramebuffer: () => ({}) }),
    state: {},
    properties: new WeakMap(),
  }
  renderer.properties.get = () => ({})
  const scene = new T.Scene()
  const small = { width: 256, height: 256, close() {} }
  const hang = (name, away, late) => {
    const map = new T.Texture(small)
    map.colorSpace = T.SRGBColorSpace
    cameFrom(map, name, true, { width: 2048, height: 2048, level: 3, colour: true })
    starting.set(map.source, { map, since: performance.now(), late })
    if (away === undefined) return map
    const wall = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshStandardMaterial({ map }))
    wall.position.z = -away
    scene.add(wall)
    return map
  }
  const near = hang('near', 3)
  const far = hang('far', 300)
  const loose = hang('loose')
  const numbers = hang('numbers', 300)
  numbers.colorSpace = T.NoColorSpace
  scene.updateMatrixWorld(true)
  const kept = keepPictures(renderer)
  kept.look(scene)
  await kept.open(new T.Vector3(), 900)
  assert.deepEqual(fetched.sort(), ['loose', 'near', 'numbers'])
  assert.equal(near.image.width, 2048)
  assert.equal(originOf(near).level, 0)
  assert.equal(loose.image.width, 2048)
  assert.equal(far.image, small)
  assert.equal(originOf(far).level, 3)
  assert.equal(starting.size, 0)
})
