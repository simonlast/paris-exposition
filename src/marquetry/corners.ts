// Finishes a triangle at its three corners instead of at each of its dots, and lays the colours
// between them, as Reyes did with its tiny patches. A card finishes dots in blocks of two by two,
// for every triangle that touches a block. Where a leaf is a few dots wide, a dot is so finished
// three times and more, for triangles that hardly differ from corner to corner.
//
// A program asks for it with `#define FINISH_AT_CORNERS`. Its second stage is then run at the end
// of its first. What a dot would know from its neighbours a corner has to do without: nothing
// changes from dot to dot (`dFdx` and `dFdy` are 0), and all that is drawn is finer than a dot
// (`fwidth` is very large), so patterns take their mean.

/** Functions of a text with where their heads begin and their bodies end. */
function functionsOf(text: string) {
  const found: { name: string; from: number; to: number }[] = []
  const head = /\b\w+\s+([A-Za-z_]\w*)\s*\([^;{}()]*\)\s*\{/g
  for (let m = head.exec(text); m; m = head.exec(text)) {
    let to = head.lastIndex
    for (let deep = 1; deep && to < text.length; to++)
      deep += text[to] === '{' ? 1 : text[to] === '}' ? -1 : 0
    found.push({ name: m[1], from: m.index, to })
    head.lastIndex = to
  }
  return found
}
/** Changes only what stands outside of all functions. */
function outside(text: string, change: (part: string) => string) {
  let out = '',
    at = 0
  for (const { from, to } of functionsOf(text)) {
    out += change(text.slice(at, from)) + text.slice(from, to)
    at = to
  }
  return out + change(text.slice(at))
}
/** The names in a list with what is said of each. Commas within brackets part nothing. */
function parted(list: string) {
  const parts = ['']
  let deep = 0
  for (const c of list) {
    if (/[([]/.test(c)) deep++
    else if (/[)\]]/.test(c)) deep--
    if (c === ',' && !deep) parts.push('')
    else parts[parts.length - 1] += c
  }
  return parts.map((n) => n.trim())
}
const plain = (name: string) => name.replace(/\W.*/s, '')
const passes = (way: string) =>
  RegExp(`(?<=^|[;}\\n])\\s*(?:(?:flat|smooth|centroid)\\s+)?${way}\\s+(\\w+)\\s+([^;(){}]+);`, 'g')

/**
 * Shapes in pieces look their numbers up, and have each name of one stand for that (sheet.ts). That also calls
 * the part of a kind by another name, such as the colour of a light, and the second stage knows it by its own.
 */
const membersOf = (text: string) =>
  text
    .replace(/\bstruct\s+\w+\s*\{[^}]*\}/g, (kind) => kind.replace(/\bjoinedIn_/g, ''))
    .replace(/(\.\s*)joinedIn_(?=\w)/g, '$1')

/** Both stages after `preprocess`. Gives nothing for a finish that leaves dots out. */
export function atCorners(vertex: string, fragment: string, wise = false): [string, string] | undefined {
  if (/\bdiscard\b|\bgl_FragDepth\b/.test(fragment)) return
  vertex = membersOf(vertex)
  // What the first stage hands on, it now keeps.
  const handed = new Set<string>()
  let first = outside(vertex, (part) =>
    part.replace(passes('out'), (_, type, list) => {
      for (const n of parted(list)) handed.add(plain(n))
      return `\n${type} ${list};`
    }),
  )
  const taken = new Set([...outside(first, (p) => p).matchAll(/[A-Za-z_]\w*/g)].map(([n]) => n))
  const outs: { name: string; at: number }[] = []
  let second = outside(fragment, (part) =>
    part
      .replace(passes('in'), (_, type, list) =>
        parted(list)
          .filter((n) => !handed.has(plain(n)))
          .map((n) => `\n${type} ${n};`)
          .join(''),
      )
      .replace(
        /(?:layout\s*\(\s*location\s*=\s*(\d+)\s*\)\s*)?\bout\s+vec4\s+(\w+)\s*;/g,
        (_, at, name) => {
          outs.push({ name, at: +(at ?? 0) })
          return `vec4 ${name};`
        },
      ),
  )
  if (!outs.length) return
  second = second.replace(/\bprecision\s[^;]*;/g, '')
  // Numbers and kinds that both stages have are there once.
  const numbers = new Set<string>()
  for (const [, list] of first.matchAll(/\buniform\s+\w+\s+([^;{]+);/g))
    for (const n of parted(list)) numbers.add(plain(n))
  second = second.replace(/\buniform\s+(\w+)\s+([^;{]+);/g, (_, type, list) =>
    parted(list)
      .filter((n) => !numbers.has(plain(n)))
      .map((n) => `uniform ${type} ${n};`)
      .join('\n'),
  )
  const kinds = new Map(
    [...first.matchAll(/\bstruct\s+(\w+)\s*\{([^}]*)\}/g)].map(([, n, body]) => [
      n,
      body.replace(/\s+/g, ''),
    ]),
  )
  let differs = false
  second = second.replace(/\bstruct\s+(\w+)\s*\{([^}]*)\}\s*;/g, (all, n, body) => {
    if (!kinds.has(n)) return all
    differs ||= kinds.get(n) !== body.replace(/\s+/g, '')
    return ''
  })
  const blocks = new Set([...first.matchAll(/\)\s*uniform\s+(\w+)\s*\{/g)].map(([, n]) => n))
  second = second.replace(/\blayout\s*\([^)]*\)\s*uniform\s+(\w+)\s*\{[^}]*\}[^;]*;/g, (all, n) =>
    blocks.has(n) ? '' : all,
  )
  if (differs) return
  // All else that has the same name in both gets another one.
  const own = new Set(functionsOf(second).map(({ name }) => name))
  outside(second, (part) => {
    const text = part.replace(/\{[^}]*\}/g, '').replace(/\buniform\b[^;]*;/g, '')
    for (const [, list] of text.matchAll(/(?<=^|[;}\n])\s*(?:const\s+)?\w+\s+([A-Za-z_][^;{}]*);/g))
      for (const n of parted(list)) own.add(plain(n))
    return part
  })
  // So does what is called like something that arrives, or that would seem to be read.
  outside(vertex, (part) =>
    part.replace(passes('in'), (all, _, list) => {
      for (const n of parted(list)) own.add(plain(n))
      return all
    }),
  )
  // A picture of the first stage becomes two words later on, also where the second has a sum of that name.
  const words = new Set(second.match(/[A-Za-z_]\w*/g))
  const hers = new Set(
    [...fragment.matchAll(/\buniform\s+(?:\w+p\s+)?\w+\s+([^;{]+);/g)].flatMap(([, list]) =>
      parted(list).map(plain),
    ),
  )
  for (const [, list] of first.matchAll(/\buniform\s+(?:\w+p\s+)?[iu]?sampler\w+\s+([^;{]+);/g))
    for (const n of parted(list).map(plain))
      if (words.has(n) && !hers.has(n)) (own.add(n), numbers.delete(n))
  // What a kind is made of keeps its names, as it is asked for them after a dot.
  const parts = second.split(/(\bstruct\s+\w+\s*\{[^}]*\})/)
  for (const name of own)
    if (taken.has(name) && !numbers.has(name)) {
      const called = RegExp(`(?<!\\.\\s*)\\b${name}\\b`, 'g')
      for (let i = 0; i < parts.length; i += 2) parts[i] = parts[i].replace(called, name + '_dot')
    }
  second = parts.join('')
  second = second.replace(/\bgl_FragCoord\b/g, 'dotAt_').replace(/\bgl_FrontFacing\b/g, 'front_')
  const sees = handed.has('vNormal') && handed.has('vViewPosition')
  const steps = wise && sees && numbers.has('projectionMatrix')
  // Facets take the way they face from the dots beside.
  if (wise && !steps && /\bdFdx\s*\(/.test(second)) return
  if (steps) second = stepping(second, first)
  second = second
    .replace(/\b(?:dFdx|dFdy)\s*\(/g, 'level_(')
    .replace(/\bfwidth\s*\(/g, 'broad_(')
    // A corner has no size of a dot, so nothing to add to it.
    .replace(/,\s*dotGrain\s*\.\s*y\s*\)/g, ')')
    .replace(/\btexture\s*\(/g, 'whole_(')
  second = steady(second)
  const helpers =
    ['float', 'vec2', 'vec3', 'vec4']
      .map((t) => `${t} level_(${t} v){return ${t}(0.);}${t} broad_(${t} v){return ${t}(1e4);}`)
      .join('\n') +
    '\nvec4 dotAt_;bool front_;\n' +
    (steps
      ? 'float wide_;vec3 alongX_,alongY_,overX_,overY_;vec2 lieX_,lieY_;float turnX_,turnY_;\n'
      : '')
  // How wide a dot is where the corner stands is known all the same.
  if (handed.has('vViewPosition') && numbers.has('projectionMatrix'))
    second = second.replace(
      /\bbroad_\(\s*-?\s*vViewPosition\s*\)/g,
      '(vec3(1.2,1.2,0.)*abs(vViewPosition.z)*dotView.w/projectionMatrix[1][1])',
    )
  const view =
    (steps || /\bdotAt_\b|\bdotView\b/.test(second)) &&
    !numbers.has('dotView') &&
    !/\buniform\s+vec4\s+dotView\b/.test(second)
  // At the rim of something round a corner may already face away while its triangle is still seen from
  // the front.
  const front = !sees
    ? 'true'
    : wise
      ? 'dot(normalize(vNormal),normalize(vViewPosition))>=-.15'
      : 'dot(vNormal,vViewPosition)>=0.'
  // Asked for at the middle of a dot that it covers only beside that, a sliver's colour would be guessed from
  // outside it, and one side a little darker than the other makes it glow. So it is asked where it is covered.
  const laid = 'centroid '
  first = first.replace(/\bvoid\s+main\s*\(\s*(?:void)?\s*\)/, 'void corner_main()')
  second = second.replace(/\bvoid\s+main(?:_dot)?\s*\(\s*(?:void)?\s*\)/, 'void dot_main()')
  return [
    `${first}
${view ? 'uniform vec4 dotView;' : ''}
${helpers}
${second}
${outs.map(({ name }) => `${laid}out vec4 ${name}_laid;`).join('\n')}
void main(){
  corner_main();
  vec3 place_=gl_Position.xyz/gl_Position.w;
  ${/\bdotAt_\b/.test(second) ? 'dotAt_=vec4((place_.xy+1.)/dotView.zw+dotView.xy,.5*place_.z+.5,1./gl_Position.w);' : ''}
  front_=${front};
  ${steps ? stepsOf(first, /\buniform\s+mat4\s+viewMatrix\b/.test(first + second)) : ''}
  dot_main();
  ${outs.map(({ name }) => `${name}_laid=${name};`).join('')}
}`,
    `${outs.map(({ name, at }) => `${laid}in vec4 ${name}_laid;\nlayout(location=${at}) out vec4 ${name};`).join('\n')}
void main(){${outs.map(({ name }) => `${name}=${name}_laid;`).join('')}}`,
  ]
}
/** Pictures are read at their finest step, as no corner knows how far the next dot lies. */
function steady(text: string) {
  let out = '',
    at = 0
  for (const m of text.matchAll(/\bwhole_\(/g)) {
    // One within another was seen to with that one.
    if (m.index < at) continue
    let to = m.index + m[0].length,
      deep = 1
    const cuts: number[] = []
    for (; deep; to++) {
      if (text[to] === '(' || text[to] === '[') deep++
      else if (text[to] === ')' || text[to] === ']') deep--
      else if (text[to] === ',' && deep === 1) cuts.push(to)
    }
    const end = cuts.length > 1 ? cuts[1] : to - 1
    out +=
      text.slice(at, m.index) + 'textureLod(' + steady(text.slice(m.index + m[0].length, end)) + ',0.)'
    at = to
  }
  return out + text.slice(at)
}

// What a corner knows of the dots around it. It has the plane it lies in and the way the eye looks, so
// how far one goes along that plane from dot to dot is a plain sum. How the picture on it and the way
// it faces change with that it learns from two others of its list, which lie close by.
function stepsOf(first: string, turns: boolean) {
  // Shapes in pieces look their numbers up, and so can look at others too (sheet.ts).
  const has = (type: string, name: string) => RegExp(`\\b${type} joinedIn_${name}\\b`).test(first)
  const beside = turns && has('vec3', 'position')
  const lies = beside && has('vec2', 'uv'),
    faces = beside && has('vec3', 'normal')
  // What it is there, for the corner itself and the two others.
  const read = (n: number) =>
    `vec3 at${n}_=mat3(joinedMatrix)*joinedIn_position;` +
    (lies ? `vec2 lay${n}_=joinedIn_uv;` : '') +
    (faces ? `vec3 way${n}_=joinedIn_normal;` : '')
  const go = (n: number) => `joinedVertex=first_+(of_+${n})%3;joinedLoad();`
  const along = (way: 'X' | 'Y') => `{
      float a_=dot(over${way}_,one_),b_=dot(over${way}_,two_);
      vec2 go_=vec2(a_*tt_-b_*ot_,b_*oo_-a_*ot_)/flat_;
      ${lies ? `lie${way}_=go_.x*(lay1_-lay0_)+go_.y*(lay2_-lay0_);` : ''}
      ${faces ? `turn${way}_=.6*length(go_.x*(way1_-way0_)+go_.y*(way2_-way0_));` : ''}
    }`
  return `{
    vec3 out_=normalize(vNormal),eye_=normalize(vViewPosition);
    float faces_=dot(out_,eye_);faces_=(faces_<0.?-1.:1.)*max(abs(faces_),.12);
    wide_=abs(vViewPosition.z)*dotView.w/projectionMatrix[1][1];
    alongX_=wide_*(vec3(1.,0.,0.)-eye_*(out_.x/faces_));
    alongY_=wide_*(vec3(0.,1.,0.)-eye_*(out_.y/faces_));
    ${turns ? 'overX_=alongX_*mat3(viewMatrix);overY_=alongY_*mat3(viewMatrix);' : 'overX_=alongX_;overY_=alongY_;'}
    lieX_=vec2(.02*length(alongX_),0.);lieY_=vec2(0.,.02*length(alongY_));turnX_=turnY_=0.;
    ${
      lies || faces
        ? `if(joinedShift==${-(1 << 30)}){
      int self_=joinedVertex,of_=joinedVertex%3,first_=joinedVertex-of_;
      ${read(0)}${go(1)}${read(1)}${go(2)}${read(2)}
      joinedVertex=self_;joinedLoad();
      vec3 one_=at1_-at0_,two_=at2_-at0_;
      float oo_=dot(one_,one_),tt_=dot(two_,two_),ot_=dot(one_,two_),flat_=oo_*tt_-ot_*ot_;
      // Three in a row say nothing of what lies across.
      if(flat_>.01*oo_*tt_){${along('X')}${along('Y')}}
    }`
        : ''
    }
  }`
}
/** Where a bracket that begins before `at` ends. */
function endOf(text: string, at: number) {
  let deep = 1
  for (; deep && at < text.length; at++) deep += text[at] === '(' ? 1 : text[at] === ')' ? -1 : 0
  return at
}
const normals = /[nN]ormal\b|\bout_\b|^\s*n\s*$/
/** Writes down what `dFdx` and the size at which a picture is read come to at a corner. */
function stepping(text: string, first: string) {
  const plane = new Set(
    [...(text + first).matchAll(/\buniform\s+(?:\w+p\s+)?sampler2D\s+([^;]+);/g)].flatMap(([, l]) =>
      parted(l).map(plain),
    ),
  )
  const scaled = (e: string, way: 'X' | 'Y') =>
    e.replace(/\bv(\w*)Uv\b/g, (all, name: string) => {
      const turn = name.charAt(0).toLowerCase() + name.slice(1) + 'Transform'
      const by = RegExp(`\\b${turn}\\b`).test(first) ? `mat2(${turn})*` : ''
      return `(${all}+${by}lie${way}_)`
    })
  const change = (part: string): string => {
    let out = '',
      at = 0
    for (const m of part.matchAll(/\b(dFdx|dFdy|fwidth|texture)\s*\(/g)) {
      if (m.index < at) continue
      const from = m.index + m[0].length,
        to = endOf(part, from),
        inside = part.slice(from, to - 1)
      out += part.slice(at, m.index)
      at = to
      if (m[1] === 'texture') {
        const [name, where, bias] = parted(inside)
        if (!plane.has(name)) {
          out += m[0] + change(inside) + ')'
          continue
        }
        const e = change(where)
        let x: string, y: string
        if (/\bv\w*Uv\b/.test(where)) {
          x = `(${scaled(e, 'X')})-(${e})`
          y = `(${scaled(e, 'Y')})-(${e})`
        } else {
          // Laid on by the metre, times what stands there as a plain number.
          const by = [...where.matchAll(/\*\s*(?:vec2\(\s*)?([\d.]+)(?:\s*,\s*([\d.]+)\s*\))?/g)]
            .map(([, a, b]) => Math.sqrt(+a * +(b ?? a)))
            .reduce((a, b) => a * b, 1)
          x = `vec2(wide_*${by.toFixed(5)},0.)`
          y = `vec2(0.,wide_*${by.toFixed(5)})`
        }
        const more = bias ? `*exp2(${change(bias)})` : ''
        out += `textureGrad(${name},${e},(${x})${more},(${y})${more})`
      } else if (m[1] === 'fwidth') out += `(abs(${stepOf(inside, 'X')})+abs(${stepOf(inside, 'Y')}))`
      else {
        // Only how long it is, or also which way it goes.
        const sized = /\blength\s*\(\s*vec2\s*\(\s*(?:dFdx\s*\([^()]*\)\s*,\s*)?$/.test(
          part.slice(0, m.index),
        )
        out += `(${stepOf(inside, m[1] === 'dFdx' ? 'X' : 'Y', sized)})`
      }
    }
    return out + part.slice(at)
  }
  const stepOf = (inside: string, way: 'X' | 'Y', sized = true) => {
    const back = inside.trim().startsWith('-') ? '-' : ''
    const e = change(inside)
    if (/\bvViewPosition\b/.test(inside)) return `step${way}_(${e},${back ? '' : '-'}along${way}_)`
    if (/\b(eye_pos|surf_pos)\b/.test(inside)) return `step${way}_(${e},along${way}_)`
    if (normals.test(inside)) return `(turn${way}_+level_(${e}))`
    if (/\bv\w*Uv\b/.test(inside)) return `(${scaled(e, way)})-(${e})`
    return `${sized ? 'step' : 'tilt'}${way}_(${e},over${way}_)`
  }
  // By the kind of what is asked for. A single number may be anything, and changes as a metre does. Whoever
  // tilts a surface by it has the height of a grain or a crease, and would take that for a slope everywhere.
  // No corner knows whether it goes up or down from there, so it stays level.
  const kinds = (way: 'X' | 'Y') => {
    const flat = way === 'X' ? 'vec2(length(by),0.)' : 'vec2(0.,length(by))'
    return `float step${way}_(float v,vec3 by){return .7*length(by);}vec2 step${way}_(vec2 v,vec3 by){return ${flat};}vec3 step${way}_(vec3 v,vec3 by){return by;}vec4 step${way}_(vec4 v,vec3 by){return vec4(0.);}\nfloat tilt${way}_(float v,vec3 by){return 0.;}vec2 tilt${way}_(vec2 v,vec3 by){return ${flat};}vec3 tilt${way}_(vec3 v,vec3 by){return by;}vec4 tilt${way}_(vec4 v,vec3 by){return vec4(0.);}\n`
  }
  return kinds('X') + kinds('Y') + change(text)
}
