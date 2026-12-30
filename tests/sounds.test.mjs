import assert from 'node:assert/strict'
import test from 'node:test'
import { loudness, mix, singing } from '../src/app/sounds.ts'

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

test('Rising swaps the sounds of the ground for the city, without a leap', () => {
  const ground = ['birds', 'wind', 'river', 'fountain']
  for (const [x, z] of [
    [0, 0],
    [0, 200],
    [-9, 491],
  ]) {
    assert.equal(mix(at(x, z), water).city, 0)
    let last = mix(at(x, z), water)
    for (let y = 1.62; y < 620; y *= 1.02) {
      const here = mix(at(x, z, y), water)
      for (const name of [...ground, 'city'])
        assert(Math.abs(here[name] - last[name]) < 0.06, `${name} at ${y} m`)
      if (y > 35) for (const name of ground) assert.equal(here[name], 0, `${name} at ${y} m`)
      if (y > 60) assert.equal(here.city, 1)
      last = here
    }
  }
})

test('Birds rest longer than they sing, and never for minutes', () => {
  let sung = 0,
    rest = 0
  for (let t = 0; t < 3600; t++) {
    const now = singing(t)
    sung += now
    rest = now > 0.1 ? 0 : rest + 1
    assert(rest < 100, `silent for ${rest} s at ${t}`)
  }
  assert(sung / 3600 > 0.15 && sung / 3600 < 0.4, `${sung / 3600}`)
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
  for (let z = -220; z < 560; z += 1) assert(level(at(0, z)) < 0.08, `${level(at(0, z))} at ${z}`)
})
