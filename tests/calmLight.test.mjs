import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'

// What the calm fair leaves out of its light is decided as its modules load.
globalThis.location = { search: '?calm', pathname: '/' }
const { skyExposure } = await import('../src/renderer/shelter.ts')
const { bounceLight, bounceUniforms, plainReflection } = await import('../src/renderer/bounce.ts')
const { reflectCamera, riseToRiver } = await import('../src/renderer/riverCamera.ts')
const { lasting, softer } = await import('../src/marquetry/joined.ts')
delete globalThis.location

test('light that was traced ahead is darkened by the hollows that a statue has in a picture of its own', () => {
  const traced = skyExposure.slice(skyExposure.indexOf('#ifdef SOFT_READ'))
  const hollowed = traced.match(/#ifdef USE_AOMAP\s+(\w+)=min\(1\.,ambientOcclusion/)?.[1]
  assert.ok(hollowed)
  assert.ok(traced.includes(`softGot.rgb*${hollowed}*`))
})
test('what is smooth asks what stands on the side it mirrors, and only that', () => {
  const asks = skyExposure.indexOf('plainMet(')
  assert.ok(asks > 0)
  assert.match(skyExposure.slice(0, asks), /if\(material\.roughness<0\.\d+\)\{[^}]*$/)
  // It reads nothing that the traced light doesn't declare.
  for (const [, name] of plainReflection.matchAll(/\b(bounced)\(/g))
    assert.ok((bounceUniforms + bounceLight).includes(`vec4 ${name}(`))
})
test("the river's mirror keeps what it draws with, and its shapes are as exact as asked", () => {
  const mirror = new T.PerspectiveCamera(),
    eye = new T.PerspectiveCamera(55, 1.6, 0.1, 3000)
  eye.position.set(0, 30, 40)
  eye.updateMatrixWorld()
  reflectCamera(eye, mirror)
  assert.ok(lasting.has(mirror))
  assert.ok(softer.get(mirror) >= 1)
})
test('an eye in the street is raised until it sees water', () => {
  const eye = new T.PerspectiveCamera(55, 1.6, 0.1, 3000)
  eye.position.set(51, 1.62, 208)
  riseToRiver(eye)
  assert.equal(eye.position.y, 30)
  const ahead = eye.getWorldDirection(new T.Vector3())
  // Down, and to the north, where the river lies.
  assert.ok(ahead.y < 0 && ahead.z < 0)
})
