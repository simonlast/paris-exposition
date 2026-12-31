import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { treeForm } from '../src/plants/foliage.ts'
import { plot } from './plants.mjs'

// Draws nothing, as only the lists are looked at here.
const nothing = new Proxy({}, { get: () => () => null, set: () => true })
const row = (many, x = 0) =>
  Array.from({ length: many }, (_, i) => ({ x, z: -10 * i, height: 12, width: 1, angle: 1.18 * i }))
const eye = new T.Vector3()
/** What a visitor sees who stands there and looks along the row, to -z or back. */
function look(z, back) {
  const camera = new T.PerspectiveCamera(55, 1.6, 0.1, 4000)
  camera.position.copy(eye.set(0, 1.62, z))
  camera.rotation.y = back ? Math.PI : 0
  camera.updateMatrixWorld()
  return new T.Frustum().setFromProjectionMatrix(
    camera.projectionMatrix.clone().multiply(camera.matrixWorld.clone().invert()),
  )
}
/** Which trees of the row are drawn as cards and which by their leaves. */
const shown = (scene, trees) => {
  const cards = [],
    leaves = []
  for (const mesh of scene.children) {
    const list = mesh.geometry?.attributes.bunchAt
    if (
      !list ||
      !mesh.visible ||
      !mesh.count ||
      !/^Trees \d+ · (card|star|fan|hand|chip|pair)$/.test(mesh.name)
    )
      continue
    const card = mesh.name.endsWith('card')
    const form = Number(mesh.name.split(' ')[1])
    const own = trees.flatMap((t, n) => (treeForm(t) === form ? [n] : []))
    for (let i = 0; i < mesh.count; i++)
      (card ? cards : leaves).push(own[card ? list.array[i] : Math.floor(list.array[i] / 4096)])
  }
  return { cards: new Set(cards), leaves: new Set(leaves) }
}

test('A tree far off is one card, one closer by its leaves, and every tree is one of the two', () => {
  const trees = row(180)
  const { scene, advance } = plot(trees, nothing)
  for (const [z, back] of [[30], [-1830, true], [30]]) {
    const view = look(z, back)
    for (let i = 0; i < 3; i++) advance(i, eye, view)
    const { cards, leaves } = shown(scene, trees)
    for (let n = 0; n < 180; n++) {
      const away = Math.abs(z + 10 * n)
      assert.ok(cards.has(n) !== leaves.has(n), `tree ${n} at ${away} m from ${z}`)
      if (away < 110) assert.ok(leaves.has(n), `leaves at ${away} m`)
      if (away > 200) assert.ok(cards.has(n), `card at ${away} m`)
    }
  }
})
test('A form of few trees and a page that can draw no views keep the leaves', () => {
  for (const [trees, renderer] of [[row(40), nothing], [row(180)]]) {
    const { scene, advance } = plot(trees, renderer)
    advance(0, eye, look(60))
    const { cards, leaves } = shown(scene, trees)
    assert.equal(cards.size, 0)
    assert.equal(leaves.size, trees.length)
  }
})
test('In a window with twice as many dots a tree keeps its leaves twice as far', () => {
  const trees = row(180)
  const { scene, advance } = plot(trees, nothing)
  Object.assign(globalThis, { innerHeight: 1612, devicePixelRatio: 2 })
  try {
    for (let i = 0; i < 3; i++) advance(i, eye, look(30))
    const { cards, leaves } = shown(scene, trees)
    for (let n = 0; n < 180; n++) {
      const away = 30 + 10 * n
      if (away < 220) assert.ok(leaves.has(n) && !cards.has(n), `leaves at ${away} m`)
      if (away > 400) assert.ok(cards.has(n) && !leaves.has(n), `card at ${away} m`)
    }
  } finally {
    delete globalThis.innerHeight
    delete globalThis.devicePixelRatio
  }
})
