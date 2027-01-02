import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { reads, readsOf, slots } from '../src/renderer/reads.ts'
import { stockMaterials } from '../src/places/bridge/shops/shopStock.ts'
import { levelAgain, levelFor, stretches } from '../src/renderer/keep.ts'

const { vertexShader, fragmentShader } = T.ShaderLib.physical
const read = (more, slot = 'map', vertex = '') =>
  readsOf(
    {
      vertexShader: vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n' + vertex),
      fragmentShader: fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n' + more,
      ),
    },
    slot,
  )

test('a plain finish reads each picture once over', () => {
  for (const slot of slots) {
    const list = read('', slot)
    assert.ok(list.length)
    for (const one of list) assert.deepEqual(one, { by: slot, times: 1 })
  }
})

test('a finish that repeats a picture, or reads it by another, is understood', () => {
  const map = read('x*=texture2D(map,vMapUv*2.5+vec2(.43,-.27)).r*texture2D(map,vNormalMapUv/4.).r;')
  assert.deepEqual(map, [
    { by: 'map', times: 1 },
    { by: 'map', times: 2.5 },
    { by: 'normalMap', times: 0.25 },
  ])
})

test("a picture of the finish's own is understood by its name", () => {
  const own = 'x*=texture2D(plateTone,vNormalMapUv*2.).r;'
  assert.deepEqual(read(own, 'plateTone'), [{ by: 'normalMap', times: 2 }])
  assert.equal(read('x*=texture2D(plateTone,vPlace.xz).r;', 'plateTone'), undefined)
})

test('what cannot be told is not guessed', () => {
  for (const more of [
    'x=scan(map,vMapUv);',
    'x=texture2D(map,vPlace.xz).r;',
    'x=texture2D(map,vMapUv*size).r;',
    'x=textureLod(map,vMapUv,0.).r;',
    'x=texture2D(map,vMapUv,-1.).r;',
    'x=float(textureSize(map,0).x);',
  ])
    assert.equal(read(more), undefined, more)
  assert.equal(read('', 'map', 'vMapUv=position.xz;'), undefined)
  assert.equal(read('', 'map', 'vMapUv*=3.;'), undefined)
  // A shift changes no size.
  assert.ok(read('', 'map', 'vMapUv+=vec2(.3);'))
})

test('goods behind the windows of a shop tell how fine their picture has to be', () => {
  // A single finish that does not keeps the whole picture on the card, however far away.
  const finishes = ['cloth', 'velvet', 'silk', 'goods', 'gloss', 'crystal', 'fur', 'tulle', 'silver']
  stockMaterials(new T.Texture(), finishes).forEach((material, i) =>
    assert.ok(reads(material).how('map')?.length, finishes[i]),
  )
})

test('a picture may shrink with distance, and is whole near by', () => {
  // Two metres wide, one high.
  const [{ across, up, more }] = stretches(new T.PlaneGeometry(2, 1), 'uv')
  assert.ok(Math.abs(across - 0.5) < 1e-6 && Math.abs(up - 1) < 1e-6)
  const box = new T.Box3(new T.Vector3(-1, 0, 0), new T.Vector3(1, 1, 0))
  const kept = { places: [{ box, across, up, more }], width: 1024, height: 1024, most: 4, slant: 1 }
  const from = (z) => levelFor(kept, [new T.Vector3(0, 0.5, z)], 1000)
  // At a metre a pixel of the screen is a thousandth of a metre.
  assert.deepEqual([0.5, 1, 1.9, 2, 4, 1000].map(from), [0, 0, 0, 1, 2, 4])
  // The side that is stretched more decides, as far as the card looks aslant.
  kept.slant = 8
  assert.deepEqual([2, 4].map(from), [0, 1])
  kept.height = 256
  assert.deepEqual([2, 4, 8].map(from), [0, 0, 1])
})

test('a tone that is spread over goods asks for no more dots than a picture would', () => {
  const box = new T.Box3(new T.Vector3(0, 0, 0), new T.Vector3(1, 1, 0))
  const places = [{ box, across: 0, up: 0.001, more: 0.001 }]
  const kept = { places, width: 2048, height: 2048, most: 1, slant: 1 }
  const from = (z) => [levelFor(kept, [new T.Vector3(0.5, 0.5, z)], 1000)]
  assert.deepEqual([from(1), from(900)], [[0], [0]])
  // No picture hangs wider than 16 metres: 128 dots a metre.
  kept.widest = 16
  assert.deepEqual([from(1), from(15), from(16)], [[0], [0], [1]])
})

test('one stretched part of a large shape counts, a sliver does not', () => {
  const g = new T.PlaneGeometry(100, 100, 30, 30)
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 40, uv.getY(i) * 40)
  // One corner of the plane shows a small part of the picture.
  const spot = g.index.getX(3 * 700)
  const flat = stretches(g, 'uv').map(({ up }) => up)
  uv.setXY(spot, uv.getX(g.index.getX(3 * 700 + 1)), uv.getY(g.index.getX(3 * 700 + 1)))
  const list = stretches(g, 'uv').map(({ up }) => up)
  assert.equal(list.length, 4)
  assert.ok(Math.abs(list[3] - flat[3]) < 1e-9 && list[1] < 0.8 * flat[1])
})

test('faces that show a single dot leave the choice to their neighbours', () => {
  const g = new T.PlaneGeometry(10, 10, 10, 10)
  const usual = stretches(g, 'uv')
  const { uv } = g.attributes
  const dot = (count) => {
    for (let i = 0; i < count; i++) uv.setXY(i, 0.6, 0.58)
    return stretches(g, 'uv')
  }
  // Three rows of eleven corners: two rows of faces show one dot, the next is stretched.
  const [some] = dot(33)
  assert.ok(some.more > 0.5 * usual[0].more)
  // Where all do, nobody knows what lies round the dot, and the picture stays whole.
  assert.deepEqual(
    dot(uv.count).map(({ across, up, more }) => [across, up, more]),
    [[0, 0, 0]],
  )
})

test('a picture that is asked about again gets the same answer as if nobody had asked before', () => {
  // Numbers that look random and are the same each time.
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const between = (a, b) => a + (b - a) * random()
  const kept = Array.from({ length: 150 }, () => ({
    places: Array.from({ length: 1 + Math.floor(between(0, 6)) }, () => {
      const min = new T.Vector3(between(-300, 300), between(0, 20), between(-300, 300))
      const max = min.clone().add(new T.Vector3(between(0, 20), between(0, 9), between(0, 20)))
      return { box: new T.Box3(min, max), across: between(0.05, 3), up: between(0.05, 3), more: 3 }
    }),
    width: 2048,
    height: 1024,
    most: Math.floor(between(0, 6)),
    slant: 8,
  }))
  const eye = new T.Vector3(0, 45, -300),
    soon = new T.Vector3()
  let asked = 0,
    known = 0
  for (let i = 0; i < 400; i++) {
    eye.add(new T.Vector3(between(-1, 1), between(-0.4, 0.3), between(0, 3)))
    soon.copy(eye).add(new T.Vector3(between(-1, 1), 0, 25))
    // Now and then somebody looks closer.
    const focal = i % 100 < 90 ? 1400 : 2100
    for (const one of kept) {
      const before = one.judged
      assert.equal(levelAgain(one, [eye, soon], focal, 5), levelFor(one, [eye, soon], focal, 5))
      asked++
      if (one.judged === before) known++
    }
  }
  assert.ok(known > 0.6 * asked, `only ${known} of ${asked} were known`)
})
