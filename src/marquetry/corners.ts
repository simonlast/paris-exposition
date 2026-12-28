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
 * Both stages after `preprocess` as parts of one program, with the names of what the first handed on
 * and what the second lays down. Gives nothing for a finish that leaves dots out.
 */
function together(vertex: string, fragment: string) {
  if (/\bdiscard\b|\bgl_FragDepth\b/.test(fragment)) return
  // What the first stage hands on, it now keeps.
  const handed = new Map<string, { type: string; whole: string; flat: boolean }>()
  const first = outside(vertex, (part) =>
    part.replace(passes('out'), (all, type, list) => {
      for (const whole of parted(list))
        handed.set(plain(whole), { type, whole, flat: /\bflat\b/.test(all) })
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
  const differ = new Set<string>()
  second = second.replace(/\bstruct\s+(\w+)\s*\{([^}]*)\}\s*;/g, (all, n, body) => {
    if (!kinds.has(n)) return all
    if (kinds.get(n) === body.replace(/\s+/g, '')) return ''
    differ.add(n)
    return all
  })
  const blocks = new Set([...first.matchAll(/\)\s*uniform\s+(\w+)\s*\{/g)].map(([, n]) => n))
  second = second.replace(/\blayout\s*\([^)]*\)\s*uniform\s+(\w+)\s*\{[^}]*\}[^;]*;/g, (all, n) =>
    blocks.has(n) ? '' : all,
  )
  for (const n of differ) second = second.replace(RegExp(`\\b${n}\\b`, 'g'), n + '_dot')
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
  for (const name of own)
    if (taken.has(name) && !numbers.has(name)) {
      const all = RegExp(`(?<!\\.\\s*)\\b${name}\\b`, 'g')
      // The parts of a kind keep their names, as whoever reads them says those.
      second = second
        .split(/(\bstruct\s+\w+\s*\{[^}]*\})/)
        .map((part, i) => (i % 2 ? part : part.replace(all, name + '_dot')))
        .join('')
    }
  return { first, second, outs, handed, numbers }
}
/** Has a text call its main by another name. */
const called = (text: string, name: string) =>
  text.replace(/\bvoid\s+main(?:_dot)?\s*\(\s*(?:void)?\s*\)/, `void ${name}()`)

/** The finish as two stages, of which the first does all the work. */
export function atCorners(vertex: string, fragment: string): [string, string] | undefined {
  const parts = together(vertex, fragment)
  if (!parts) return
  const { first, outs, handed, numbers } = parts
  let { second } = parts
  second = second
    .replace(/\bgl_FragCoord\b/g, 'dotAt_')
    .replace(/\bgl_FrontFacing\b/g, 'front_')
    .replace(/\b(?:dFdx|dFdy)\s*\(/g, 'level_(')
    .replace(/\bfwidth\s*\(/g, 'broad_(')
    .replace(/\btexture\s*\(/g, 'whole_(')
  second = steady(second)
  const helpers =
    ['float', 'vec2', 'vec3', 'vec4']
      .map((t) => `${t} level_(${t} v){return ${t}(0.);}${t} broad_(${t} v){return ${t}(1e4);}`)
      .join('\n') + '\nvec4 dotAt_;bool front_;\n'
  const sees = handed.has('vNormal') && handed.has('vViewPosition')
  // How wide a dot is where the corner stands is known all the same.
  if (handed.has('vViewPosition') && numbers.has('projectionMatrix'))
    second = second.replace(
      /\bbroad_\(\s*-?\s*vViewPosition\s*\)/g,
      '(vec3(1.2,1.2,0.)*abs(vViewPosition.z)*dotView.w/projectionMatrix[1][1])',
    )
  const view =
    /\bdotAt_\b|\bdotView\b/.test(second) &&
    !numbers.has('dotView') &&
    !/\buniform\s+vec4\s+dotView\b/.test(second)
  second = called(second, 'dot_main')
  return [
    `${called(first, 'corner_main')}
${view ? 'uniform vec4 dotView;' : ''}
${helpers}
${second}
${outs.map(({ name }) => `out vec4 ${name}_laid;`).join('\n')}
void main(){
  corner_main();
  vec3 place_=gl_Position.xyz/gl_Position.w;
  ${/\bdotAt_\b/.test(second) ? 'dotAt_=vec4((place_.xy+1.)/dotView.zw+dotView.xy,.5*place_.z+.5,1./gl_Position.w);' : ''}
  front_=${sees ? 'dot(vNormal,vViewPosition)>=0.' : 'true'};
  dot_main();
  ${outs.map(({ name }) => `${name}_laid=${name};`).join('')}
}`,
    `${outs.map(({ name, at }) => `in vec4 ${name}_laid;\nlayout(location=${at}) out vec4 ${name};`).join('\n')}
void main(){${outs.map(({ name }) => `${name}=${name}_laid;`).join('')}}`,
  ]
}
/**
 * The finish as a single stage for dots, which works out by itself what the three corners of its
 * triangle hand on, and what lies between them at the dot (once.ts). `find` says where the dot lies (`find_`),
 * puts its corners in `corners_`, and tells how far the next dot is (`next_`).
 */
export function atOnce(vertex: string, fragment: string, find: string): string | undefined {
  const parts = together(vertex, fragment)
  if (!parts) return
  const { handed, outs } = parts
  // The first stage knows no neighbours, so it reads its pictures at their finest step.
  const first = called(steady(parts.first.replace(/\btexture\s*\(/g, 'whole_(')), 'corner_main')
    .replace(/\bgl_Position\b/g, 'place_')
    .replace(/\bgl_VertexID\b/g, 'corner_')
    .replace(/\bgl_(?:InstanceID|DrawID)\b/g, '0')
    .replace(/\bgl_PointSize\b/g, 'wide_')
  // How something changes from dot to dot is asked of the triangle itself where that can be, as the
  // neighbour may lie on another one. A flat facet would take a wrong turn there.
  const slopes = new Set<string>()
  const second = called(parts.second, 'dot_main')
    .replace(/\bgl_FragCoord\b/g, 'dotAt_')
    .replace(/\bgl_FrontFacing\b/g, 'front_')
    .replace(/\bdFd([xy])\s*\(\s*(-?)\s*(\w+)\s*\)/g, (all, way: string, sign: string, name: string) => {
      const one = handed.get(name)
      if (!one || one.flat || one.whole.includes('[')) return all
      slopes.add(name)
      return `(${sign}${name}_d${way})`
    })
  // Lists go one by one.
  const all = [...handed]
    .filter(([name]) => slopes.has(name) || RegExp(`\\b${name}\\b`).test(second))
    .flatMap(([name, { type, whole, flat }]) =>
      Array.from({ length: +(whole.match(/\[\s*(\d+)\s*\]/)?.[1] ?? 0) || 1 }, (_, i) => ({
        type,
        flat,
        from: whole.includes('[') ? `${name}[${i}]` : name,
        to: `${name}_${i}_at`,
      })),
    )
  const kept = [0, 1, 2].map((k) =>
    all.map(({ type, flat, from, to }) => (flat && k ? '' : `${type} ${to}${k}=${from};`)).join(''),
  )
  const sloped = all.filter(({ from }) => slopes.has(from))
  // Where a dot is only touched, its middle may lie outside of the triangle.
  const within = /^\s*#pragma centroid\b/m.test(vertex + '\n' + fragment)
  return `layout(constant_id=9) const bool backs_=false;
vec4 place_,dotAt_;bool front_;int corner_;float wide_;uvec3 corners_;
${sloped.map(({ type, from }) => `${type} ${from}_dx,${from}_dy;`).join('')}
${first}
${second}
${find}
${outs.map(({ name, at }) => `layout(location=${at}) out vec4 ${name}_laid;`).join('\n')}
float across_(vec2 a,vec2 b){return a.x*b.y-a.y*b.x;}
// Seen from the dot, as numbers that are large everywhere would leave little of a small triangle.
vec3 share_(vec2 at,vec4 a,vec4 b,vec4 c){
  vec2 p=a.xy-at*a.w,q=b.xy-at*b.w,r=c.xy-at*c.w;
  return vec3(across_(q,r),across_(r,p),across_(p,q));
}
float sealed_(float v){return uintBitsToFloat(floatBitsToUint(v)^nought_());}
vec3 sharing_(vec3 part){
  float sum=part.x+part.y+part.z;
  return sum==0.?vec3(1.,0.,0.):part/sum;
}
void main(){
  vec2 at_=find_();
  corner_=int(corners_.x);corner_main();vec4 a_=place_;${kept[0]}
  corner_=int(corners_.y);corner_main();vec4 b_=place_;${kept[1]}
  corner_=int(corners_.z);corner_main();vec4 c_=place_;${kept[2]}
  vec3 part_=share_(at_,a_,b_,c_);
  front_=dot(part_,vec3(a_.w,b_.w,c_.w))>=0.;if(backs_)front_=!front_;
  vec3 its_=sharing_(part_);
  ${within ? 'its_=max(its_,vec3(0.));its_/=its_.x+its_.y+its_.z;' : ''}
  vec4 mean_=a_*its_.x+b_*its_.y+c_*its_.z;
  dotAt_=vec4(gl_FragCoord.xy,.5*mean_.z/mean_.w+.5,1./mean_.w);
  ${all.map(({ type, flat, from, to }) => `${from}=${sealed(type, flat ? `${to}0` : `${to}0+(${to}1-${to}0)*its_.y+(${to}2-${to}0)*its_.z`)};`).join('\n  ')}
  ${
    sloped.length
      ? `vec2 step_=next_();
  vec3 right_=sharing_(share_(at_+vec2(step_.x,0.),a_,b_,c_))-its_,up_=sharing_(share_(at_+vec2(0.,step_.y),a_,b_,c_))-its_;`
      : ''
  }
  ${sloped
    .flatMap(({ from, to }) =>
      [
        ['x', 'right_'],
        ['y', 'up_'],
      ].map(([way, by]) => `${from}_d${way}=${to}0*${by}.x+${to}1*${by}.y+${to}2*${by}.z;`),
    )
    .join('')}
  dot_main();
  ${outs.map(({ name }) => `${name}_laid=${name};`).join('')}
}`
}
/**
 * Something handed on, as bits that nobody can see through. Between two stages a value is rounded
 * once. Within one, a card may draw what made it and what is made of it together, and round
 * elsewhere: `n/255.` and then `*63.` becomes one product. A finish that takes its chances from such
 * a number, as each house does for its roof and its curtains, would then take others.
 */
function sealed(type: string, value: string) {
  const size = type.match(/^(?:highp |mediump |lowp )?(?:float|vec([234]))$/)
  if (!size) return value
  if (!size[1]) return `sealed_(${value})`
  return `uintBitsToFloat(floatBitsToUint(${value})^uvec${size[1]}(nought_()))`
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
