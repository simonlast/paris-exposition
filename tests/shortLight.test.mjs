import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { hollowGLSL } from '../src/renderer/hollows.ts'
import { quality } from '../src/renderer/quality.ts'
import '../src/renderer/plainLight.ts'

const { skyExposure } = await import('../src/renderer/shelter.ts')

test('hollows darken the traced light once, in one step for all, and not again by a picture of a statue', () => {
  const traced = skyExposure.slice(skyExposure.indexOf('#ifdef SOFT_READ'))
  assert.doesNotMatch(traced, /AOMAP|ambientOcclusion/)
  assert.match(hollowGLSL, /uniform sampler2D hollows/)
  assert.ok(quality.hollows >= 6)
})
test('the surface is asked for the sun, not the bare shape, or joints and carving are flat', () => {
  assert.match(
    T.ShaderChunk.lights_physical_pars_fragment,
    /void plainDirect\([^{]*\{\s*vec3 struck=saturate\(dot\(sunSlope,/,
  )
  assert.match(T.ShaderChunk.lights_fragment_begin, /sunSlope=normal;/)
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
