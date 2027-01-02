import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { airLight } from '../src/renderer/air.ts'
import { crownLight } from '../src/light/crowns.ts'

// The soft light and the light on the leaves are two files, and a line may drop one of them. In Node neither
// has come. The leaves then named a number that only the other file brought, and no tree could be drawn.
test('a finish names what the light on the leaves is asked with, also without the soft light', () => {
  const scene = new T.Scene(),
    leaf = new T.MeshStandardMaterial()
  scene.add(new T.Mesh(new T.BufferGeometry(), leaf))
  airLight().bind(scene, new T.Data3DTexture())
  const { vertexShader, fragmentShader } = T.ShaderLib.standard
  const shader = { vertexShader, fragmentShader, uniforms: {} }
  leaf.onBeforeCompile(shader)
  assert.equal(shader.fragmentShader.match(/uniform vec3 softTone;/g)?.length, 1)
  assert.ok('softTone' in crownLight && 'softTone' in shader.uniforms)
})
