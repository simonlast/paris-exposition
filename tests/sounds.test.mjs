import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import test from 'node:test'
import { beds, calls, mix } from '../src/app/soundMap.ts'

const at = (x, z, y = 1.62, yaw = 0) => ({ x, z, y, yaw, pitch: 0 })
const lalique = { x: 0, y: 5, z: 491, flow: 1 }
// Four rows of trees beside the axis, as on the esplanade.
const trees = Array.from({ length: 160 }, (_, i) => ({
  x: [-38, -30, 30, 38][i % 4],
  z: 120 + 9 * Math.floor(i / 4),
  height: 14,
}))
const around = { water: [lalique, { x: -60, y: 1, z: 60, flow: 0.02 }], trees }
const outdoors = ['leaves', 'air', 'river', 'quay', 'fountain', 'basin'],
  ground = [...outdoors, 'birds']
const total = (v) => {
  const heard = mix(v, around)
  return Math.hypot(...Object.keys(beds).map((name) => heard[name] * beds[name].loud))
}

test('Every sound has its recording', () => {
  for (const name of [...Object.keys(beds), ...Object.keys(calls)])
    assert(
      existsSync(new URL(`../public/sounds/${beds[name]?.file ?? name}.mp3`, import.meta.url)),
      name,
    )
})

test('A fountain is loudest beside it and lies on the side where it stands', () => {
  const near = mix(at(-9, 491), around),
    far = mix(at(-9, 440), around)
  assert(near.fountain > 5 * far.fountain, `${near.fountain} against ${far.fountain}`)
  assert(near.sides.fountain > 0.4, 'to the right of whoever looks north from its west')
  assert(
    mix(at(-9, 491, 1.62, 180), around).sides.fountain < -0.4,
    'and to the left when they turn round',
  )
})

test('A few thin jets sound otherwise than a great fountain', () => {
  const small = mix(at(-58, 60), around),
    large = mix(at(3, 491), around)
  assert(small.basin > 0.2 && small.fountain < 0.02, `${small.basin}, ${small.fountain}`)
  assert(large.fountain > 0.6 && large.basin < 0.02, `${large.fountain}, ${large.basin}`)
})

test('The river is heard on the bridge, laps at the low quays, and is gone at the Invalides', () => {
  const bridge = mix(at(0, 0), around)
  assert(bridge.river > 0.4 && bridge.quay < 0.01)
  assert(bridge.birds < 0.02 && bridge.leaves < 0.02, 'no tree stands on the bridge')
  const quay = mix({ ...at(60, 46, -4.4), low: false }, around)
  assert(quay.quay > 0.5 && quay.river < 0.1, `${quay.quay}, ${quay.river}`)
  assert(mix(at(0, 500), around).river < 0.01)
})

test('Leaves and birds belong to the trees', () => {
  const under = mix(at(-34, 300), around),
    open = mix(at(150, -300), around)
  assert(under.leaves > 0.6 && under.birds > 0.6 && under.air < 0.5)
  assert(open.leaves < 0.02 && open.birds < 0.02 && open.air > 0.5)
})

test('A room has its own quiet, and what is outside comes in dull', () => {
  const small = mix(at(23.16, 467.31, 1.62), around),
    large = mix(at(-92.6, 296.85), around)
  assert(small.indoors > 0.9 && small.room > 0.8 && small.hall < 0.1, 'Lalique')
  assert(large.indoors > 0.9 && large.hall > 0.8 && large.room < 0.2, 'the gallery of materials')
  assert.equal(large.birds, 0)
  assert.equal(mix(at(0, 200), around).room, 0)
})

test('A clock ticks only close by, in its own room', () => {
  assert(mix(at(-385.5, -29), around).clock > 0.1, 'below the clock of the school')
  assert(mix(at(-28.5, 313.5), around).clock > 0.3, 'at the chiffonier of the grand salon')
  assert.equal(mix(at(-385, -20), around).clock, 0)
  assert.equal(mix(at(-92.6, 296.85), around).clock, 0)
})

test('Rising swaps the sounds of the ground for the city, without a leap', () => {
  for (const [x, z] of [
    [0, 0],
    [-34, 200],
    [-9, 491],
  ]) {
    assert.equal(mix(at(x, z), around).city, 0)
    let last = mix(at(x, z), around)
    for (let y = 1.62; y < 620; y *= 1.02) {
      const here = mix(at(x, z, y), around)
      for (const name of [...ground, 'city'])
        assert(Math.abs(here[name] - last[name]) < 0.06, `${name} at ${y} m`)
      if (y > 35)
        for (const name of ground.filter((name) => name !== 'air' || y < 120))
          assert.equal(here[name], 0, `${name} at ${y} m`)
      if (y > 60) assert(here.city > 0.6)
      last = here
    }
    assert(last.air > 0.3 && last.city > last.air, 'at the top a little wind, behind the city')
  }
})

test('A bird calls about once a minute, a bell every few minutes, and never two at once', () => {
  for (const [name, least, most] of [
    ['birds', 45, 75],
    ['bell', 240, 480],
  ]) {
    const { pause, each } = calls[name]
    const pauses = Array.from({ length: 1000 }, (_, i) => pause(i / 1000))
    const mean = pauses.reduce((a, b) => a + b) / 1000
    assert(mean > least && mean < most, `${name} ${mean} s apart`)
    assert(Math.min(...pauses) >= 5 * each)
  }
})

test('One sound leads at a place, with at most one behind it', () => {
  const spots = [
    [3, 491],
    [0, 0],
    [0, -220],
    [-34, 300],
    [0, 300],
    [60, 46, -4.4],
    [23.16, 467.31],
    [-92.6, 296.85],
    [0, 0, 200],
    [0, 0, 600],
  ]
  for (const spot of spots) {
    const heard = mix(at(...spot), around)
    const share = heard.indoors
    const strong = Object.keys(beds).filter(
      (name) => heard[name] * (outdoors.includes(name) ? 1 - 0.65 * share : 1) > 0.4,
    )
    assert(strong.length >= 1 && strong.length <= 2, `${strong} at ${spot}`)
  }
})

test('A walk along the axis has no leap in it', () => {
  let last = mix(at(0, -220), around)
  for (let z = -219.75; z < 560; z += 0.25) {
    const here = mix(at(0, z), around)
    for (const name of ground) assert(Math.abs(here[name] - last[name]) < 0.06, `${name} at ${z}`)
    last = here
  }
})

test('It stays in the background everywhere, right beside the largest fountain too', () => {
  for (let z = -220; z < 560; z += 1) assert(total(at(0, z)) < 0.11, `${total(at(0, z))} at ${z}`)
})
