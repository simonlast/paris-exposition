import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import '../src/renderer/plainLight.ts'

const { skyExposure } = await import('../src/renderer/shelter.ts')

test('light that was traced ahead is darkened by the hollows that a statue has in a picture of its own', () => {
  const traced = skyExposure.slice(skyExposure.indexOf('#ifdef SOFT_READ'))
  const hollowed = traced.match(/#ifdef USE_AOMAP\s+(\w+)=min\(1\.,ambientOcclusion/)?.[1]
  assert.ok(hollowed)
  assert.ok(traced.includes(`softGot.rgb*${hollowed}*`))
})
test('what a surface mirrors comes from the one store of traced light', () => {
  assert.match(skyExposure, /mirrored=mix\(mirrored,[^;]*softGot\.rgb[^;]*softRelief\(gaze/)
  assert.deepEqual(
    [...skyExposure.matchAll(/texture\((\w+)/g)].map(([, name]) => name),
    ['skyVolume'],
  )
})
test('the matt half of the sky is kept, or places without traced light stand in the dark', () => {
  const mirror = T.ShaderChunk.lights_physical_pars_fragment.split('void plainMirror(')[1]
  assert.match(mirror, /indirectDiffuse\+=[^;]*\birradiance\b[^;]*diffuseContribution/)
})
