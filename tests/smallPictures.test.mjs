import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { keepPictures } from '../src/renderer/keep.ts'
import {
  betweenOf,
  cameFrom,
  expectPictures,
  full,
  halvedFirst,
  nameOf,
  opened,
  openSmall,
  originOf,
  smallOf,
  starting,
  takeOver,
} from '../src/renderer/pictures.ts'
import { entrance } from '../src/app/flight.ts'
import { loadSculpture } from '../src/kit/sculpture.ts'
import { sites } from '../src/kit/sculptureSites.ts'
import { ofFarStatue } from '../tools/farStatues.js'
import { halved } from '../src/renderer/halved.ts'
import { askedSmall, openSmallPictures } from '../src/loading/smallPictures.ts'

// Where a colour picture is made of its numbers.
const targets = {
  getRenderTarget: () => null,
  getActiveCubeFace: () => 0,
  getActiveMipmapLevel: () => 0,
  setRenderTarget() {},
  render() {},
}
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
  const sent = []
  const renderer = {
    getContext: () => ({ getExtension: () => null, createFramebuffer: () => ({}), generateMipmap() {} }),
    state: { bindTexture() {} },
    properties: new WeakMap(),
    initTexture: (map) => sent.push(map),
    ...targets,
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
  const numbers = hang('numbers', 60)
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
  // Sent behind the poster, not by the first thing that draws them.
  assert.deepEqual(new Set(sent), new Set([near, loose, numbers]))
})

test('Pictures that come after the opening go to the card a part a frame, before anything draws them', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => ({ ok: true, blob: async () => url }))
  const closed = []
  // One with less than a part's worth, and two large ones.
  globalThis.createImageBitmap = async (file) => {
    const url = await file.text()
    const side = url === 'little' ? 512 : 2048
    const image = { width: side, height: side }
    // A closed one has no size any more.
    image.close = () => {
      closed.push(url)
      image.width = image.height = 0
    }
    return image
  }
  const frames = []
  globalThis.requestAnimationFrame = (step) => frames.push(step)
  t.after(() => {
    delete globalThis.createImageBitmap
    delete globalThis.requestAnimationFrame
  })
  // What the card is told, by the name of the call.
  const calls = []
  const gl = new Proxy(
    { getExtension: () => null, isTexture: () => true, createTexture: () => ({}) },
    {
      get: (own, name) =>
        own[name] ?? (/^[A-Z]/.test(name) ? name : (...a) => void calls.push([name, ...a])),
    },
  )
  const cards = new Map()
  const small = { width: 256, height: 256, close() {} }
  const renderer = {
    getContext: () => gl,
    state: { bindTexture() {}, bindFramebuffer() {}, pixelStorei() {} },
    properties: { get: (map) => ({ __webglTexture: cards.get(map) }) },
    // three.js makes room, and sends the picture unless it is told not to.
    initTexture(map) {
      assert.equal(map.version > 0, true)
      cards.set(map, {})
      if (map.name) calls.push(['init', map.name, map.source.dataReady])
      else assert.equal(map.source.dataReady, false)
      map.onUpdate?.()
    },
    ...targets,
  }
  const maps = ['large', 'little', 'numbers'].map((name) => {
    const map = new T.Texture(small)
    map.name = name
    if (name === 'large') map.colorSpace = T.SRGBColorSpace
    cameFrom(map, name, true, { width: 2048, height: 2048, level: 3 })
    starting.set(map.source, { map, since: performance.now(), late: true })
    return map
  })
  const kept = keepPictures(renderer)
  await kept.open(new T.Vector3(), 900)
  const settled = () => new Promise((resolve) => setTimeout(resolve, 5))
  // Until the door opens they leave the line to what the first view waits for.
  await settled()
  assert.equal(fetch.mock.callCount(), 0)
  kept.walked()
  let sent = 0
  const copied = []
  while (closed.length < maps.length) {
    await settled()
    if (!frames.length) continue
    assert.equal(frames.length, 1)
    calls.length = 0
    frames.pop()()
    await settled()
    // No frame sends more than 4 MB, by itself or through three.js.
    const parts = calls.filter(([name]) => name === 'texSubImage2D')
    const whole = calls.filter(([name, , ready]) => name === 'init' && ready)
    assert.ok(parts.length + whole.length <= 1)
    for (const part of parts) assert.ok(part[5] * part[6] <= 1 << 20)
    copied.push(...calls.filter(([name]) => name === 'copyTexSubImage2D'))
    sent += parts.reduce((sum, part) => sum + part[6], 0)
    for (const [name, which, ready] of calls)
      if (name === 'init') assert.equal(ready, which === 'little')
  }
  assert.equal(sent, 2 * 2048)
  // Within the card all twelve sizes of both go to the room that three.js made.
  assert.equal(copied.length, 2 * 12)
  assert.deepEqual(copied[0].slice(-2), [2048, 2048])
  assert.deepEqual(closed.sort(), ['large', 'little', 'numbers'])
  assert.ok(maps.every((map) => map.image !== small && cards.has(map) && map.source.dataReady))
})

test('A full picture goes to the texture that took over its small one, not beside it', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => ({ ok: true, blob: async () => url }))
  globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} })
  t.after(() => delete globalThis.createImageBitmap)
  const sent = []
  const renderer = {
    getContext: () => ({ getExtension: () => null, createFramebuffer: () => ({}), generateMipmap() {} }),
    state: { bindTexture() {} },
    properties: { get: () => ({}) },
    initTexture: (map) => sent.push(map),
    ...targets,
  }
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera()
  const kept = keepPictures(renderer)
  const statue = (away) => {
    const used = Object.assign(new T.Texture(), { flipY: false })
    const wall = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshStandardMaterial({ aoMap: used }))
    wall.position.z = -away
    scene.add(wall)
    return used
  }
  const near = statue(3),
    far = statue(300)
  scene.updateMatrixWorld(true)
  kept.look(scene)
  for (const used of [near, far]) {
    const brought = new T.Texture({ width: 64, height: 64, close() {} })
    cameFrom(brought, 'statue', true, { width: 512, height: 512, level: 3, colour: false })
    starting.set(brought.source, { map: brought, since: performance.now() })
    takeOver(used, brought)
  }
  // It is judged by where the empty one hung, so the far one stays small.
  kept.step(camera, 900)
  await new Promise((resolve) => setTimeout(resolve, 50))
  assert.deepEqual(sent, [near])
  assert.equal(near.image.width, 512)
  assert.equal(far.image.width, 64)
  assert.equal(starting.size, 0)
})

test('Of many pictures that come at once, few are unpacked at a time', async (t) => {
  t.mock.method(globalThis, 'fetch', async (url) => ({ ok: true, blob: async () => url }))
  let open = 0,
    most = 0,
    made = 0
  globalThis.createImageBitmap = async () => {
    most = Math.max(most, ++open)
    made++
    const image = { width: 1024, height: 1024 }
    image.close = () => void open--
    return image
  }
  t.after(() => delete globalThis.createImageBitmap)
  const renderer = {
    getContext: () => ({ getExtension: () => null, createFramebuffer: () => ({}), generateMipmap() {} }),
    state: { bindTexture() {} },
    properties: { get: () => ({}) },
    initTexture: (map) => map.onUpdate?.(),
    ...targets,
  }
  for (let i = 0; i < 30; i++) {
    const map = new T.Texture({ width: 64, height: 64, close() {} })
    cameFrom(map, 'many' + i, true, { width: 1024, height: 1024, level: 4 })
    starting.set(map.source, { map, since: -Infinity })
  }
  keepPictures(renderer).step(new T.PerspectiveCamera(), 900)
  while (made < 30 || open) await new Promise((resolve) => setTimeout(resolve, 5))
  assert.equal(most, 4)
})

test('A still view that is drawn only when asked gets what it lacks, also after a closer look', async (t) => {
  const fetched = []
  t.mock.method(globalThis, 'fetch', async (url) => {
    fetched.push(url)
    return { ok: true, blob: async () => url }
  })
  globalThis.createImageBitmap = async () => ({ width: 1024, height: 1024, close() {} })
  let asked = false
  globalThis.dispatchEvent = () => (asked = true)
  t.after(() => {
    delete globalThis.createImageBitmap
    delete globalThis.dispatchEvent
  })
  const own = { getExtension: () => null, isTexture: () => true, createTexture: () => ({}) }
  const gl = new Proxy(own, {
    get: (own, name) => own[name] ?? (/^[A-Z]/.test(name) ? name : () => {}),
  })
  const cards = new Map()
  const renderer = {
    getContext: () => gl,
    state: { bindTexture() {}, bindFramebuffer() {}, pixelStorei() {} },
    properties: {
      get: (map) => (cards.has(map) ? cards : cards.set(map, { __webglTexture: {} })).get(map),
    },
    initTexture: (map) => map.onUpdate?.(),
    ...targets,
  }
  const scene = new T.Scene()
  const hang = (name, away) => {
    const map = new T.Texture({ width: 128, height: 128, close() {} })
    map.colorSpace = T.SRGBColorSpace
    cameFrom(map, name, true, { width: 1024, height: 1024, level: 3, colour: true })
    starting.set(map.source, { map, since: performance.now() })
    const wall = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshStandardMaterial({ map }))
    wall.position.z = -away
    scene.add(wall)
  }
  hang('painting', 4)
  hang('across the street', 60)
  scene.updateMatrixWorld(true)
  const kept = keepPictures(renderer)
  kept.look(scene)
  const camera = new T.PerspectiveCamera(50)
  // As the page does with a comparison: it draws when something changed, and then only
  // when the scene has asked, also while it was drawn.
  const look = async () => {
    asked = true
    for (let idle = 0; idle < 20; idle++) {
      await new Promise((resolve) => setTimeout(resolve, 1))
      if (!asked) continue
      asked = false
      idle = 0
      kept.step(camera, 600)
    }
  }
  await look()
  assert.deepEqual(fetched, ['painting'])
  camera.zoom = 12
  camera.updateProjectionMatrix()
  await look()
  assert.deepEqual(fetched, ['painting', 'across the street'])
})

test('What the first view is known to need in full is asked for early, and once', async (t) => {
  const fetched = []
  t.mock.method(globalThis, 'fetch', async (url) => {
    fetched.push(String(url))
    const response = new Response(new Blob(['x']))
    return response
  })
  globalThis.createImageBitmap = async () => ({ width: 8, height: 8, close() {} })
  t.after(() => delete globalThis.createImageBitmap)
  const place = [0, 1, 3, 2048, 2048, 1]
  openSmall('small.bin', { 'a.webp': place, 'b.webp': place, 'c.webp': place })
  let begin
  expectPictures(['a.webp', 'c.webp', 'gone.webp'], new Promise((done) => (begin = done)))
  const rest = () => new Promise((done) => setTimeout(done, 5))
  await Promise.all(['./a.webp', './b.webp'].map((url) => smallOf(url, true)))
  await rest()
  assert.deepEqual(fetched, ['small.bin'])
  begin()
  await rest()
  assert.deepEqual(fetched, ['small.bin', './a.webp'])
  await full('./a.webp')
  assert.equal(fetched.length, 2)
  // The first is used up, and the others come when they are asked for.
  await Promise.all(['./a.webp', './b.webp'].map(full))
  assert.equal(fetched.length, 4)
  opened()
  await smallOf('./c.webp', true)
  await rest()
  assert.equal(fetched.length, 4)
})

test('A small picture is there before the rest of its file, and after a broken line', async (t) => {
  let line
  let times = 0
  const whole = new Blob(['first', 'second'])
  t.mock.method(globalThis, 'fetch', async () =>
    times++ ? new Response(whole) : new Response(new ReadableStream({ start: (c) => (line = c) })),
  )
  const seen = []
  globalThis.createImageBitmap = async (blob) => {
    seen.push(await blob.text())
    return { width: 8, height: 8, close() {} }
  }
  t.after(() => delete globalThis.createImageBitmap)
  const place = (at, length) => [at, length, 3, 2048, 2048, 1]
  openSmall('parts.bin', { 'one.webp': place(0, 5), 'two.webp': place(5, 6) })
  const [one, two] = ['./one.webp', './two.webp'].map((url) => smallOf(url, true))
  const send = (text) => line.enqueue(new TextEncoder().encode(text))
  send('fir')
  send('stse')
  await one
  assert.deepEqual(seen, ['first'])
  line.error(Error('gone'))
  await two
  assert.deepEqual(seen, ['first', 'second'])
  assert.equal(times, 2)
})

test('The door does not wait for a picture that only hangs far away', async (t) => {
  const asked = []
  t.mock.method(globalThis, 'fetch', (url) => {
    asked.push(url)
    return url === 'near' ? Promise.resolve(new Response(new Blob(['x']))) : new Promise(() => {})
  })
  globalThis.createImageBitmap = async () => ({ width: 2048, height: 2048, close() {} })
  t.after(() => delete globalThis.createImageBitmap)
  const renderer = {
    getContext: () => ({ getExtension: () => null, createFramebuffer: () => ({}), generateMipmap() {} }),
    state: { bindTexture() {} },
    properties: { get: () => ({}) },
    initTexture() {},
    ...targets,
  }
  const scene = new T.Scene()
  const hang = (name, away) => {
    const map = new T.Texture({ width: 256, height: 256, close() {} })
    cameFrom(map, name, true, { width: 2048, height: 2048, level: 3 })
    starting.set(map.source, { map, since: performance.now() })
    // Nobody can tell how a finish reads a picture of its own.
    const finish = new T.ShaderMaterial({ uniforms: { own: { value: map } } })
    const wall = new T.Mesh(new T.PlaneGeometry(2, 2), finish)
    wall.geometry.computeBoundingSphere()
    wall.position.z = -away
    scene.add(wall)
  }
  hang('near', 60)
  hang('far', 160)
  scene.updateMatrixWorld(true)
  const kept = keepPictures(renderer)
  kept.look(scene)
  await kept.open(new T.Vector3(), 900)
  assert.equal(asked[0], 'near')
  // It stays small behind the open door, until somebody comes near.
  kept.walked()
  const camera = new T.PerspectiveCamera()
  kept.step(camera, 900)
  await new Promise((resolve) => setTimeout(resolve))
  assert.deepEqual(asked, ['near'])
  camera.position.z = -100
  camera.updateMatrixWorld()
  for (let i = 0; i < 6; i++) kept.step(camera, 900)
  await new Promise((resolve) => setTimeout(resolve))
  assert.deepEqual(asked.sort(), ['far', 'near'])
  assert.equal(starting.size, 0)
})

// Last, as the frames that it draws take what the tests above count.
test('The door does not wait for full pictures that are covered or behind the visitor, who gets them on turning round', async (t) => {
  const fetched = []
  // Behind the open door a picture goes to the card with the frames, of which there are none here.
  t.mock.method(globalThis, 'fetch', async (url) => {
    fetched.push(url)
    if (['behind', 'covered'].includes(url)) return new Promise(() => {})
    return { ok: true, blob: async () => url }
  })
  globalThis.createImageBitmap = async () => ({ width: 2048, height: 2048, close() {} })
  t.after(() => delete globalThis.createImageBitmap)
  const renderer = {
    getContext: () => ({ getExtension: () => null, createFramebuffer: () => ({}), generateMipmap() {} }),
    state: { bindTexture() {} },
    properties: { get: () => ({}) },
    initTexture() {},
    ...targets,
  }
  const scene = new T.Scene()
  for (const [name, z] of [
    ['before', -5],
    // It stands behind the first, and a list tells so.
    ['covered', -6],
    ['behind', 5],
    // Its middle lies behind as well, but it reaches round to the front.
    ['beside', 0.5],
  ]) {
    const map = new T.Texture({ width: 256, height: 256, close() {} })
    map.colorSpace = T.SRGBColorSpace
    cameFrom(map, name, true, { width: 2048, height: 2048, level: 3, colour: true })
    starting.set(map.source, { map, since: performance.now() })
    const wall = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshStandardMaterial({ map }))
    wall.position.z = z
    scene.add(wall)
  }
  scene.updateMatrixWorld(true)
  const kept = keepPictures(renderer)
  kept.look(scene)
  await kept.open(new T.Vector3(), 900, new T.Vector3(0, 0, -1), new Set(['covered']))
  assert.deepEqual(fetched.sort(), ['before', 'beside'])
  const camera = new T.PerspectiveCamera()
  const look = async () => {
    camera.updateMatrixWorld(true)
    for (let i = 0; i < 6; i++) kept.step(camera, 900)
    await new Promise((done) => setTimeout(done, 20))
  }
  await look()
  assert.ok(!fetched.includes('behind') && !fetched.includes('covered'))
  camera.rotation.y = Math.PI
  await look()
  assert.ok(fetched.includes('behind') && fetched.includes('covered'))
})

test('Who walks up to a picture that was tiny from the gate sees its small version, and then the full one', async (t) => {
  const fetched = []
  t.mock.method(globalThis, 'fetch', async (url) => {
    fetched.push(String(url))
    return new Response(new Blob([url === 'more.bin' ? '..small' : 'full']))
  })
  globalThis.createImageBitmap = async (blob) => {
    const side = (await blob.text()) === 'small' ? 256 : 2048
    return { width: side, height: side, close() {} }
  }
  globalThis.dispatchEvent = () => {}
  t.after(() => {
    delete globalThis.createImageBitmap
    delete globalThis.dispatchEvent
  })
  const own = { getExtension: () => null, isTexture: () => true, createTexture: () => ({}) }
  const gl = new Proxy(own, {
    get: (own, name) => own[name] ?? (/^[A-Z]/.test(name) ? name : () => {}),
  })
  const cards = new Map()
  const renderer = {
    getContext: () => gl,
    state: { bindTexture() {}, bindFramebuffer() {}, pixelStorei() {} },
    properties: {
      get: (map) => (cards.has(map) ? cards : cards.set(map, { __webglTexture: {} })).get(map),
    },
    initTexture: (map) => map.onUpdate?.(),
    ...targets,
  }
  openSmall('first.bin', { 'relief.webp': [0, 4, 5, 2048, 2048, 1, 2, 5, 3] }, 'more.bin')
  const map = new T.Texture({ width: 64, height: 64, close() {} })
  map.colorSpace = T.SRGBColorSpace
  cameFrom(map, 'relief.webp', true, { width: 2048, height: 2048, level: 5, colour: true })
  starting.set(map.source, { map, since: performance.now() })
  const scene = new T.Scene()
  scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshStandardMaterial({ map })))
  scene.updateMatrixWorld(true)
  const kept = keepPictures(renderer)
  kept.look(scene)
  const from = (away) => new T.Vector3(0, 0, away)
  await kept.open(from(60), 600)
  assert.equal(halvedFirst.get('relief.webp'), 5)
  const camera = new T.PerspectiveCamera(50)
  const look = async (away) => {
    camera.position.z = away
    camera.updateMatrixWorld(true)
    for (let i = 0; i < 60; i++) {
      kept.step(camera, 600)
      await new Promise((done) => setTimeout(done, 1))
    }
    return [...kept.found.values()].find(({ maps }) => maps.has(map)).level
  }
  assert.equal(await look(60), 5)
  assert.deepEqual(fetched, ['first.bin'])
  assert.equal(await look(20), 4)
  assert.deepEqual(fetched, ['first.bin', 'more.bin'])
  assert.equal(await look(3), 0)
  assert.deepEqual(fetched, ['first.bin', 'more.bin', 'relief.webp'])
  // Whoever begins elsewhere has the small ones from the start.
  openSmall('first.bin', { 'relief.webp': [0, 4, 5, 2048, 2048, 1, 2, 5, 3] }, 'more.bin', false)
  assert.equal((await smallOf('./relief.webp', true)).level, 3)
})

test('A picture that may come behind the door never holds it', async () => {
  const { firstNeeds, soft } = await import('../tools/library.mjs')
  const [pictures, covered] = [firstNeeds('pictures'), firstNeeds('covered')]
  assert.ok(soft.every((name) => covered.includes(name) && !pictures.includes(name)))
  assert.equal(new Set(covered).size, covered.length)
  // The grain of the roads shows.
  assert.ok(!soft.includes('ground/wear.jpg'))
})

test('At the gate only what is asked for before the door comes first, and then all of them', async (t) => {
  const asked = []
  // The first file has `near` tiny and `same` in its usual size, the second has all three.
  const files = { first: 'n1sam', all: 'near2far22same2' }
  t.mock.method(globalThis, 'fetch', async (url) => {
    asked.push(url)
    return new Response(new Blob([files[url] ?? 'whole file']))
  })
  const seen = []
  globalThis.createImageBitmap = async (blob) => {
    seen.push(await blob.text())
    return { width: 256, height: 256, close() {} }
  }
  t.after(() => delete globalThis.createImageBitmap)
  const places = {
    'near.webp': [0, 2, 5, 2048, 2048, 1, 0, 5, 3],
    'far.webp': [-1, 0, 0, 2048, 2048, 1, 5, 5, 3],
    'same.webp': [2, 3, 3, 2048, 2048, 0, 10, 5, 3],
  }
  const rest = openSmallPictures({ url: 'first', rest: 'all', places }, true)
  const levels = async (...names) => {
    const all = await Promise.all(names.map((name) => smallOf(`./${name}.webp`, true)))
    return all.map((one) => one?.level)
  }
  assert.deepEqual(await levels('near', 'same', 'far'), [5, 3, undefined])
  assert.deepEqual(seen, ['n1', 'sam'])
  assert.deepEqual(asked, ['first'])
  assert.deepEqual([...askedSmall].sort(), ['far.webp', 'near.webp', 'same.webp'])
  // One that is no smaller there has nothing finer to come.
  assert.equal(await betweenOf('./same.webp', true, 3), undefined)
  rest()
  rest()
  seen.length = 0
  assert.deepEqual(await levels('far'), [3])
  assert.deepEqual(seen, ['far22'])
  assert.deepEqual(await levels('same', 'near'), [3, 3])
  assert.deepEqual(seen.slice(1).sort(), ['near2', 'same2'])
  assert.equal((await betweenOf('./near.webp', true, 3)).level, 3)
  // Whoever begins elsewhere never asks for the first file.
  asked.length = 0
  openSmallPictures({ url: 'first', rest: 'all', places }, false)
  assert.deepEqual(await levels('near', 'far'), [3, 3])
  assert.ok(!asked.includes('first'))
})

test('The list of the first view leaves out the statues whose pictures come behind the door', async (t) => {
  t.mock.method(globalThis, 'fetch', () => new Promise(() => {}))
  const asked = []
  const pictures = { loadAsync: (url) => (asked.push(url.slice(2)), new Promise(() => {})) }
  void loadSculpture(entrance, 'light.bin', pictures)
  await new Promise((done) => setTimeout(done, 5))
  assert.ok(asked.length > 20)
  const every = new Set(sites.map(({ cast }) => `sculpture/${cast}-normal.webp`))
  const near = [...every].filter((name) => !ofFarStatue(name)).sort()
  assert.deepEqual(near, asked.filter((name) => name.endsWith('-normal.webp')).sort())
  assert.ok(near.length < every.size / 2)
})
