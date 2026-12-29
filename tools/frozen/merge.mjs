// Joins several painting programs (WGSL as naga writes it) into one that asks a number which of them it is.
// The finishes stand beside each other, the light of the last program follows once for all. For timing: what it paints
// has no meaning yet, but every part is used.
export const splitFns = (code) => { const out = new Map(); for (const m of code.matchAll(/^fn (\w+)/gm)) out.set(m[1], code.slice(m.index, code.indexOf('\n}', m.index) + 2)); return out }
const prune = (code) => {
  for (let gone = true; gone; ) { gone = false; for (const [n, body] of splitFns(code)) if (n !== 'main' && code.split(n + '(').length === 2) { code = code.replace(body, () => ''); gone = true } }
  // Lists, numbers and pictures that nobody asks for any more.
  return code.replace(/^const (\w+) = [^;]*;\n/gm, (all, n) => (code.split(new RegExp(`\\b${n}\\b`)).length > 2 ? all : ''))
}
export { prune }
export function merge(heads, light, constants = [], room = 99) {
  const shared = new Map(), pieces = [], calls = [], fields = []
  let most = 0
  const all = [...heads, light]
  all.forEach((code, i) => {
    const tag = '_k' + i, own = constants[i] ?? {}
    code = prune(code).replace(/^diagnostic[^\n]*\n/gm, '')
    code = code.replace(/@id\((\d+)\)\s*override (\w+)\s*:\s*(\w+)\s*=\s*([^;]+);/g, (_, id, n, t, v) => `const ${n}: ${t} = ${id in own ? (t === 'bool' ? !!own[id] : t === 'f32' ? own[id] + (Number.isInteger(own[id]) ? '.0f' : 'f') : own[id]) : v};`)
    const names = new Set()
    for (const re of [/^const (\w+)/gm, /^struct (\w+)/gm, /^var<private> (\w+)/gm, /^fn (\w+)/gm]) for (const m of code.matchAll(re)) names.add(m[1])
    const uniforms = []
    code = code.replace(/@group\((\d+)\)\s*@binding\((\d+)\)\s*var(<[^>]+>)?\s*(\w+)\s*:\s*([^;]+);\n?/g, (_, g, b, space, n, type) => {
      if (space) { uniforms.push([n, type]); return '' }
      if (code.split(new RegExp(`\\b${n}\\b`)).length < 3) return ''
      const key = n + '|' + type
      if (/^sampler$/.test(type)) { if (!shared.has('sampler')) shared.set('sampler', ['all_s', type]); uniforms.push([n, null, 'all_s']); return '' }
      // A card with little room, for trials without a Mac: the same picture stands for several.
      const like = shared.size >= room && [...shared.values()].find(([, t]) => t === type)
      if (!shared.has(key) && like) { uniforms.push([n, null, like[0]]); return '' }
      if (!shared.has(key)) shared.set(key, [`t${shared.size}_${n}`, type])
      uniforms.push([n, null, shared.get(key)[0]])
      return ''
    })
    for (const [n, type, to] of uniforms) {
      if (to) code = code.replace(new RegExp(`(?<!\\.)\\b${n}\\b`, 'g'), to)
      else { fields.push([n + tag, type + tag]); code = code.replace(new RegExp(`(?<!\\.)\\b${n}\\b(?!:)`, 'g'), `every.${n}${tag}`) }
    }
    code = code.replace(/(?<!\.)\b[A-Za-z_]\w*\b/g, (n) => (names.has(n) ? n + tag : n))
    const m = /@fragment\s*\nfn (main\w*)\(([^]*?)\) -> @location\(0\) vec4<f32> \{/.exec(code)
    if (!m) throw Error('main')
    const args = [...m[2].matchAll(/@(builtin|location)\((\w+)\)\s*(?:@interpolate\(([^)]*)\)\s*)?(\w+)\s*:\s*([\w<>]+)/g)].map(([, kind, at, , , type]) => {
      if (kind === 'builtin') return at === 'position' ? 'i.p' : 'i.f'
      most = Math.max(most, +at)
      return { f32: `i.v${at}.x`, 'vec2<f32>': `i.v${at}.xy`, 'vec3<f32>': `i.v${at}.xyz`, 'vec4<f32>': `i.v${at}`, i32: `i32(i.v${at}.x)`, u32: `u32(i.v${at}.x)` }[type] ?? `${type}(i.v${at}.x)`
    })
    pieces.push(code.replace(m[0], () => m[0].replace('@fragment', '').replaceAll(/@\w+\([^)]*\)\s*/g, '')))
    calls.push(`${m[1]}(${args.join(', ')})`)
  })
  const ins = Array.from({ length: most + 1 }, (_, l) => `  @location(${l}) v${l}: vec4<f32>,`).join('\n')
  let b = 1
  const pictures = [...shared.values()].map(([n, t]) => `@group(0) @binding(${b++}) var ${n}: ${t};`).join('\n')
  const n = heads.length
  return {
    pictures: shared.size, varyings: most + 1,
    code: `diagnostic(off,derivative_uniformity);
struct Every { which: vec4<i32>,\n${fields.map(([a, t]) => `  @align(16) ${a}: ${t},`).join('\n')}\n}
@group(0) @binding(0) var<uniform> every: Every;
${pictures}
${pieces.join('\n')}
struct In { @builtin(position) p: vec4<f32>, @builtin(front_facing) f: bool,\n${ins}\n}
@fragment
fn painted(i: In) -> @location(0) vec4<f32> {
  var o = vec4<f32>();
  switch every.which.x {
${calls.slice(0, n).map((c, k) => `    case ${k}: { o = ${c}; }`).join('\n')}
    default: {}
  }
  return o * ${calls[n]};
}
struct Out { @builtin(position) p: vec4<f32>,\n${ins}\n}
@vertex
fn placed(@builtin(vertex_index) k: u32) -> Out {
  var o: Out;
  let x = vec4<f32>(f32(k & 1u) * 4f - 1f, f32(k >> 1u) * 4f - 1f, .5f, 1f);
  o.p = x;
${Array.from({ length: most + 1 }, (_, l) => `  o.v${l} = x * ${l + 1}f;`).join('\n')}
  return o;
}
`,
  }
}
