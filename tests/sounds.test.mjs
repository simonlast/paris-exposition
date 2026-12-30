import assert from 'node:assert/strict'
import test from 'node:test'
import { loudness, mix } from '../src/app/sounds.ts'

const at = (x, z, y = 1.62, yaw = 0) => ({ x, z, y, yaw, pitch: 0 })
const water = [{ x: 0, y: 5, z: 491, flow: 1 }]

test('A fountain is loudest beside it and lies on the side where it stands', () => {
  const near = mix(at(-9, 491), water),
    far = mix(at(-9, 440), water)
  assert(near.fountain > 5 * far.fountain, `${near.fountain} against ${far.fountain}`)
  assert(near.side > 0.4, 'to the right of whoever looks north from its west')
  assert(mix(at(-9, 491, 1.62, 180), water).side < -0.4, 'and to the left when they turn round')
})

test('The river is heard on the bridge and not at the Invalides', () => {
  assert(mix(at(0, 0)).river > 0.4)
  assert(mix(at(0, 500)).river < 0.01)
})

test('High above the fair the birds go and the wind stays', () => {
  const low = mix(at(0, 200)),
    high = mix(at(0, 200, 400))
  assert(high.birds < 0.2 * low.birds)
  assert(high.wind > 2 * low.wind)
})

test('A walk along the axis has no leap in it', () => {
  let last = mix(at(0, -220), water)
  for (let z = -219.75; z < 560; z += 0.25) {
    const here = mix(at(0, z), water)
    // The far side of a wall may be quieter within a step or two, as in a doorway.
    for (const name of ['birds', 'wind', 'river', 'fountain'])
      assert(Math.abs(here[name] - last[name]) < 0.06, `${name} at ${z}`)
    last = here
  }
})

test('It stays in the background everywhere, right beside the largest fountain too', () => {
  // The recordings are equally loud, so this is the share of one played in full.
  const level = (v) => {
    const heard = mix(v, water)
    return Math.hypot(...Object.keys(loudness).map((name) => heard[name] * loudness[name]))
  }
  for (let z = -220; z < 560; z += 1) assert(level(at(0, z)) < 0.17, `${level(at(0, z))} at ${z}`)
})
