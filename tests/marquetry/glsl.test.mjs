import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as naga from 'naga-wasm'
import glslang from '@webgpu/glslang/dist/node-devel/glslang.js'
import { alike, lists, numbered, preprocess, toVulkan, whereCovered } from '../../src/marquetry/glsl.ts'

test('macros and conditions are settled before anything else', () => {
  const text = preprocess(`#define TWO 2
#define SQUARE(a) ((a)*(a))
#if TWO > 1 && defined(SQUARE)
float a=SQUARE(b+1.);
#else
float a=0.;
#endif
#ifdef NONE
wrong
#elif TWO == 2
right
#endif`)
  assert.match(text, /float a=\(\(b\+1\.\)\*\(b\+1\.\)\);/)
  assert.match(text, /right/)
  assert.doesNotMatch(text, /wrong|a=0/)
})

test('a program tells where each number, picture and attribute goes', () => {
  const { stages, reflection } = toVulkan(
    `#version 300 es
in vec3 position; in vec4 tone, data, unread;
uniform mat4 view; uniform float size; uniform vec3 at[2];
out mat3 turn;
void main(){turn=mat3(view);gl_Position=view*vec4(position*size+at[1]+tone.xyz+data.xyz,1.);}`,
    `#version 300 es
precision highp float;
in mat3 turn; uniform sampler2D map; uniform highp sampler2DShadow dark; out vec4 color;
float lit(sampler2DShadow of,vec3 p){return texture(of,p);}
void main(){color=texture(map,turn[0].xy)*lit(dark,turn[1]);}`,
  )
  assert.deepEqual(
    reflection.attributes.map((a) => [a.name, a.location]),
    [
      ['position', 0],
      ['tone', 1],
      ['data', 2],
    ],
  )
  // Each entry of a list of threes starts on 16 bytes.
  const { list, size } = reflection.loose[0]
  assert.deepEqual(
    list.map((l) => [l.name, l.offset, l.stride]),
    [
      ['view', 0, 64],
      ['size', 64, 4],
      ['at[0]', 80, 16],
    ],
  )
  assert.equal(size, 112)
  assert.deepEqual(
    reflection.pictures.map((p) => [p.name, p.binding, p.stages]),
    [
      ['map', 0, 2],
      ['dark', 2, 2],
    ],
  )
  // A matrix passes between the stages as columns, at the same places in both.
  for (const stage of stages) assert.match(stage, /layout\(location=2\) (in|out) vec3 turn_0_2;/)
  assert.match(stages[1], /lit_dark\(vec3 p\)/)
})

test('a function that reads a shadow map may call another one that does', () => {
  const { stages } = toVulkan(
    `#version 300 es
in vec4 at;void main(){gl_Position=at;}`,
    `#version 300 es
precision highp float;
uniform highp sampler2DShadow near,far;out vec4 color;
float ring(sampler2DShadow map,vec3 p,float r){return texture(map,p+r);}
float lit(sampler2DShadow of,vec3 p){return ring(of,p,.1)+ring(of,p,.2);}
void main(){color=vec4(lit(near,vec3(.5))+lit(far,vec3(.5)));}`,
  )
  for (const map of ['near', 'far']) {
    assert.match(stages[1], new RegExp(`float ring_${map}\\(vec3 p,float r\\)`))
    assert.equal(stages[1].match(new RegExp(`\\bring_${map}\\(p,`, 'g')).length, 2)
  }
  assert.doesNotMatch(stages[1], /\b(ring|lit)\s*\(/)
})

test('lists of small numbers lie close, as in WGSL', () => {
  const { reflection } = toVulkan(
    '#version 300 es\nin vec4 at;void main(){gl_Position=at;}',
    `#version 300 es
struct Lamp{float near;float far;};
uniform float four[4];uniform float after;uniform vec2 pairs[3];uniform Lamp lamps[2];uniform float last;
out vec4 c;void main(){c=vec4(four[1],after,pairs[1].x,lamps[1].far+last);}`,
  )
  assert.deepEqual(
    reflection.loose[1].list.map((l) => [l.name, l.offset, l.stride]),
    [
      ['four[0]', 0, 4],
      ['after', 16, 4],
      ['pairs[0]', 24, 8],
      ['lamps[0].near', 48, 4],
      ['lamps[0].far', 52, 4],
      ['lamps[1].near', 56, 4],
      ['lamps[1].far', 60, 4],
      ['last', 64, 4],
    ],
  )
})

test('an attribute that comes as whole numbers is made into fractions', () => {
  const vertex = '#version 300 es\nin vec4 seat;in float turn;void main(){gl_Position=seat*turn;}'
  const [stage] = toVulkan(
    vertex,
    'out vec4 c;void main(){c=vec4(1.);}',
    new Set(['seat+', 'turn']),
  ).stages
  assert.match(stage, /in uvec4 seat_raw;/)
  assert.match(stage, /in int turn_raw;/)
  assert.match(stage, /seat=vec4\(seat_raw\);turn=float\(turn_raw\);/)
})

test('a finish of tiny triangles is asked where they cover a dot', () => {
  const vertex =
    '#version 300 es\n#define varying out\nin vec2 at;varying vec2 v;flat out int n;void main(){v=at;n=1;}'
  const fragment = (first) =>
    first + '#define varying in\nvarying vec2 v;flat in int n;out vec4 c;void main(){c=vec4(v,n,1.);}'
  for (const stage of toVulkan(vertex, fragment('#pragma centroid\n')).stages) {
    assert.match(stage, /centroid (in|out) vec2 v;/)
    assert.match(stage, /flat (in|out) int n;/)
  }
  for (const stage of toVulkan(vertex, fragment('')).stages) assert.doesNotMatch(stage, /centroid/)
})

test('a name that is given another meaning is refused, as WebGL does', () => {
  // The first one has been used by then, so the second would do nothing and nobody would know.
  const twice = (second) => () => preprocess(`#define OFF 0.\nfloat a=OFF;\n${second}\nfloat b=OFF;`)
  assert.throws(twice('#define OFF .05'), /OFF is defined twice/)
  assert.doesNotThrow(twice('#define OFF  0.'))
  assert.match(twice('#undef OFF\n#define OFF .05')(), /b=\.05/)
})

test('a corner stands at the very same spot in every program', () => {
  const out = 'struct VertexOutput {\n    @builtin(position) gl_Position: vec4<f32>,\n}'
  assert.match(alike(out), /@invariant @builtin\(position\) gl_Position/)
  assert.equal(alike(alike(out)), alike(out))
})

test('A function that shaders share reads the same in each, whatever stands before it', () => {
  const shared = (e, p) => `fn lit_1(way_${p}: vec3<f32>, m: Material) -> f32 {
    var sum_${p + 3}: f32;
    var phi_${e}_: bool;

    let _e${e} = way_${p}.x;
    sum_${p + 3} = (_e${e} * m._e${e} + m.sum_9);
    if (_e${e} > 1f) {
        let _e${e + 4} = sum_${p + 3};
        phi_${e}_ = (_e${e + 4} < sum);
    }
    return other_2(sum_${p + 3});
}`
  const [a, b] = [shared(12, 1), shared(1207, 44)].map((text) =>
    numbered(`var<private> sum: f32;\n\n${text}\n\n@fragment\nfn main() {\n    lit_1();\n}\n`),
  )
  // Names that belong to the struct stay.
  assert.equal(a.replaceAll('m_n0._e12', 'm_n0._e1207'), b)
  assert.match(a, /let _e_n1 = sum_n0;\n {8}phi_n0 = \(_e_n1 < sum\);/)
  assert.match(a, /return other_2\(sum_n0\);/)
  assert.match(a, /fn main\(\) \{\n {4}lit_1\(\);/)
  // Where a new name is taken, the function keeps those it has.
  const taken = shared(5, 1).replace('other_2', 'sum_n0')
  assert.equal(numbered(taken), taken)
})

test('a list of fixed numbers stands once, and not at every step of a loop', () => {
  const all = 'array<vec2<f32>, 2>(vec2<f32>(1f, -2.5f), vec2<f32>(3e-5f, 4f))'
  const shader = (value, more = '') =>
    `fn walls(k: i32) -> f32 {
    var kept: array<vec2<f32>, 2>;
    var kept_1: array<vec2<f32>, 2>;

    kept = ${value};
    let _e1 = kept[k];
    kept_1 = ${value};
    let _e2 = kept_1[k];
${more}    return (_e1.x + _e2.y);
}
`
  const made = lists(shader(all))
  assert.equal(made.split(all).length, 2)
  assert.match(made, /^const (list_\w+) = array/)
  const name = made.match(/^const (\w+)/)[1]
  assert.equal(made.split(`${name}[k]`).length, 3)
  assert.doesNotMatch(made, /kept/)
  // Lists that hold something worked out, or that are changed afterwards, stay where they are.
  const worked = shader('array<vec2<f32>, 2>(vec2<f32>(a_1, 1f), vec2<f32>(3f, 4f))')
  assert.equal(lists(worked), worked)
  assert.match(lists(shader(all, '    kept[0] = vec2<f32>(0f, 0f);\n')), /    kept = array/)
  assert.match(lists(shader(all, '    kept[0].x = 1f;\n')), /    kept = array/)
  assert.match(lists(shader(all, '    change((&kept));\n')), /    kept = array/)
})

test('a picked draw reads where its attributes lie, so that its size changes no text', () => {
  const made = (stride, offset) =>
    toVulkan(
      `#version 300 es
in vec3 position; in mat4 turn; in vec4 tone; uniform mat4 view; out vec4 lit;
void main(){lit=tone;gl_Position=view*turn*vec4(position,1.);}`,
      `#version 300 es\nin vec4 lit; out vec4 c; void main(){c=lit;}`,
      new Set(),
      false,
      undefined,
      true,
      {
        picked: true,
        reads: new Map(
          [0, 1, 2, 3, 4, 5].map((at) => [
            at,
            {
              buffer: at ? 1 : 0,
              offset,
              stride,
              copies: at > 0,
              format: at === 5 ? 'unorm8x4' : 'float32x4',
            },
          ]),
        ),
      },
    ).stages[0]
  const text = made(16, 0)
  assert.equal(text, made(64, 4))
  assert.match(text, /from0_\[\(\(reads_\[0\]\.x\+vertex_\*reads_\[0\]\.y\)>>2\)\+0u\]/)
  assert.match(text, /turn\[3\]=vec4\([^;]*reads_\[4\]\.x\+copy_\*reads_\[4\]\.y/)
  assert.match(text, /tone=vec4\([^;]*reads_\[5\]\.x/)
  assert.match(text, /copy_=uint\(gl_VertexIndex\)>>reads_\[16\]\.x/)
})

test('a single depth of a shadow map is read, whether it is compared before or after', async () => {
  await naga.init(readFileSync(new URL(import.meta.resolve('naga-wasm/naga_bg.wasm'))))
  const compiler = glslang()
  const lone = `float lone(sampler2DShadow map,vec2 at){return texelFetch(map,ivec2(at)>>3,3).r;}`
  const soft = `float soft(sampler2DShadow map,vec3 at){return texture(map,at);}`
  for (const list of [
    [lone, soft],
    [soft, lone],
  ]) {
    const { stages } = toVulkan(
      `#version 300 es
in vec4 at;void main(){gl_Position=at;}`,
      `#version 300 es
precision highp float;
uniform highp sampler2DShadow near;out vec4 color;
${list.join('\n')}
void main(){color=vec4(lone(near,vec2(9.))>.5 ? 1. : soft(near,vec3(.5)));}`,
    )
    const module = naga.parseSpirv(compiler.compileGLSL(stages[1], 'fragment'))
    // It throws where a type is wrong.
    assert.match(naga.writeWgsl(module, naga.validate(module)), /textureLoad\(near_t/)
  }
})

// naga leaves `centroid` out without a word, and a sliver beside the middle of a dot glows.
test('the card is asked for a colour where the triangle is covered, in both stages', async () => {
  await naga.init(readFileSync(new URL(import.meta.resolve('naga-wasm/naga_bg.wasm'))))
  const compiler = glslang()
  const { stages } = toVulkan(
    `#version 300 es
in vec4 at;in vec3 paint;flat out int n;out vec2 plain;centroid out vec3 laid;centroid out mat2 both;out float one;
void main(){n=1;plain=at.xy;laid=paint;both=mat2(at);one=at.x;gl_Position=at;}`,
    `#version 300 es
precision highp float;
flat in int n;in vec2 plain;centroid in vec3 laid;centroid in mat2 both;centroid in float one;
layout(location=0) out vec4 a;layout(location=1) out vec4 b;
void main(){a=vec4(laid*float(n),1.);b=vec4(plain,both[0]*both[1]*one);}`,
  )
  const [first, second] = ['vertex', 'fragment'].map((stage, i) => {
    const module = naga.parseSpirv(compiler.compileGLSL(stages[i], stage))
    const made = whereCovered(naga.writeWgsl(module, naga.validate(module)), stages[i], stage)
    // It is still WGSL that a card takes.
    naga.validate(naga.parseWgsl(made))
    return made
  })
  const covered = (text) =>
    [...text.matchAll(/@location\((\d+)\) @interpolate\(perspective, centroid\)/g)]
      .map((m) => m[1])
      .sort()
  // One of them says it in the second stage only.
  assert.equal(covered(first).length, 4)
  assert.deepEqual(covered(first), covered(second))
  assert.match(first, /@interpolate\(flat/)
  // What comes in from the shape and what goes out to the picture stay as they were.
  assert.doesNotMatch(first.slice(first.indexOf('fn main(')), /centroid/)
  assert.doesNotMatch(
    second.slice(second.indexOf('struct FragmentOutput'), second.indexOf('fn main(')),
    /centroid/,
  )
})
