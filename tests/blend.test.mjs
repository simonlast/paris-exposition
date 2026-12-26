import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {
  add,
  blendOf,
  judge,
  pictures,
  share,
  statements,
  useShared,
  write,
} from '../src/marquetry/blend.ts'
import { hasRoom } from '../src/renderer/blend.ts'

const none = new Set()
const lines = (text, flags = []) => statements(text, new Map(flags), none)

test('conditions are decided as far as the names are known', () => {
  const told = { flags: new Map([['A', '']]), unset: new Set(['B']) }
  assert.equal(judge('defined(A) && !defined( B )', told), true)
  assert.equal(judge('defined B || (defined(A) && defined(B))', told), false)
  assert.equal(judge('defined(A) && defined(C)', told), 'defined( C )')
  assert.equal(judge('defined(B) || LIGHTS > 0', told), 'LIGHTS > 0')
})

test('a shader reads as statements without what is switched off', () => {
  const text = `// a note
    #ifdef A
    float x=1.;
    #elif defined(C)
    float x=3.;
    #else
    float x=2.;
    #endif
    void main() { for(int i=0;i<3;i++) { x+=SIZE; } }`
  assert.deepEqual(
    lines(text, [
      ['A', ''],
      ['SIZE', '4.'],
    ]),
    ['float x=1.;', 'void main() {', 'for(int i=0;i<3;i++) {', 'x+=4.;', '}', '}'],
  )
})

test('what all finishes say is said once, and the rest stands behind a switch', () => {
  const a = lines('void main() { float a=1.; a*=2.; out0=a; }')
  const b = lines('void main() { float a=1.; float b=3.; out0=a; out0*=b; }')
  const text = write(add(blendOf(a), b, 20))
  assert.equal(text.match(/float a=1\.;/g).length, 1)
  assert.match(text, /if \( \( \( 1 >> joinedKind \) & 1 \) == 1 \) \{\na\*=2\.;\n\}/)
  // What a later part needs is declared ahead of the switch.
  assert.match(text, /float b;\nif \( \( \( 2 >> joinedKind \) & 1 \) == 1 \) \{\nb=3\.;\n\}/)
})

test('every picture that a statement names is counted', () => {
  const lines = [
    'uniform sampler2D map;',
    'uniform highp sampler3D bounceColour, bounceAxis, skyAxis;',
    'uniform sampler2D spotLightMap[ 2 ];',
    'uniform float grain;',
  ]
  assert.equal(pictures(lines), 4)
})

test('the light of the ground keeps out of a finish that is full', () => {
  const own = (n) => Array.from({ length: n }, (_, i) => `uniform float a${i}; uniform sampler2D b${i};`)
  const material = new T.MeshStandardMaterial({ map: new T.Texture() })
  assert.ok(hasRoom(material, own(8).join(' ')))
  assert.ok(!hasRoom(material, own(9).join(' ')))
})

test('a name with two meanings, or too much that differs, keeps finishes apart', () => {
  const a = blendOf(lines('uniform float k; void main() { x=k; }'))
  assert.equal(add(a, lines('uniform vec3 k; void main() { x=k.x; }'), 20), undefined)
  assert.equal(add(a, lines('uniform float k; void main() { x=1.; y=2.; z=3.; }'), 2), undefined)
})

test('plain finishes of one layout share a shader, others do not', () => {
  const geometry = new T.BoxGeometry()
  const drawn = (material, more) => ({
    material,
    geometry,
    layout: 'a',
    copied: true,
    colour: false,
    apart: '',
    ...more,
  })
  const patterned = new T.MeshStandardMaterial()
  patterned.onBeforeCompile = (s) =>
    (s.fragmentShader = s.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\ndiffuseColor.rgb*=.5;',
    ))
  const dropping = new T.MeshStandardMaterial()
  dropping.onBeforeCompile = (s) =>
    (s.fragmentShader = s.fragmentShader.replace(
      '#include <color_fragment>',
      'if(vViewPosition.x>9.) discard;',
    ))
  const found = share(
    new Map([
      ['plain', drawn(new T.MeshStandardMaterial())],
      ['patterned', drawn(patterned)],
      ['dropping', drawn(dropping)],
      ['other layout', drawn(new T.MeshStandardMaterial(), { layout: 'b' })],
      ['back', drawn(new T.MeshStandardMaterial({ side: T.BackSide }))],
    ]),
    {},
  )
  assert.deepEqual([...found.keys()].sort(), ['patterned', 'plain'])
  assert.equal(found.get('plain').id, found.get('patterned').id)
  assert.notEqual(found.get('plain').kind, found.get('patterned').kind)
})

test('colours of the corners are named once, whoever names them', () => {
  const geometry = new T.BoxGeometry()
  geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(4 * 24), 4))
  const drawn = (material) => ({
    material,
    geometry,
    layout: 'a',
    copied: false,
    colour: false,
    apart: '',
  })
  const own = new T.MeshStandardMaterial()
  own.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute vec4 color; varying vec4 vColor;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvColor=color;')
    s.fragmentShader = 'varying vec4 vColor;\n' + s.fragmentShader
  }
  const found = share(
    new Map([
      ['own', drawn(own)],
      ['usual', drawn(new T.MeshStandardMaterial({ vertexColors: true }))],
    ]),
    {},
  )
  assert.equal(found.size, 2)
  const { vertexShader } = found.get('own')
  assert.doesNotMatch(vertexShader, /attribute vec4 color/)
  assert.match(vertexShader, /vColor ?= ?color/)
})

test('a function that would only answer behind switches keeps finishes apart', () => {
  const a = blendOf(lines('float f() { float k=1.; return k; } void main() { x=f(); }'))
  assert.equal(
    write(add(a, lines('float f() { float k=1.; return k*2.; } void main() { x=f(); }'), 20)),
    undefined,
  )
  assert.ok(
    write(add(a, lines('float f() { float k=1.; k*=2.; return k; } void main() { x=f(); }'), 20)),
  )
})

test('what a finish calls its own takes the place of what another has', () => {
  const textured = (name, places) => {
    const m = new T.MeshStandardMaterial()
    m.onBeforeCompile = (s) => {
      s.uniforms[name] = { value: name }
      s.uniforms.size = { value: 1 }
      s.vertexShader =
        `varying vec2 v${name};\n` +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>\nv${name}=position.xz;`,
        )
      s.fragmentShader =
        `uniform highp sampler2D ${name}, other; uniform ${places} size; varying vec2 v${name};\n` +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          `diffuseColor*=texture2D(${name},v${name}*${places === 'float' ? 'size' : 'size.xy'})*texture2D(other,vec2(0.));`,
        )
    }
    return m
  }
  const drawn = (material) => ({
    material,
    geometry: new T.BoxGeometry(),
    layout: '',
    copied: false,
    colour: false,
    apart: '',
  })
  const brick = textured('brick', 'float'),
    slate = textured('slate', 'vec2')
  const found = share(
    new Map([
      ['brick', drawn(brick)],
      ['slate', { ...drawn(slate), copied: true }],
    ]),
    {},
  )
  assert.equal(found.size, 2)
  const [a, b] = [found.get('brick'), found.get('slate')]
  assert.equal(a.id, b.id)
  // One picture and one place on it, whichever of the two is drawn.
  const own = (text) =>
    text.match(/uniform highp sampler2D (?:brick|slate)\b|varying vec2 v(?:brick|slate)\b/g)
  assert.equal(own(a.fragmentShader).length, 2)
  const names = new Map([...a.called, ...b.called])
  assert.deepEqual([...names.keys()].sort(), ['size', 'slate', 'vslate'].sort())
  // And each is told its own numbers by the names of the shader.
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
  slate.onBeforeCompile({ ...shader, vertexShader: '', fragmentShader: '' })
  const uniforms = { slate: { value: 'slate' }, size: { value: 2 } }
  useShared({}, slate, b)({ ...shader, uniforms })
  assert.equal(uniforms.brick.value, 'slate')
  assert.equal(uniforms[names.get('size')].value, 2)
})
