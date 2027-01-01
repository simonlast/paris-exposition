import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector4 } from 'three'
import { pictureSize, tellSize } from '../src/renderer/pictureSize.ts'
import { wireMaterial } from '../src/kit/wire.ts'
import { fairJets, addJet } from '../src/renderer/jets.ts'
import { Vector3 } from 'three'

test('wires and jets share the size of the picture that is being drawn', () => {
  const into = (w, h) => tellSize({ getCurrentViewport: (at) => at.copy(new Vector4(0, 0, w, h)) })
  into(640, 360)
  assert.deepEqual(pictureSize.value.toArray(), [640, 360])
  addJet({ from: new Vector3(0, 2, 0), push: new Vector3(0, 3, 0), floor: 0, bore: 0.005 })
  for (const material of [wireMaterial(), ...fairJets().map((mesh) => mesh.material)]) {
    const shader = {
      uniforms: {},
      vertexShader: '#include <common>\n#include <begin_vertex>\n#include <project_vertex>',
      fragmentShader: '#include <common>\n#include <opaque_fragment>',
    }
    material.onBeforeCompile(shader)
    assert.equal(shader.uniforms.pictureSize, pictureSize)
  }
  for (const mesh of fairJets()) assert.ok(mesh.geometry.boundingSphere.radius > 1)
})
