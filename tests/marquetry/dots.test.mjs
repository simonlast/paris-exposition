import test from 'node:test'
import assert from 'node:assert/strict'
import { leaner } from '../../src/marquetry/dots.ts'
import { toVulkan } from '../../src/marquetry/glsl.ts'

const passed = (text) =>
  [...text.matchAll(/\b(?:flat |centroid )?out (\w+) (\w+)/g)].map((m) => `${m[1]} ${m[2]}`).sort()
// The way three.js puts a finish together.
const vertex = (more = '', body = '', late = '') => `
uniform mat4 projectionMatrix; uniform mat4 viewMatrix; uniform mat4 modelMatrix;
uniform mat4 modelViewMatrix; uniform vec3 cameraPosition; uniform mat4 lightMatrix[ 1 ];
in vec3 position; in vec3 normal; in vec2 uv;
out vec3 toEye; out vec4 inLight[ 1 ]; out vec3 vNormal;
${more}
void main(){
  vec3 transformedNormal=mat3(modelViewMatrix)*normal;
  vNormal=normalize(transformedNormal);
  vec3 transformed=vec3(position);
  ${body}
  vec4 mvPosition=vec4(transformed,1.);
  mvPosition=modelViewMatrix*mvPosition;
  gl_Position=projectionMatrix*mvPosition;
  toEye=-mvPosition.xyz;
  vec4 worldPosition=vec4(transformed,1.);
  worldPosition=modelMatrix*worldPosition;
  ${late}
  inLight[ 0 ]=lightMatrix[ 0 ]*worldPosition;
}`
const fragment = (more = '', body = '') => `
in vec3 toEye; in vec4 inLight[ 1 ]; in vec3 vNormal; ${more}
out vec4 color;
void main(){color=vec4(toEye+vNormal,1.)+inLight[ 0 ];${body}}`

test('a dot finds its place itself, and what follows from it', () => {
  const [v, f] = leaner(vertex(), fragment())
  assert.deepEqual(passed(v), ['vec3 vNormal'])
  assert.match(f, /uniform mat4 lightMatrix\[ 1 \];/)
  assert.match(f, /uniform vec4 dotView;/)
})
test('a corner that moves takes its place along', () => {
  const [v] = leaner(vertex('', 'if(uv.x>0.){transformed.y+=1.;}'), fragment())
  assert.deepEqual(passed(v), ['vec3 vNormal'])
})
test('what is moved apart from the corner stays', () => {
  const [v] = leaner(vertex('', '', 'worldPosition.xyz-=normal;'), fragment())
  assert.deepEqual(passed(v), ['vec3 vNormal', 'vec4 inLight'])
  // Set after something else has moved it.
  const [w] = leaner(
    vertex('', '', 'transformed.x+=1.;worldPosition=modelMatrix*vec4(transformed,1.);'),
    fragment(),
  )
  assert.deepEqual(passed(w), ['vec3 vNormal', 'vec4 inLight'])
  // By a function, or through one.
  for (const fn of ['void shift(){inLight[0].x+=1.;}', 'void shift(){worldPosition2=0.;}']) {
    const [x] = leaner(vertex(fn, '', '').replace(/\}$/, 'shift();}'), fragment())
    assert.equal(passed(x).includes('vec4 inLight'), fn.includes('inLight'))
  }
})
test('only what is a plane over the triangle is moved', () => {
  const [v] = leaner(
    vertex(
      'out float far; out vec3 bent;',
      '',
      'far=length(mvPosition.xyz);bent=mvPosition.xyz*mvPosition.x;',
    ),
    fragment('in float far; in vec3 bent;', 'color.x=far+bent.x;'),
  )
  assert.deepEqual(passed(v), ['float far', 'vec3 bent', 'vec3 vNormal'])
})
test('coordinates of one kind are handed on once', () => {
  const [v, f] = leaner(
    vertex(
      'uniform mat3 a; uniform mat3 b; out vec2 one, two; out vec2 three;',
      'one=(a*vec3(uv,1)).xy;two=(b*vec3(uv,1)).xy;three=two;',
    ),
    fragment('in vec2 one, two; in vec2 three;', 'color.xy+=one+two+three;'),
  )
  assert.deepEqual(passed(v), ['vec2 dot_uv', 'vec3 vNormal'])
  assert.ok(f.indexOf('two=') < f.indexOf('three='))
})
test('what nobody reads is not handed on, and what is flat stays', () => {
  const [v] = leaner(
    vertex('out vec4 idle; flat out vec3 still;', 'idle=vec4(1.);still=vec3(uv,1.);'),
    fragment('in vec4 idle2; flat in vec3 still;', 'color.x+=still.x;'),
  )
  assert.deepEqual(passed(v), ['vec3 still', 'vec3 vNormal'])
})
test('tiny triangles hand on how deep they lie, and so does what moves its depth', () => {
  for (const [centred, late] of [
    [true, ''],
    [false, 'gl_Position.z-=.001;'],
  ]) {
    const [v, f] = leaner(vertex('', '', late), fragment(), centred)
    assert.deepEqual(passed(v), ['float dotDeep', 'vec3 vNormal'])
    assert.match(f, /in float dotDeep;/)
  }
  // A corner that is thrown away has no place at all.
  const [v] = leaner(vertex('', '', 'gl_Position.xy*=2.;'), fragment())
  assert.ok(passed(v).includes('vec3 toEye'))
})
test('what is chosen by numbers of the whole draw is chosen at the dot', () => {
  const [v, f] = leaner(
    vertex(
      'uniform mat3 a; uniform int kind; out vec2 one, two;',
      'one=(a*vec3(uv,1)).xy;if(kind==1){two=uv;}if(kind==2){two=uv*2.;}',
    ),
    fragment('in vec2 one, two;', 'color.xy+=one+two;'),
  )
  assert.deepEqual(passed(v), ['vec2 dot_uv', 'vec3 vNormal'])
  assert.match(f, /if\(kind==1\)two=/)
  assert.match(f, /uniform int kind;/)
  // By what only the corner knows, or with something it cannot follow.
  for (const body of ['if(uv.x>0.){two=uv;}', 'if(kind==1){two=uv;}else{two=uv*2.;}']) {
    const [w] = leaner(
      vertex('uniform int kind; out vec2 one; out vec2 two;', 'one=uv;' + body),
      fragment('in vec2 one, two;', 'color.xy+=one+two;'),
    )
    assert.ok(passed(w).includes('vec2 two'))
  }
})
test('a spot that the triangle covers is still asked for', () => {
  const [v] = leaner(
    vertex('centroid out vec3 spot;', '', 'spot=worldPosition.xyz;'),
    fragment('centroid in vec3 spot;', 'color.xyz+=spot;'),
  )
  assert.ok(passed(v).includes('vec3 spot'))
})
test('both stages still agree on every place between them', () => {
  const { stages, reflection } = toVulkan(
    '#version 300 es\n' + vertex(),
    '#version 300 es\n' + fragment(),
  )
  const at = (text, way) =>
    [...text.matchAll(RegExp(`layout\\(location=(\\d+)\\) ${way} (\\w+ \\w+)`, 'g'))].map(
      (m) => m[1] + m[2],
    )
  assert.deepEqual(at(stages[0], 'out'), at(stages[1], 'in'))
  assert.ok(reflection.loose[1].list.some(({ name }) => name === 'dotView'))
})
