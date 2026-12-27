import test from 'node:test'
import assert from 'node:assert/strict'
import { toVulkan } from '../../src/marquetry/glsl.ts'
import { placed } from '../../src/marquetry/placed.ts'

const top = `uniform mat4 projectionMatrix; uniform mat4 view; uniform float swing; uniform vec3 sun;
in vec3 position; in vec3 normal; in float lean;
`
const plain = `void main(){vec4 p=view*vec4(position,1.);gl_Position=projectionMatrix*p;`
const tidy = (text) => text.replace(/\s+/g, ' ').trim()

test('what only a finish reads is left out', () => {
  const { text, needs } = placed(
    `${top}out vec3 vLit; vec3 shine(vec3 n){return n*sun;}\n${plain}vLit=shine(normal);}`,
  )
  assert.equal(needs.has('normal') || needs.has('sun') || needs.has('vLit'), false)
  assert.doesNotMatch(text, /shine|vLit=/)
  assert.match(tidy(text), /vec4 p=view\*vec4\(position,1\.\); gl_Position=projectionMatrix\*p;/)
})

test('a place keeps everything that it hangs on', () => {
  const { text } = placed(`${top}
float far=2.;
struct Bend{float by; float up;};
void push(inout vec3 p,float by){if(by<=0.)return;p.x+=by;}
float sum(int n){float s=0.;for(int i=0;i<n;i++){if(s>far)break;s+=lean;}return s;}
void main(){vec3 p=position;vec3 q=normal;Bend b;b.by=sum(3);float idle=0.;
if(swing>0.){push(p,b.by);idle+=1.;}else p.y++;
q=vec3(0.);
int i=0;while(i<2){i++;idle+=2.;}
do{p.z-=1.;}while(p.z>5.);
gl_Position=projectionMatrix*vec4(p,1.);gl_Position.z+=.1;}`)
  const said = tidy(text)
  for (const part of [
    'float far=2.;',
    'void push(inout vec3 p,float by){ if(by<=0.){return;} p.x+=by; }',
    'for(int i=0;i<n;i++){if(s>far){break;} s+=lean;} return s;',
    'b.by=sum(3);',
    'if(swing>0.){push(p,b.by);}else{p.y++;}',
    'do{p.z-=1.;}while(p.z>5.);',
    'gl_Position.z+=.1;',
  ])
    assert.ok(said.includes(part), part + ' in ' + said)
  assert.doesNotMatch(said, /idle|q=/)
})

test('two finishes on the same place are one text', () => {
  const eye = `#version 300 es\nout vec4 c; void main(){c=vec4(1.);}`
  const bare = (body, more = '') =>
    toVulkan(
      `#version 300 es\n${top}${more}out vec3 vA;\n${plain}${body}}`,
      eye,
      new Set(),
      false,
      'numbered',
    ).stages[0]
  assert.equal(
    bare('vA=normal*lean;'),
    bare('if(sun.x>0.)vA=vec3(glow);', 'uniform float glow; uniform sampler2D map;'),
  )
  assert.notEqual(bare('vA=normal;'), bare('gl_Position.x+=lean;'))
})

test('attributes and pictures keep their places', () => {
  const [vertex] = toVulkan(
    `#version 300 es
in vec2 uv; in vec3 position; in mat4 turn; in float more;
uniform sampler2D map; uniform sampler2D bumps; uniform mat4 view; uniform float last;
out vec4 tone;
void main(){tone=texture(map,uv)*turn[0]*last;
gl_Position=view*vec4(position+texelFetch(bumps,ivec2(0),0).xyz*more,1.);}`,
    `#version 300 es\nin vec4 tone; out vec4 c; void main(){c=tone;}`,
    new Set(),
    false,
    'numbered',
  ).stages
  assert.match(vertex, /layout\(location=1\) in vec3 position;/)
  assert.match(vertex, /layout\(location=6\) in float more;/)
  assert.match(vertex, /layout\(set=1,binding=2\) uniform texture2D bumps_t;/)
  assert.doesNotMatch(vertex, /map_t|\bturn\b|\buv\b|last/)
})

test('what is not understood is left as it is', () => {
  assert.equal(placed('void main(){switch(1){case 1:gl_Position=vec4(1.);}}'), undefined)
})
