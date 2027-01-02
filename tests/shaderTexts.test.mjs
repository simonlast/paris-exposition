import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { shaderTexts, textsIn } from '../tools/shaderTexts.mjs'

test('A changed line of a shader is noticed, a changed line of code beside it is not', () => {
  const file = (line, code) => `
    const steps = ${code} // so many
    export const glsl = \`
      float poolMirror(vec3 at){ ${line} \${steps > 2 ? \`return 1.;\` : 'return 0.;'} }\`
    material.onBeforeCompile = (s) => s.fragmentShader.replace('#include <map_fragment>', 'vec3 a=b;')`
  const texts = textsIn(file('at*=2.;', 4))
  assert.equal(texts.length, 3)
  assert.deepEqual(textsIn(file('at*=2.;', 5)), texts)
  assert.notDeepEqual(textsIn(file('at*=3.;', 4)), texts)
  assert.deepEqual(textsIn(`const words = 'if you let me go; the text' as const`), [])
})

test('The mirror of the pools is among the shaders of the fair', () => {
  const all = new Map(shaderTexts(fileURLToPath(new URL('..', import.meta.url))))
  assert.ok(all.get('src/renderer/around.ts').some((text) => text.includes('poolMirror')))
  assert.ok(all.size > 60, `${all.size} files`)
  // The postcards curl on a sheet of their own, so a change there leaves the scene's shaders as they are.
  assert.ok(![...all.keys()].some((name) => name.startsWith('src/archive/')))
})
