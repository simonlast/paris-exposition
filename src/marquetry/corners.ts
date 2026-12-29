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

/** Both stages after `preprocess`. Gives nothing for a finish that leaves dots out. */
export function atCorners(vertex: string, fragment: string): [string, string] | undefined {
  if (/\bdiscard\b|\bgl_FragDepth\b/.test(fragment)) return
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
  for (const name of own)
    if (taken.has(name) && !numbers.has(name))
      second = second.replace(RegExp(`(?<!\\.\\s*)\\b${name}\\b`, 'g'), name + '_dot')
  second = second
    .replace(/\bgl_FragCoord\b/g, 'dotAt_')
    .replace(/\bgl_FrontFacing\b/g, 'front_')
    .replace(/\b(?:dFdx|dFdy)\s*\(/g, 'level_(')
    .replace(/\bfwidth\s*\(/g, 'broad_(')
    // A corner has no size of a dot, so nothing to add to it.
    .replace(/,\s*dotGrain\s*\.\s*y\s*\)/g, ')')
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
  first = first.replace(/\bvoid\s+main\s*\(\s*(?:void)?\s*\)/, 'void corner_main()')
  second = second.replace(/\bvoid\s+main(?:_dot)?\s*\(\s*(?:void)?\s*\)/, 'void dot_main()')
  return [
    `${first}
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
