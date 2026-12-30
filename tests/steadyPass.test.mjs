import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { tiles } from '../src/marquetry/arrivals.ts'
import { comers, steadyPass } from '../src/renderer/steady.ts'

test('What passes over into the picture costs nothing in pictures where nothing comes', () => {
  const pass = steadyPass({})
  const used = []
  const renderer = {
    setRenderTarget() {},
    render: ({ material }) => used.push('COMES' in material.defines),
  }
  const eye = new T.PerspectiveCamera()
  let coming
  comers.ask = () => coming
  let time = 1e6
  const draw = () => pass.render(renderer, eye, 64, 40, (time += 16))
  // Made with the first picture, while nobody looks.
  draw()
  draw()
  draw()
  coming = new Uint8Array(tiles[0] * tiles[1]).fill(200)
  draw()
  coming = undefined
  draw()
  comers.ask = undefined
  assert.deepEqual(used, [true, false, false, true, false])
})
