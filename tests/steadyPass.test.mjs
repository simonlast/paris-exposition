import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { tiles } from '../src/marquetry/arrivals.ts'
import { comers, steadyPass } from '../src/renderer/steady.ts'

test('What passes over into the picture is drawn only where something comes, and nothing twice', () => {
  const pass = steadyPass({ drawn: { value: null } })
  const used = []
  // How much of the picture each program draws.
  const share = ({ geometry, visible }) => {
    if (!visible) return 0
    const { position } = geometry.attributes
    let sum = 0
    for (let k = 0; k < geometry.drawRange.count; k += 3) {
      const [a, b, c] = [0, 1, 2].map((i) => geometry.index.getX(k + i))
      const x = (i) => position.getX(i),
        y = (i) => position.getY(i)
      const area = ((x(b) - x(a)) * (y(c) - y(a)) - (x(c) - x(a)) * (y(b) - y(a))) / 8
      assert.ok(area > 0, 'seen from the front')
      sum += area
    }
    return Math.round(1e4 * sum) / 1e4
  }
  const renderer = {
    getContext: () => ({ getExtension: () => null }),
    setRenderTarget() {},
    render({ children }) {
      const of = (comes) => children.find(({ material }) => 'COMES' in material.defines === comes)
      used.push([share(of(false)), share(of(true))])
    },
  }
  const eye = new T.PerspectiveCamera()
  let coming
  comers.ask = () => coming
  let time = 1e6
  const draw = () => pass.render(renderer, eye, 64, 40, (time += 16))
  const some = (...at) => {
    const all = new Uint8Array(2 * tiles[0] * tiles[1])
    for (const k of at) all.set([200, 100], 2 * k)
    return all
  }
  // Both are made with the first picture, while nobody looks.
  draw()
  draw()
  coming = some(70, 71, 300)
  draw()
  coming = some(...Array(tiles[0] * tiles[1]).keys())
  draw()
  // So scattered that it isn't worth it.
  coming = some(
    ...[...Array(tiles[0] * tiles[1]).keys()].filter((k) => (k + Math.floor(k / tiles[0])) % 2),
  )
  draw()
  coming = undefined
  draw()
  comers.ask = undefined
  const three = Math.round((1e4 * 3) / (tiles[0] * tiles[1])) / 1e4
  assert.deepEqual(used, [
    [1, 1],
    [1, 0],
    [1 - three, three],
    [0, 1],
    [0, 1],
    [1, 0],
  ])
})
