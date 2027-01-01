import assert from 'node:assert/strict'
import { test } from 'node:test'
import { atCorners } from '../../src/marquetry/corners.ts'
import { KeepsDots, preprocess, toVulkan } from '../../src/marquetry/glsl.ts'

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

// A lit finish of joined shapes that asks for nothing, as joined.ts puts it together.
const joined = `#define JOINED_SHEET
uniform mat4 projectionMatrix;uniform mat4 viewMatrix;uniform int joinedShift;
uniform highp usampler2D joinedCorners;
int joinedVertex;mat4 joinedMatrix;vec3 joinedIn_position;vec3 joinedIn_normal;vec2 joinedIn_uv;
void joinedLoad(){vec4 at=vec4(texelFetch(joinedCorners,ivec2(joinedVertex,0),0));joinedIn_position=at.xyz;joinedIn_normal=at.yzx;joinedIn_uv=at.xy;}
in vec3 position;in vec2 uv;in vec3 color;
out vec3 vNormal;out vec3 vViewPosition;out vec2 vMapUv;
void main(){joinedVertex=gl_VertexID;joinedMatrix=mat4(1.);joinedLoad();vNormal=joinedIn_normal;vMapUv=joinedIn_uv;
vec4 p=viewMatrix*vec4(joinedIn_position,1.);vViewPosition=-p.xyz;gl_Position=projectionMatrix*p;}`
const lit = `struct Light{vec3 color;};uniform Light light;uniform sampler2D map;
in vec3 vNormal;in vec3 vViewPosition;in vec2 vMapUv;
layout(location = 0) out vec4 colour;
void main(){vec3 normal=normalize(vNormal);float turns=length(dFdx(normal));Light mine=light;
colour=vec4(mine.color*texture(map,vMapUv).rgb*turns,gl_FrontFacing?1.:0.);}`
const smallOf = (fragment, vertex = joined) => toVulkan(vertex, fragment, new Set(), false, 'small')
test('Any lit finish of joined shapes can be laid on at the corners, where it knows how wide a dot is', () => {
  assert.equal(toVulkan(joined, lit).reflection.small, true)
  const [first] = smallOf(lit).stages
  // The picture is read by what two other corners say of it, not at its finest step.
  assert.match(first, /textureGrad\(/)
  assert.match(first, /turnX_/)
  assert.doesNotMatch(first, /textureLod\(/)
})
test('The height of a grain tilts nothing at a corner, but how fine a pattern is stays known', () => {
  const grainy = lit.replace(
    'Light mine',
    `float grain=sin(vMapUv.x);vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
vec3 over=dFdx(grain)*cross(py,normal)+dFdy(grain)*cross(normal,px);vec2 both=vec2(dFdx(grain),dFdy(grain));
float fine=length(vec2(dFdx(grain),dFdy(grain)))+fwidth(grain);normal+=over*fine*both.x;Light mine`,
  )
  const [first] = smallOf(grainy).stages
  // Names may get a suffix on the way.
  const calls = (name) => [...first.matchAll(RegExp(`\\b${name}[XY]_\\(\\s*grain`, 'g'))].length
  assert.equal(calls('tilt'), 4)
  assert.equal(calls('step'), 4)
  assert.match(first, /float tiltX_\(float v,\s*vec3 by\)\s*\{\s*return 0\.;/)
})
test('What only bears the name of a part of something is not read', () => {
  // `color` is a part of the light, and nobody reads the one that arrives.
  assert.deepEqual(smallOf(lit).reflection.attributes, toVulkan(joined, lit).reflection.attributes)
})
test('At a round rim the front stays the front', () => {
  assert.match(
    smallOf(lit).stages[0],
    /front_\s*=\s*dot\(normalize\(vNormal\),normalize\(vViewPosition\)\)\s*>=\s*-\.15/,
  )
})
test('Finishes that need the dots beside them, leave dots out or cost little keep their dots', () => {
  const small = (f, v = joined) => toVulkan(v, f).reflection.small
  assert.equal(small(lit.replace('Light mine', 'if(turns>1.)discard;Light mine')), false)
  assert.equal(small('layout(location = 0) out vec4 colour;void main(){colour=vec4(1.);}'), false)
  // Lacquer flashes up at a rim within less than a triangle.
  assert.equal(small(lit.replace('normalize(vNormal)', 'normalize(vNormal)*mine2.clearcoat')), false)
  // Shapes that three.js draws by itself are not told apart by the triangle.
  assert.equal(small(lit, joined.replace('#define JOINED_SHEET', '')), false)
  // Facets take the way they face from the dots beside, and are handed none.
  assert.equal(small(lit.replaceAll('vNormal', 'cross(dFdx(vViewPosition),dFdy(vViewPosition))')), false)
  // Without its lens no corner knows how wide a dot is.
  assert.throws(
    () =>
      smallOf(
        lit.replace('void main', 'uniform vec4 dotGrain;void main'),
        joined.replace('uniform mat4 projectionMatrix;', ''),
      ),
    KeepsDots,
  )
})
test('A shape with colours of its own has a finish at its corners, too', () => {
  // The names of its numbers stand for what was looked up, and so do parts of a kind that are called the same.
  const sheet = `#define JOINED_SHEET
vec3 joinedIn_color;
#define color joinedIn_color
struct Ray{vec3 color;vec3 way;};
uniform mat4 projectionMatrix;uniform vec3 position;
out vec3 vColor;out vec3 vNormal;out vec3 vViewPosition;
void main(){Ray ray;ray.color=color;vColor=ray.color;vNormal=position;vViewPosition=position;gl_Position=projectionMatrix*vec4(position,1.);}`
  const finish = `struct Ray{vec3 color;vec3 way;};
in vec3 vColor;in vec3 vNormal;in vec3 vViewPosition;
layout(location = 0) out vec4 laid;
void main(){Ray ray;ray.color=vColor;laid=vec4(ray.color,1.);}`
  const [first] = atCorners(preprocess(sheet), preprocess(finish), true)
  assert.equal(first.match(/\bstruct Ray\b/g).length, 1)
  assert.match(first, /ray\.color=joinedIn_color/)
  assert.doesNotMatch(first, /\.joinedIn_/)
})

// Four samples a dot. Asked for at its middle, joints of paving a hair wide glowed white in the shade.
test('A sliver has the colours of its corners also where it misses the middle of a dot', () => {
  const [first, second] = both()
  assert.match(first, /\bcentroid out vec4 colour_laid;/)
  assert.match(second, /\bcentroid in vec4 colour_laid;/)
  const { stages } = toVulkan(vertex, '#define SMALL_AT_CORNERS\n' + fragment, new Set(), false, 'small')
  assert.match(stages[0], /\bcentroid out vec4 colour_laid;/)
  assert.match(stages[1], /\bcentroid in vec4 colour_laid;/)
})
