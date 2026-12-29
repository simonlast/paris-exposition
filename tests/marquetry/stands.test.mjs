import assert from 'node:assert/strict'
import { test } from 'node:test'
import { keep } from '../../src/marquetry/kept.ts'
import { toVulkan } from '../../src/marquetry/glsl.ts'
import { standing, standKind } from '../../src/marquetry/stands.ts'
import { withStands } from '../../tools/together/file.mjs'
import { together } from '../../tools/together/index.mjs'

const corners = `#version 300 es
in vec3 position;
in vec2 uv;
uniform mat4 view;
out vec2 at;
void main() { at = uv; gl_Position = view * vec4(position, 1.); }`
const dots = (numbers, sum) => `#version 300 es
precision highp float;
in vec2 at;
${numbers}
out vec4 color;
void main() {
  float x = at.x * 3.;
  float y = x + at.y;
  color = vec4(${sum}, x, y, 1.);
}`
const programs = [
  ['plain,plain', dots('uniform float shine;', 'shine')],
  ['painted,painted', dots('uniform sampler2D paint;', 'texture(paint, at).r')],
  ['deep,deep', dots('uniform float shine;', 'shine').replace('color =', 'gl_FragDepth = .5; color =')],
].map(([named, fragment]) => ({ named, vertex: corners, fragment }))

test('Programs that are alike have one that stands in for them, and what says its own depth has not', () => {
  const [stand, ...more] = together(programs)
  assert.equal(more.length, 0)
  assert.deepEqual(Object.keys(stand.for).sort(), ['painted,painted', 'plain,plain'])
  const there = toVulkan(...stand.texts).reflection
  for (const { named, vertex, fragment } of programs.slice(0, 2)) {
    const [kind, called] = stand.for[named]
    assert.ok(kind === 0 || kind === 1)
    const told = standing(toVulkan(vertex, fragment).reflection, there, called)
    assert.ok(told, named)
    assert.equal(told.from.size, 2)
    assert.ok(told.kinds.some((at) => at !== undefined))
  }
  assert.ok(stand.texts[1].includes(standKind))
  // It asks for a picture that this one has not, so it can't stand in for it.
  const other = toVulkan(corners, dots('uniform sampler2D other;', 'texture(other, at).r')).reflection
  assert.equal(standing(other, there, {}), undefined)
})

test('What a structure calls its parts stays, whatever else goes by that name', () => {
  // The first has a picture `tone` as well, and the second a number, of another kind than the third's.
  const pane = (other, sum) =>
    dots(
      `struct Pane { vec3 tone; float sun, clear; };
      Pane open(vec2 p) { Pane o; o.tone = vec3(p, .5); o.sun = 1.; o.clear = 0.; return o; }
      ${other}`,
      'open(at).tone.x + ' + sum,
    )
  const own = dots('uniform vec3 tone;', 'tone.x')
  for (const other of [
    pane('uniform sampler2D tone;', 'texture(tone, at).r'),
    pane('uniform vec2 tone;', 'tone.y'),
  ]) {
    const [stand] = together(
      [own, other].map((fragment, i) => ({ named: `${i},${i}`, vertex: corners, fragment })),
    )
    assert.equal(Object.keys(stand.for).length, 2)
    assert.match(stand.texts[1], /struct Pane\s*\{\s*vec3 tone;/)
    toVulkan(...stand.texts)
  }
})

const wayOf = (vertex, fragment, layout = [0]) => ({
  layout,
  vertex: { module: vertex, buffers: [] },
  fragment: { module: fragment, targets: [] },
})
test('The door waits for one that stands in, and each that it stands for comes behind', () => {
  const layouts = [{ entries: [] }, { entries: [1] }]
  const texts = ['wall', 'floor', 'sky', 'far'].flatMap((name) => [
    [name + 'V', name + ' corners'],
    [name + 'F', name + ' dots'],
  ])
  const ways = ['wall', 'floor', 'sky', 'far'].map((name) => wayOf(name + 'V', name + 'F'))
  const own = keep(texts, { layouts, ways, door: 3 })
  // The other page counts its layouts in another order, and a floor of its own is no longer the same.
  const all = [
    ...texts.filter(([name]) => !name.startsWith('floor')),
    ['floorV', 'new'],
    ['floorF', 'new'],
  ]
  const stood = {
    ...keep([...all, ['bothV', 'both corners'], ['bothF', 'both dots']], {
      layouts: [layouts[1], layouts[0]],
      ways: [wayOf('skyV', 'skyF', [1]), wayOf('bothV', 'bothF', [0])],
      pairs: ['wall', 'floor', 'far'].map((name) => [wayOf(name + 'V', name + 'F', [1]), 1]),
    }),
    stands: [{ names: ['bothV', 'bothF'], for: {} }],
  }
  const { ahead, shaders, stands } = withStands(own, stood)
  assert.deepEqual(
    ahead.ways.map(({ vertex }) => vertex.module),
    ['bothV', 'floorV', 'skyV', 'wallV', 'farV'],
  )
  assert.equal(ahead.door, 3)
  assert.deepEqual(ahead.layouts[ahead.ways[0].layout[0]], layouts[1])
  assert.ok(shaders.bothF && shaders.wallF)
  assert.equal(stands.length, 1)
  // With nobody to stand in all stays as it was.
  assert.equal(withStands(own, { ...stood, ahead: { ...stood.ahead, pairs: undefined } }), own)
})
