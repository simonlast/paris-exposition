import assert from 'node:assert/strict'
import { test } from 'node:test'
import { atCorners } from '../../src/marquetry/corners.ts'
import { preprocess, toVulkan } from '../../src/marquetry/glsl.ts'

const vertex = `struct Lamp{vec3 colour;};
uniform Lamp lamp;uniform mat4 projectionMatrix;
in vec3 position;out vec3 vNormal;out vec3 vViewPosition;flat out int kind;
#define TWICE(x) (2.*(x))
float pow2(float x){return x*x;}
void main(){vNormal=position;vViewPosition=position*pow2(TWICE(1.));kind=1;gl_Position=projectionMatrix*vec4(position,1.);}`
const fragment = `struct Lamp{vec3 colour;};
uniform Lamp lamp;uniform sampler2D map;uniform float k;
in vec3 vNormal;flat in int kind;
layout(location = 0) out vec4 colour;
const float far=2.;vec4 kept;
float pow2(const in float x){return x*x*x;}
void main(){
  vec3 at=texture(map,vNormal.xy).xyz+texture(map,texture(map,vec2(1.,2.)).xy).rgb;
  kept=gl_FragCoord;
  float d=fwidth(at.x)+dFdx(k);
  colour=vec4(lamp.colour*pow2(k)*d,gl_FrontFacing?far:kept.x);
}`
const both = (f = fragment) => atCorners(preprocess(vertex), preprocess(f))

test('The second stage runs at the end of the first, and only its colour is handed on', () => {
  const [first, second] = both()
  assert.deepEqual(
    [...first.matchAll(/\bout\s+\w+\s+(\w+)/g)].map(([, n]) => n),
    ['colour_laid'],
  )
  assert.deepEqual(
    [...second.matchAll(/\bin\s+\w+\s+(\w+)/g)].map(([, n]) => n),
    ['colour_laid'],
  )
  // What both have is there once, and two functions of one name stay two.
  for (const once of ['struct Lamp', 'uniform Lamp lamp', 'vec3 vNormal;', 'int kind;'])
    assert.equal(first.split(once).length, 2, once)
  assert.match(first, /float pow2\(float x\)\{return x\*x;\}/)
  assert.match(first, /float pow2_dot\(const in float x\)\{return x\*x\*x;\}/)
  assert.match(first, /lamp\.colour\*pow2_dot\(k\)/)
  // Pictures say which step they are read at, also one within another.
  assert.match(first, /textureLod\(map,textureLod\(map,vec2\(1\.,2\.\),0\.\)\.xy,0\.\)/)
  assert.doesNotMatch(first, /\bgl_Frag|\bgl_Front|\bdFdx|\bfwidth|\btexture\(/)
})
test('A finish that leaves dots out is not finished at its corners', () => {
  assert.equal(both(fragment.replace('kept=', 'if(k>1.)discard;kept=')), undefined)
})
test('What is drawn bare finds its numbers where the finish has them', () => {
  // The second stage has an `uv` of its own, and nobody reads the one that arrives.
  const texts = [
    vertex.replace('in vec3 position;', 'in vec2 uv;in vec3 position;'),
    '#define FINISH_AT_CORNERS\n' +
      fragment.replace('void main', 'float mixed(vec2 uv){return uv.x+uv.y;}\nvoid main'),
  ]
  const whole = toVulkan(...texts),
    bare = toVulkan(...texts, new Set(), false, 'counted')
  assert.match(whole.stages[0], /colour_laid=colour/)
  assert.doesNotMatch(bare.stages[0], /colour_laid/)
  assert.deepEqual(whole.reflection.attributes, bare.reflection.attributes)
  const { list } = bare.reflection.loose[0]
  assert.deepEqual(whole.reflection.loose[0].list.slice(0, list.length), list)
})
test('Large triangles keep their dots, and small ones find all numbers where those have them', () => {
  const dots = '#define SMALL_AT_CORNERS\n' + fragment
  const usual = toVulkan(vertex, dots),
    small = toVulkan(vertex, dots, new Set(), false, 'small')
  assert.doesNotMatch(usual.stages[0], /colour_laid/)
  assert.match(small.stages[0], /colour_laid=colour/)
  assert.deepEqual(small.reflection.attributes, usual.reflection.attributes)
  assert.deepEqual(
    small.reflection.pictures.map(({ name }) => name),
    usual.reflection.pictures.map(({ name }) => name),
  )
  const { list } = usual.reflection.loose[0]
  assert.deepEqual(small.reflection.loose[0].list.slice(0, list.length), list)
})
test('A finish that leaves dots out cannot ask for corners for its small triangles', () => {
  const dots = '#define SMALL_AT_CORNERS\n' + fragment.replace('kept=', 'if(k>1.)discard;kept=')
  assert.throws(() => toVulkan(vertex, dots, new Set(), false, 'small'), /cannot be laid on/)
})
