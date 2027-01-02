import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/renderer/plainLight.ts'

const { skyExposure } = await import('../src/renderer/shelter.ts')
const { bounceLight, bounceUniforms, plainReflection } = await import('../src/renderer/bounce.ts')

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
test('the matt half of the sky is kept, or places without traced light stand in the dark', () => {
  const mirror = T.ShaderChunk.lights_physical_pars_fragment.split('void plainMirror(')[1]
  assert.match(mirror, /indirectDiffuse\+=[^;]*\birradiance\b[^;]*diffuseContribution/)
})
