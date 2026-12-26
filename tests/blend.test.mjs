import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { lookUpAny, sheetOf } from '../src/marquetry/sheet.ts'
import {
  aside,
  fitted,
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

test('a function always answers, whichever finish comes to its end', () => {
  const a = blendOf(lines('float f() { float k=1.; return k; } void main() { x=f(); }'))
  const text = write(add(a, lines('float f() { float k=1.; return k*2.; } void main() { x=f(); }'), 20))
  assert.equal(text.match(/joinedKind \)/g).length, 1)
  assert.match(text, /\{\nreturn k(?:\*2\.)?;\n\}\n\}/)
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

test('shapes that lie in different ways share the words that look their corners up', () => {
  const shape = (extra) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3))
    for (const [name, list] of Object.entries(extra)) g.setAttribute(name, list)
    return sheetOf(g).layout
  }
  const plain = { layout: shape({}) },
    toned = { layout: shape({ color: new T.BufferAttribute(new Uint8Array(12), 4, true) }) },
    // Each copy brings its own soot, where another shape has it at its corners.
    carried = { ...plain, own: { name: 'soot', size: 1 } },
    sooty = { layout: shape({ soot: new T.BufferAttribute(new Float32Array(3), 1) }) }
  const text = 'attribute float soot;\nvoid main(){ vec3 a=position+color+color4.rgb*soot; }'
  const all = lookUpAny(text, [plain, toned, carried, sooty])
  assert.match(all.head, /uniform int joinedLaid;/)
  assert.doesNotMatch(all.text, /attribute/)
  const ways = all.load.split(/(?:else )?if\(joinedLaid==\d\)/).slice(1)
  assert.equal(ways.length, 4)
  const soot = ways.map((way) => /joinedIn_soot=float\((.*)\);|joinedIn_soot=(joinedOwn\.r);/.exec(way))
  assert.deepEqual(
    soot.map((found) => found?.[1] ?? found?.[2]),
    ['0.', '0.', 'joinedOwn.r', 'uintBitsToFloat(joinedWords0.w)'],
  )
  // Tones with and without opacity, each under its own name.
  assert.match(ways[1], /joinedIn_color=vec3\([^;]*255\.[^;]*\);\njoinedIn_color4=vec4\(/)
  assert.match(ways[0], /joinedIn_color=vec3\(0\.\);/)
  // One way needs no choice.
  assert.doesNotMatch(lookUpAny(text, [plain]).load, /joinedLaid/)
})

test('a variable of one finish does not hide what another calls by the same name', () => {
  const leaf = blendOf(lines('attribute vec3 stand; void main() { x=1.; w=1.; y=stand.y; }'))
  const grass = lines('void main() { x=1.; float stand=2.; if(x>0.) stand*=3.; w=1.; z=stand; }')
  const text = write(add(leaf, grass, 20))
  assert.match(text, /y=stand\.y;/)
  assert.doesNotMatch(text, /float stand;/)
  const [, own] = /float (stand_\d+);/.exec(text)
  for (const line of [`${own}=2.;`, `${own}*=3.;`, `z=${own};`]) assert.ok(text.includes(line), line)
})

test('what one finish defines leaves the same name to others as it was', () => {
  const plain = aside(lines('void main() { x=1.; y=noise(uv); }'))
  const fine = aside(lines('#define uv (uv*64.)\nvoid main() { x=1.; z=noise(uv); }'))
  const text = write(add(blendOf(plain), fine, 20))
  assert.match(text, /#define uv_is \(uv\*64\.\)/)
  assert.match(text, /y=noise\(uv\);/)
  assert.match(text, /z=noise\(uv_is\);/)
})

test('two things of one finish never take the same place', () => {
  const top = (names) =>
    blendOf(lines(names.map((name) => `varying vec4 ${name};`).join('') + 'void main() { x=1.; }')).tops
  const theirs = top(['vTone', 'vWay'])
  const called = fitted([...theirs, ...theirs], [...top(['vLeaf', 'vBark', 'vRoot'])])
  assert.deepEqual(
    [...called],
    [
      ['vLeaf', 'vTone'],
      ['vBark', 'vWay'],
    ],
  )
})

test('a finish that asks to be finished at the corners still says so', () => {
  const text = '#define SMALL_AT_CORNERS\nvoid main() { x=1.; }'
  assert.ok(statements(text, new Map(), new Set()).includes('#define SMALL_AT_CORNERS'))
})
