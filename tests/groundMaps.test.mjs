import assert from 'node:assert/strict'
import test, { after } from 'node:test'
import { createServer } from 'vite'
import { soft } from '../tools/library.mjs'

const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  logLevel: 'error',
})
after(() => server.close())
const { groundTextures } = await server.ssrLoadModule('/src/ground/textures.ts')
const { cityPictures } = await server.ssrLoadModule('/src/places/city/paris.ts')
const { openSmall } = await server.ssrLoadModule('/src/renderer/pictures.ts')

// The gravel walks at Moser lay under lawn for 6 s after a jump, and for good at the low setting: the distance
// to the kerb had come as a small picture.
test('What says what the ground is never comes small, whatever the dial', async (t) => {
  const before = Object.getOwnPropertyDescriptors(globalThis)
  t.after(() => {
    for (const name of ['fetch', 'createImageBitmap'])
      if (before[name]) Object.defineProperty(globalThis, name, before[name])
      else delete globalThis[name]
  })
  const whole = []
  globalThis.fetch = async (url) => {
    whole.push(String(url))
    return new Response(new Blob(['whole']))
  }
  globalThis.createImageBitmap = async () => ({ width: 3120, height: 2400, close() {} })
  const names = [
    'city/ground.webp',
    'city/kerbs.webp',
    'city/outskirts.webp',
    'zones.png',
    'ground/wear.jpg',
  ]
  // All of them have a small version in the first file.
  openSmall('./small.bin', Object.fromEntries(names.map((name) => [name, [0, 1, 4, 3120, 2400, 0]])))
  const [city, ground] = await Promise.all([cityPictures(), groundTextures()])
  const came = (name) => whole.some((url) => url.endsWith(name))
  for (const name of names.slice(0, 2)) assert.ok(came(name), name + ' came small')
  assert.ok(came('zones.png'), 'zones.png came small')
  // What only shows a grain may sharpen later.
  assert.ok(!came('wear.jpg'))
  assert.equal(city.kerbs.image.width, 3120)
  assert.equal(ground.zoneMap.image.width, 3120)
  // Nor does the door open before they are there.
  assert.ok(!soft.some((name) => names.slice(0, 2).includes(name)))
})
