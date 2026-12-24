import test from 'node:test'
import assert from 'node:assert/strict'
import * as naga from 'naga-wasm'
import { createRequire } from 'node:module'
import { toVulkan } from '../../src/marquetry/glsl.ts'
import { misplaced, placesOf } from './places.mjs'

await naga.init()
const open = createRequire(import.meta.url)('@webgpu/glslang/dist/node-devel/glslang.js')
const glslang = await new Promise((done) => {
  const opened = open()
  // The module looks like a promise, so awaiting it would never end.
  opened.then((it) => (delete it.then, done({ it })))
})
const wgslOf = (text, stage) => {
  const module = naga.parseSpirv(glslang.it.compileGLSL(text, stage))
  return naga.writeWgsl(module, naga.validate(module))
}
// The same row of chances every time.
let seed = 7
const pick = (list) =>
  list[Math.floor(((seed = (seed * 48271) % 2147483647) / 2147483647) * list.length)]

const kinds = [
  'float',
  'int',
  'uint',
  'vec2',
  'vec3',
  'vec4',
  'ivec2',
  'ivec3',
  'ivec4',
  'uvec2',
  'uvec3',
  'uvec4',
  'mat3',
  'mat4',
]
// Lists of yes or no are refused by the translator, so they stand alone.
const alone = [...kinds, 'bool']
/** One number made of the first part of anything. */
const some = (type, name) =>
  /^mat/.test(type) ? `${name}[1].x` : /vec/.test(type) ? `float(${name}.y)` : `float(${name})`
function finish() {
  const sorts = [0, 1].map((k) => ({
    name: 'Lamp' + k,
    fields: Array.from({ length: pick([1, 2, 3, 5]) }, (_, i) => [
      pick(kinds),
      'part' + i,
      pick([0, 0, 0, 2, 3]),
    ]),
  }))
  // The second may hold the first.
  if (pick([true, false])) sorts[1].fields.push(['Lamp0', 'inner', pick([0, 2])])
  const told = Array.from({ length: pick([1, 3, 6, 10]) }, (_, i) => {
    const many = pick([0, 0, 1, 2, 4, 7])
    return [pick([...(many ? kinds : alone), 'Lamp0', 'Lamp1']), 'number' + i, many]
  })
  const line = ([type, name, many]) => `${type} ${name}${many ? `[${many}]` : ''};`
  const read = ([type, name, many], before = '') => {
    const it = before + name + (many ? `[${many - 1}]` : '')
    const sort = sorts.find((s) => s.name === type)
    return sort ? sort.fields.map((f) => read(f, it + '.')).join('+') : some(type, it)
  }
  return `#version 300 es
precision highp float;
${sorts.map((s) => `struct ${s.name}{${s.fields.map(line).join('')}};`).join('\n')}
${told.map((t) => 'uniform ' + line(t)).join('\n')}
out vec4 color;void main(){color=vec4(${told.map((t) => read(t)).join('+')});}`
}

test('every number is written where the card reads it, whatever stands before it', () => {
  let numbers = 0
  for (let i = 0; i < 300; i++) {
    const text = finish()
    const { stages, reflection } = toVulkan(
      '#version 300 es\nin vec4 at;void main(){gl_Position=at;}',
      text,
    )
    const wgsl = wgslOf(stages[1], 'fragment')
    assert.deepEqual(misplaced(wgsl, 1, reflection.loose[1]), [], text + '\n' + wgsl)
    numbers += placesOf(wgsl, 1).list.length
  }
  assert.ok(numbers > 1500, numbers + ' numbers')
})

test('the check itself sees a list that is written as WebGL has it', () => {
  const { stages, reflection } = toVulkan(
    '#version 300 es\nin vec4 at;void main(){gl_Position=at;}',
    `#version 300 es
precision highp float;
uniform float four[4];uniform float after;out vec4 c;void main(){c=vec4(four[1]+after);}`,
  )
  const { list } = reflection.loose[1]
  const [four, after] = list
  const wrong = {
    size: 80,
    list: [
      { ...four, stride: 16 },
      { ...after, offset: 64 },
    ],
  }
  assert.equal(misplaced(wgslOf(stages[1], 'fragment'), 1, wrong).length, 2)
})
