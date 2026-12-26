// Finishes that differ in a few lines, made into one shader. Chrome on a Mac keeps
// 96 pipelines and drops the rest, so a view with more shaders builds some of them
// again every frame, and each one takes about 46 ms to build when a scene opens
// (ENGINE.md, "Graphics pipelines"). Builders write their finishes as before. Here
// the texts are laid beside each other, statement by statement. What all say is
// said once, and what only some say stands behind a switch.
import * as T from 'three'
import { toneOfFour } from './sheet.ts'
import { once } from './told.ts'

export type Code = { vertexShader: string; fragmentShader: string }
export type Names = ReadonlyMap<string, string>
type Told = { flags: Names; unset: ReadonlySet<string> }

const include = /^[ \t]*#include +<([\w./]+)>/gm
const chunks = T.ShaderChunk as Record<string, string>
export const whole = (text: string): string => text.replace(include, (_all, name) => whole(chunks[name]))

// Whether a condition holds, as far as the names that are known can tell. What
// cannot be told yet comes back as text.
export function judge(condition: string, told: Told): boolean | string {
  const words =
    condition.match(/defined\s*\(\s*\w+\s*\)|defined\s+\w+|&&|\|\||!(?!=)|[()]|[^\s()&|!]+|!=/g) ?? []
  let at = 0
  const any = (): boolean | string => {
    const parts = [each()]
    while (words[at] === '||') (at++, parts.push(each()))
    if (parts.includes(true)) return true
    const left = parts.filter((part) => part !== false)
    return left.length > 1 ? `( ${left.join(' || ')} )` : (left[0] ?? false)
  }
  const each = (): boolean | string => {
    const parts = [one()]
    while (words[at] === '&&') (at++, parts.push(one()))
    if (parts.includes(false)) return false
    const left = parts.filter((part) => part !== true)
    return left.length > 1 ? `( ${left.join(' && ')} )` : (left[0] ?? true)
  }
  const one = (): boolean | string => {
    if (words[at] === '!') {
      at++
      const part = one()
      return typeof part === 'string' ? `!${part}` : !part
    }
    if (words[at] === '(') {
      at++
      const part = any()
      at++
      return part
    }
    const name = /^defined\W+(\w+)/.exec(words[at])?.[1]
    if (name) {
      at++
      return told.flags.has(name) ? true : told.unset.has(name) ? false : `defined( ${name} )`
    }
    const from = at
    while (at < words.length && !['&&', '||', ')'].includes(words[at])) at++
    const text = words.slice(from, at).join(' ')
    return text === '1' ? true : text === '0' ? false : text
  }
  return any()
}

// Hundreds of finishes come to a few texts and flags, and a text has a hundred thousand letters.
const cut = new Map<string, readonly string[]>()
/** Cut a text into statements, one an entry, and leave out what is switched off. */
export function statements(text: string, flags: Names, unset: ReadonlySet<string>) {
  const key = JSON.stringify([[...flags], [...unset]]) + text
  let found = cut.get(key)
  if (!found) cut.set(key, (found = cutUp(text, flags, unset)))
  return found
}
function cutUp(text: string, flags: Names, unset: ReadonlySet<string>): string[] {
  const told = { flags: new Map(flags), unset: new Set(unset) }
  const out: string[] = []
  // For each open condition: whether it is decided here, and whether this part counts.
  const open: { kept: boolean; on: boolean; done: boolean }[] = []
  const on = () => open.every((o) => o.on)
  const sure = () => open.every((o) => !o.kept)
  let held = '',
    deep = 0
  const say = () => {
    const line = held
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/ ?\u0001+ ?/g, '\n')
    if (line) out.push(line)
    held = ''
  }
  const plain = whole(text)
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, '')
    .replace(/\\\r?\n/g, ' ')
  // A condition inside a statement stays part of it.
  const put = (line: string) => {
    if (held.trim()) held += `\u0001${line}\u0001`
    else out.push(line)
  }
  for (const line of plain.split('\n')) {
    const [, word, rest = ''] = /^\s*#\s*(\w+)\s*(.*?)\s*$/.exec(line) ?? []
    if (word) {
      if (word === 'if' || word === 'ifdef' || word === 'ifndef') {
        const truth = !on()
          ? false
          : judge(word === 'if' ? rest : `${word === 'ifdef' ? '' : '!'}defined(${rest})`, told)
        if (typeof truth === 'string') {
          open.push({ kept: true, on: true, done: false })
          put('#if ' + truth)
        } else open.push({ kept: false, on: truth, done: truth || !on() })
      } else if (word === 'elif') {
        const top = open[open.length - 1]
        if (top.kept) {
          const truth = judge(rest, told)
          put('#elif ' + (typeof truth === 'string' ? truth : +truth))
        } else if (top.done) top.on = false
        else {
          const truth = judge(rest, told)
          if (typeof truth === 'string') {
            Object.assign(top, { kept: true, on: true })
            put('#if ' + truth)
          } else Object.assign(top, { on: truth, done: truth })
        }
      } else if (word === 'else') {
        const top = open[open.length - 1]
        if (top.kept) put('#else')
        else top.on = !top.done
      } else if (word === 'endif') {
        if (open.pop()!.kept) put('#endif')
      } else if (on()) {
        const [, name, value] = /^(\w+)\s*(.*)$/.exec(rest) ?? []
        // A flag that a finish raises for itself.
        if (word === 'define' && name && !value && sure()) {
          told.flags.set(name, '')
          told.unset.delete(name)
          // The renderer looks for these in the text.
          if (atCorners.test(name)) put(`#define ${name}`)
        } else {
          if (word === 'define') told.unset.delete(name)
          put(`#${word} ${rest}`.trim())
        }
      }
      continue
    }
    if (!on()) continue
    for (const c of line) {
      if (c === '(' || c === '[') deep++
      if (c === ')' || c === ']') deep--
      if (c === '}' && !deep) {
        say()
        held = '}'
        say()
        continue
      }
      // The end of a structure.
      if (c === ';' && !held.trim() && out[out.length - 1] === '}') {
        out[out.length - 1] = '};'
        continue
      }
      held += c
      if (!deep && (c === ';' || c === '{')) say()
    }
    held += ' '
  }
  say()
  // Names that stand for a value of this finish alone.
  const values = [...flags].filter(([, value]) => value)
  if (!values.length) return out
  const known = new Map(values)
  return out.map((line) => line.replace(/[A-Za-z_]\w*/g, (name) => known.get(name) ?? name))
}

// A statement and the finishes that have it, one bit each. A block goes with the
// statement it belongs to.
type Line = { text: string; who: number }
// What stands at the top of a shader. A function has the lines of its body.
type Top = Line & { body?: Line[] }
export type Blend = { tops: Top[]; count: number }

const depth = (line: string) =>
  line.startsWith('#') ? 0 : (line.match(/\{/g)?.length ?? 0) - (line.match(/\}/g)?.length ?? 0)

// Put each block, and each condition that is still open, into one entry.
function blocks(lines: readonly string[]) {
  const out: string[] = []
  let deep = 0,
    begin = 0
  lines.forEach((line, i) => {
    if (!deep) begin = i
    deep += line.startsWith('#if') ? 1 : line === '#endif' ? -1 : depth(line)
    if (deep) return
    const text = lines.slice(begin, i + 1).join('\n')
    if (/^else\b/.test(text)) out[out.length - 1] += '\n' + text
    // A loop that three.js writes out stands between two marks.
    else if (
      /^#pragma unroll_loop_end/.test(text) ||
      (/^#pragma unroll_loop_start/.test(out[out.length - 1]) && !/_end$/.test(out[out.length - 1]))
    )
      out[out.length - 1] += '\n' + text
    else out.push(text)
  })
  if (deep) throw Error('A block without an end')
  return out
}

/** The first of the finishes that are to share a shader. */
export function blendOf(lines: readonly string[]): Blend {
  const tops = blocks(lines).map((text): Top => {
    const end = text.indexOf('{')
    if (text.startsWith('#') || end < 0 || !/\)\s*$/.test(text.slice(0, end)) || !text.endsWith('\n}'))
      return { text, who: 1 }
    const inside = text.slice(end + 1, -2).trim()
    return {
      text: text.slice(0, end + 1),
      who: 1,
      body: blocks(inside ? inside.split('\n') : []).map((text) => ({ text, who: 1 })),
    }
  })
  return { tops, count: 1 }
}

// The shortest way from one list to the other (Myers, 1986), or nothing if they
// are too far apart.
function path(a: Line[], b: string[], most: number) {
  const n = a.length,
    m = b.length
  const reach = new Int32Array(2 * most + 3)
  const trace: Int32Array[] = []
  for (let d = 0; d <= most; d++) {
    trace.push(reach.slice())
    for (let k = -d; k <= d; k += 2) {
      const i = k + most + 1
      let x = k === -d || (k !== d && reach[i - 1] < reach[i + 1]) ? reach[i + 1] : reach[i - 1] + 1
      while (x < n && x - k < m && a[x].text === b[x - k]) x++
      reach[i] = x
      if (x >= n && x - k >= m) return { trace, d }
    }
  }
}
function beside(lines: Line[], more: string[], own: number, most: number) {
  const found = path(lines, more, most)
  if (!found) return
  const back: Line[] = []
  let x = lines.length,
    y = more.length
  for (let { d } = found; ; d--) {
    const reach = found.trace[d]
    const k = x - y,
      i = k + most + 1
    const down = d > 0 && (k === -d || (k !== d && reach[i - 1] < reach[i + 1]))
    const from = d === 0 ? 0 : down ? reach[i + 1] : reach[i - 1]
    while (x > from + (down || !d ? 0 : 1) && y > 0) {
      back.push({ text: lines[x - 1].text, who: lines[x - 1].who | own })
      x--
      y--
    }
    if (!d) break
    if (down) back.push({ text: more[--y], who: own })
    else back.push(lines[--x])
  }
  return back.reverse()
}

// The names that a declaration gives a meaning.
const said = (text: string) => {
  const name = /^#define (\w+)/.exec(text)?.[1] ?? /^struct (\w+)/.exec(text)?.[1]
  if (name) return [name]
  // Either way of a condition that is still open.
  if (text.startsWith('#if')) return [...text.matchAll(/^#define (\w+)/gm)].map(([, name]) => name)
  if (/^(?:precision\b|#)/.test(text)) return []
  return parts(text.replace(/;$/, '')).map((part, i) =>
    i ? /^\w+/.exec(part)![0] : (declared.exec(part)?.[1] ?? part),
  )
}

/**
 * Lay one more finish beside those already joined, or nothing if more than so many
 * statements differ or a name means two things.
 */
export function add({ tops, count }: Blend, more: readonly string[], most: number): Blend | undefined {
  const own = 1 << count
  const out = tops.map((top) => ({ ...top }))
  const at = new Map(out.map((top) => [top.text, top]))
  const names = new Set(out.filter(({ body }) => !body).flatMap(({ text }) => said(text)))
  let last = -1
  for (const top of blendOf(more).tops) {
    const like = at.get(top.text)
    if (like) {
      like.who |= own
      last = Math.max(last, out.indexOf(like))
      if (!top.body) continue
      const body = beside(
        like.body!,
        top.body.map(({ text }) => text),
        own,
        most,
      )
      if (!body) return
      like.body = body
      continue
    }
    if (!top.body && said(top.text).some((name) => names.has(name))) return
    const fresh = { ...top, who: own, body: top.body?.map(({ text }) => ({ text, who: own })) }
    // After whatever it may need.
    out.splice(++last, 0, fresh)
    if (--most < 0) return
  }
  return { tops: out, count: count + 1 }
}

const typed =
  /^(const )?((?:highp|mediump|lowp) )?((?:[biu]?vec[234]|mat[234](?:x[234])?|float|int|uint|bool|[A-Z]\w*)) (\w+) ?(\[|=|,|;)/
const declared =
  /^(?:(?:flat|centroid|smooth|uniform|varying|attribute|in|out|const|highp|mediump|lowp) )*[A-Za-z]\w* (\w+)/
// Split at the commas that no bracket holds.
function parts(text: string) {
  const list: string[] = []
  let deep = 0,
    held = ''
  for (const c of text) {
    if ('([{'.includes(c)) deep++
    if (')]}'.includes(c)) deep--
    if (c === ',' && !deep) {
      list.push(held.trim())
      held = ''
    } else held += c
  }
  return [...list, held.trim()]
}
const uses = (text: string, name: string) => new RegExp(`\\b${name}\\b`).test(text)

const free =
  /^(?:(?:flat|centroid|smooth|uniform|varying|attribute|highp|mediump|lowp) )+(?:float|u?int|bool|[biu]?vec[234]|mat[234]|[iu]?sampler\w+) \w+ ?;$/
/** One text for all, with switches on `joinedKind`, or nothing where that is not possible. */
export function write({ tops }: Blend): string | undefined {
  const out = ['uniform highp int joinedKind;']
  const outside = new Set(tops.flatMap(({ text, body }) => (body ? [] : said(text))))
  // A part that all have may read what only stands further down for one of them. So what
  // needs nothing before it goes first.
  const first = tops.filter(({ text }) => free.test(text))
  out.push(...first.map(({ text }) => text))
  for (const { text, who, body } of tops) {
    if (free.test(text)) continue
    out.push(text)
    if (!body) continue
    const inside = switched(body, who, outside)
    if (!inside) return
    out.push(...inside, '}')
  }
  return out.join('\n')
}
/** `outside`: what the shader calls by a name at its top. */
function switched(from: Line[], all: number, outside: ReadonlySet<string>) {
  const lines = [...from]
  const out: string[] = []
  // WebGPU refuses a function that only answers behind switches. Whoever comes to the last
  // statement needs it, so it can go without one.
  const answers = lines.some(({ text }) => /^return\b(?! ?;)/m.test(text))
  if (answers && lines.at(-1)?.who !== all && !/^return\b(?! ?;)/m.test(lines.at(-1)!.text)) return
  // Variables that are declared ahead of a switch, for what follows it.
  let ahead = new Map<string, string>()
  run: for (let i = 0; i < lines.length;) {
    const { who: some } = lines[i]
    if (some === all) {
      out.push(lines[i++].text)
      continue
    }
    let end = i
    while (end < lines.length && lines[end].who === some) end++
    const later = lines.slice(end).filter((line) => line.who & some)
    const first: string[] = [],
      before = new Map(ahead)
    let anew = false
    /** A statement as it stands behind the switch, or nothing if that is not possible. */
    const behind = (text: string): string[] | undefined => {
      const [start, , fine = '', type, , next] = typed.exec(text) ?? []
      if (!start) return [text]
      const pieces = parts(text.slice(text.indexOf(type) + type.length + 1, -1))
      const names = pieces.map((piece) => /^\w+/.exec(piece)![0])
      if (!names.some((name) => later.some((line) => uses(line.text, name)))) return [text]
      if (next === '[' || text.includes('\n')) return
      for (const name of names) {
        const known = ahead.get(name)
        if ((known && known !== type) || outside.has(name)) {
          // Another finish may have something else by that name. If only these use it, it gets a new one.
          if (later.some((line) => line.who & ~some && uses(line.text, name))) return
          const own = new Map([[name, name + '_' + i]])
          for (let k = i; k < lines.length; k++)
            if (lines[k].who & some && !(lines[k].who & ~some))
              lines[k] = { ...lines[k], text: renamed([lines[k].text], own)[0] }
          anew = true
          return
        }
        if (!known) first.push(`${fine}${type} ${name};`)
        ahead.set(name, type)
      }
      return pieces.filter((piece) => piece.includes('=')).map((piece) => piece + ';')
    }
    const body: string[] = []
    for (const { text } of lines.slice(i, end)) {
      // What a condition declares is seen after it, but not what a block inside it does.
      let deep = 0
      for (const line of text.startsWith('#if') ? text.split('\n') : [text]) {
        const found = deep || line.startsWith('#') ? [line] : behind(line)
        if (anew) {
          ahead = before
          continue run
        }
        if (!found) return
        body.push(...found)
        if (text !== line) deep += depth(line)
      }
    }
    const asks =
      answers && end === lines.length ? '{' : `if ( ( ( ${some} >> joinedKind ) & 1 ) == 1 ) {`
    out.push(...first, asks, ...body, '}')
    i = end
  }
  return out
}

export const maps = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'bumpMap',
  'aoMap',
  'emissiveMap',
] as const
type Slot = (typeof maps)[number]
// What three.js raises for finishes that are not joined, or not for these.
const never =
  'PHYSICAL FLIP_SIDED FLAT_SHADED DITHERING PREMULTIPLIED_ALPHA ALPHA_TO_COVERAGE USE_LIGHTMAP USE_ALPHAMAP USE_ALPHATEST USE_ALPHAHASH USE_DISPLACEMENTMAP USE_TANGENT USE_BATCHING USE_BATCHING_COLOR USE_INSTANCING_MORPH USE_SKINNING USE_MORPHTARGETS USE_MORPHNORMALS USE_MORPHCOLORS USE_CLEARCOAT USE_CLEARCOATMAP USE_CLEARCOAT_NORMALMAP USE_CLEARCOAT_ROUGHNESSMAP USE_SHEEN USE_SHEEN_COLORMAP USE_SHEEN_ROUGHNESSMAP USE_IRIDESCENCE USE_IRIDESCENCEMAP USE_IRIDESCENCE_THICKNESSMAP USE_ANISOTROPY USE_ANISOTROPYMAP USE_TRANSMISSION USE_TRANSMISSIONMAP USE_THICKNESSMAP USE_DISPERSION USE_SPECULARMAP USE_SPECULAR_COLORMAP USE_SPECULAR_INTENSITYMAP USE_LOGARITHMIC_DEPTH_BUFFER USE_CLIP_DISTANCE'.split(
    ' ',
  )
// Names that are declared together would keep apart what is the same, so each gets a line.
const oneEach = (lines: readonly string[]) =>
  lines.flatMap((line) => {
    if (!/^(?:\w+ )*(?:uniform|varying) [\w ,[\]]*,[\w ,[\]]*;$/.test(line)) return [line]
    const [first, ...more] = parts(line.slice(0, -1))
    const start = first.slice(0, first.lastIndexOf(' ', first.search(/ ?(\[.*)?$/) - 1))
    return [first, ...more.map((name) => `${start} ${name}`)].map((text) => text + ';')
  })
const channel = (map: T.Texture) => (map.channel ? 'uv' + map.channel : 'uv')

/** The layout of a shape that is drawn by itself, such as a pane of glass. */
export const loose = 'loose'
// Such shapes may be copied or not and have tones or none, so their shader names all of it.
const ofLoose = `attribute vec4 color;
#ifndef USE_INSTANCING
attribute mat4 instanceMatrix;
#endif
#ifndef USE_INSTANCING_COLOR
attribute vec3 instanceColor;
#endif
`

/** A finish as it is drawn: the material, the shape and what the drawing adds. */
export type Drawn = {
  material: T.MeshStandardMaterial
  geometry: T.BufferGeometry
  /** The numbers of each vertex as the card gets them, if it is the card that takes them apart. */
  layout: string
  copied: boolean
  colour: boolean
  /** Whatever else must be the same to share a shader. */
  apart: string
}
/** What a finish needs to know to be drawn with the shader of several. */
export type Shared = Code & {
  id: number
  kind: number
  /** The maps that any of them carries. */
  maps: ReadonlySet<Slot>
  /** What the others tell their part of the shader. */
  uniforms: Record<string, T.IUniform>
  /** The names of this finish that are called otherwise in the shader of several. */
  called: [own: string, there: string][]
}
type Read = {
  /** Its texts, and which names hold in each. */
  texts: Code
  flags: { v: Names; f: Names }
  unset: Set<string>
  uniforms: Record<string, T.IUniform>
  apart: string
  /** It looks its corners up in a sheet. */
  looksUp: boolean
  /** It is drawn by itself, from corners as three.js knows them. */
  loose: boolean
}

const drops = (lines: readonly string[]) =>
  lines.filter((line) => /\bdiscard\b|gl_FragDepth/.test(line)).length
function read(
  { material: m, geometry, layout, copied, colour, apart }: Drawn,
  renderer: T.WebGLRenderer,
) {
  const flags = new Map<string, string>(),
    unset = new Set(never)
  const tell = (name: string, on: boolean, value = '') =>
    void (on ? flags.set(name, value) : unset.add(name))
  for (const slot of maps) {
    const map = m[slot]
    const name = slot.toUpperCase()
    tell('USE_' + name, !!map)
    if (map) flags.set(name + '_UV', channel(map))
  }
  const object = m.normalMapType === T.ObjectSpaceNormalMap
  tell('USE_NORMALMAP_TANGENTSPACE', !!m.normalMap && !object)
  tell('USE_NORMALMAP_OBJECTSPACE', !!m.normalMap && object)
  tell('USE_COLOR', m.vertexColors)
  tell('USE_COLOR_ALPHA', m.vertexColors && geometry.attributes.color?.itemSize === 4)
  tell('USE_INSTANCING', copied)
  tell('USE_INSTANCING_COLOR', colour)
  flags.set('DOUBLE_SIDED', '')
  for (const [name, value] of Object.entries(m.defines ?? {}))
    if (name !== 'STANDARD' && value !== false) flags.set(name, value === '' ? '' : `${value}`)
  const asked = [...flags.keys()]
    .filter((name) => atCorners.test(name))
    .map((name) => `#define ${name}\n`)
  const { vertexShader, fragmentShader, uniforms } = T.ShaderLib.physical
  const shader = { vertexShader, fragmentShader, uniforms: T.UniformsUtils.clone(uniforms), defines: {} }
  m.onBeforeCompile(shader as never, renderer)
  // Pixels do not know whether a tone came from the vertices or from the copy.
  const f = colour ? new Map(flags).set('USE_COLOR', '') : flags
  const env = m.envMap as (T.Texture & { image?: { height?: number } }) | null
  const found: Read = {
    texts: { vertexShader: shader.vertexShader, fragmentShader: asked.join('') + shader.fragmentShader },
    flags: { v: flags, f },
    unset,
    uniforms: Object.fromEntries(
      Object.entries(shader.uniforms).filter(([name]) => !(name in uniforms)),
    ),
    looksUp: !layout,
    loose: layout === loose,
    apart: [
      layout,
      // Where the shader looks its corners up itself, it finds the places of the copies there too.
      layout !== loose &&
        (layout || object || /\bnormalMatrix\b/.test(shader.fragmentShader)) && [copied, colour],
      apart,
      // Fog is the scene's, and a shader for several asks for it as three.js does.
      m.fog,
      env && `${env.mapping}/${env.image?.height}`,
      !!m.normalMap && object,
    ].join(),
  }
  return found
}
// Plain finishes only. Any other keeps a shader of its own.
const plain = (m: T.MeshStandardMaterial) =>
  m.type === 'MeshStandardMaterial' &&
  !m.flatShading &&
  !m.wireframe &&
  !m.alphaMap &&
  !m.displacementMap &&
  !m.lightMap &&
  m.side !== T.BackSide

// A shader reads 16 pictures at most, and a few belong to the light. One statement
// can name several, as the volumes of bounced light do.
export const pictures = (lines: readonly string[]) =>
  lines
    .filter((line) => /^uniform\b.*sampler/.test(line) && !/spot|point|ltc|sunShadow/i.test(line))
    .reduce((sum, line) => sum + line.split(',').length, 0)
const passed = (text: string) =>
  text.split('\n').filter((line) => /^(?:\w+ )*varying /.test(line)).length

type Family = {
  place: string
  v: Blend
  f: Blend
  text?: Code
  /** Those that come to the same words, by their place in the list. */
  kinds: { members: number[]; called: Map<string, string>; pictures: number; passed: number }[]
}
const linked = /^(?:\w+ )*(uniform|varying) (?:\w+ )*?(\w+) (\w+) ?;$/
const wordsOf = (text: string) => text.match(/[A-Za-z_]\w*/g) ?? []
const usualNames = new Set([
  ...Object.keys(T.ShaderLib.physical.uniforms),
  ...wordsOf('modelMatrix modelViewMatrix projectionMatrix viewMatrix normalMatrix cameraPosition'),
  ...wordsOf('isOrthographic toneMappingExposure receiveShadow'),
])
/**
 * How a finish should call its own things so that it fits beside others, or nothing if it can't.
 * Its pictures, and what its corners hand on, take the places of some that it doesn't use itself:
 * a draw has one finish only, and so a shader for several reads no more than its richest one.
 */
export function fitted(tops: readonly Top[], more: readonly Top[]) {
  const called = new Map<string, string>()
  const headOf = (text: string) => /(\w+) ?\(/.exec(text)?.[1] ?? ''
  const heads = new Set(tops.filter(({ body }) => body).map(({ text }) => text))
  const words = new Set(
    more.flatMap(({ text, body }) =>
      wordsOf([text, ...(body ?? []).map((line) => line.text)].join('\n')),
    ),
  )
  const theirs = new Map<string, string>()
  const free: { name: string; as: string }[] = []
  for (const { text, body } of tops) {
    if (body) {
      theirs.set(headOf(text), text)
      continue
    }
    for (const name of said(text)) theirs.set(name, text)
    const [, , type, name] = linked.exec(text) ?? []
    if (
      name &&
      !words.has(name) &&
      !usualNames.has(name) &&
      (/sampler/.test(type) || /\bvarying\b/.test(text)) &&
      // The corners and the dots both declare what is handed on.
      !free.some((other) => other.name === name)
    )
      free.push({ name, as: text.replace(name, '?') })
  }
  for (const { text: line, body } of more) {
    // One function may take several kinds of numbers, but not the same ones by other names.
    if (body && heads.has(line)) continue
    const [, , , single] = linked.exec(line) ?? []
    for (const name of body ? [headOf(line)] : said(line)) {
      if (called.has(name) || name === 'main' || theirs.get(name) === line) continue
      const there =
        single && !usualNames.has(name) ? free.findIndex(({ as }) => as === line.replace(name, '?')) : -1
      if (there >= 0 && !theirs.has(name)) called.set(name, free.splice(there, 1)[0].name)
      else if (theirs.has(name)) {
        if (usualNames.has(name) || /^attribute\b/.test(line) || /^attribute\b/.test(theirs.get(name)!))
          return
        let other = name + '_'
        while (words.has(other) || theirs.has(other)) other += '_'
        called.set(name, other)
      }
    }
  }
  return called
}
export const renamed = (lines: readonly string[], called: ReadonlyMap<string, string>) =>
  called.size
    ? lines.map((line) => line.replace(/(?<![.\w])[A-Za-z_]\w*/g, (word) => called.get(word) ?? word))
    : lines

function familiesOf(all: Read[], most: number) {
  const { fragmentShader: usual } = T.ShaderLib.physical
  const texts = new Map<
    string,
    { place: string; v: readonly string[]; f: readonly string[]; members: number[] }
  >()
  all.forEach(({ texts: { vertexShader, fragmentShader }, flags, unset, apart, looksUp, loose }, i) => {
    // A shader for several always has the colours of the corners from three.js (useShared), so
    // one that names them itself would name them twice.
    const all = aside(oneEach(statements(vertexShader, flags.v, unset)))
    const four = flags.v.has('USE_COLOR_ALPHA') || all.includes('attribute vec4 color;')
    const lines = all.filter((line) => !/^attribute vec[34] color ?;$/.test(line))
    // Beside finishes whose tones have no opacity, one that has it needs a name for all four.
    // A shape by itself hands on four numbers in any case.
    const tone = looksUp && four ? toneOfFour : loose && !four ? 'color.xyz' : ''
    const v = tone
      ? lines.map((line) =>
          // Not the part of a light of that name.
          line === 'vec3 color;' ? line : renamed([line], new Map([['color', tone]]))[0],
        )
      : lines
    const f = aside(oneEach(statements(fragmentShader, flags.f, unset)))
    // A shader that may drop a pixel is slower for everything it draws.
    // Nor may one finish decide for others how the card fills their triangles.
    const fills = f.filter((line) => /^#pragma centroid|^#define (?:FINISH|SMALL)_AT_CORNERS/.test(line))
    const place = apart + (drops(f) > drops(statements(usual, flags.f, unset))) + fills
    const key = [place, ...v, '', ...f].join('\n')
    const found = texts.get(key)
    if (found) found.members.push(i)
    else texts.set(key, { place, v, f, members: [i] })
  })
  const list: Family[] = []
  // The plainest first, and each beside those that it adds least to.
  for (const { place, v, f, members } of [...texts.values()].sort((a, b) => a.f.length - b.f.length)) {
    const own: Omit<Family['kinds'][0], 'called'> = {
      members,
      pictures: pictures(f),
      passed: passed(f.join('\n')),
    }
    const tops = [...blendOf(v).tops, ...blendOf(f).tops]
    let best: (Family & { text: Code; adds: number; at: Family }) | undefined
    for (const at of list) {
      if (at.place !== place || at.kinds.length === 30) continue
      const called = fitted([...at.v.tops, ...at.f.tops], tops)
      const both = called && add(at.v, renamed(v, called), most),
        pixels = both && add(at.f, renamed(f, called), most)
      if (!pixels) continue
      const vertexShader = write(both),
        fragmentShader = write(pixels)
      if (!vertexShader || !fragmentShader) continue
      const kinds = [...at.kinds, { ...own, called }]
      if (
        pictures(fragmentShader.split('\n')) > Math.max(...kinds.map((kind) => kind.pictures)) ||
        passed(fragmentShader) > Math.max(26, ...kinds.map((kind) => kind.passed))
      )
        continue
      const adds = fragmentShader.length - (at.text?.fragmentShader ?? '').length
      if (!best || adds < best.adds)
        best = { place, at, adds, v: both, f: pixels, kinds, text: { vertexShader, fragmentShader } }
    }
    if (best) Object.assign(best.at, { v: best.v, f: best.f, kinds: best.kinds, text: best.text })
    else list.push({ place, v: blendOf(v), f: blendOf(f), kinds: [{ ...own, called: new Map() }] })
  }
  cut.clear()
  return list.filter(({ text }) => text)
}

/**
 * A finish may give a name another meaning, such as `uv` a finer picture, which others have to
 * read as it was. So what stands behind a #define goes by a name that only such lines have.
 */
export function aside(lines: readonly string[]) {
  const names = new Map<string, string>()
  return lines.map((text) =>
    text
      .split('\n')
      .map((line) => {
        const [, start, name, rest] = /^(#define )(\w+)(.*)$/.exec(line) ?? []
        if (!name || kept.test(name)) return names.size ? renamed([line], names)[0] : line
        // Its own name in its value is still the one from before.
        const others = new Map(names)
        others.delete(name)
        names.set(name, name + '_is')
        return start + name + '_is' + renamed([rest], others)[0]
      })
      .join('\n'),
  )
}
// Asked for by the renderer.
const atCorners = /^(?:FINISH|SMALL)_AT_CORNERS$/
const kept = /^(?:JOINED_|(?:FINISH|SMALL)_AT_CORNERS)/

let families = 0
/** Put finishes together that can share a shader. Those that cannot are not in the answer. */
export function share<K>(drawn: Map<K, Drawn>, renderer: T.WebGLRenderer, most = 160) {
  const keys: K[] = [],
    all: Read[] = [],
    materials: T.MeshStandardMaterial[] = []
  for (const [key, one] of drawn) {
    if (!plain(one.material)) continue
    keys.push(key)
    materials.push(one.material)
    all.push(read(one, renderer))
  }
  // What one finish defines for itself, the others are known to do without.
  const defined = new Set(materials.flatMap((m) => Object.keys(m.defines ?? {})))
  defined.delete('STANDARD')
  for (const { flags, unset } of all) for (const name of defined) if (!flags.v.has(name)) unset.add(name)
  // Hundreds of finishes come to a few texts, so each is only said once.
  const numbers = new Map<string, number>()
  const numberOf = (text: string) => {
    if (!numbers.has(text)) numbers.set(text, numbers.size)
    return numbers.get(text)
  }
  const list = all.map(({ texts, flags, unset, apart, looksUp }) =>
    [
      texts.vertexShader,
      texts.fragmentShader,
      JSON.stringify([...flags.v]),
      JSON.stringify([...flags.f]),
      JSON.stringify([...unset]),
    ]
      .map(numberOf)
      .concat(numberOf(apart + looksUp)),
  )
  const words = [most, JSON.stringify(list), ...numbers.keys(), JSON.stringify(chunks)]
  const [found, ...texts] = once(words.join('\n// and\n'), () => {
    const made = familiesOf(all, most)
    return [
      JSON.stringify(
        made.map(({ kinds }) => kinds.map(({ members, called }) => ({ members, called: [...called] }))),
      ),
      ...made.flatMap(({ text }) => [text!.vertexShader, text!.fragmentShader]),
    ]
  })
  const answer = new Map<K, Shared>()
  ;(JSON.parse(found) as Pick<Shared & Family['kinds'][0], 'members' | 'called'>[][]).forEach(
    (kinds, i) => {
      const id = families++
      const used = new Set(
        maps.filter((slot) => kinds.some(({ members: [first] }) => materials[first][slot])),
      )
      const uniforms = Object.assign(
        {},
        ...kinds.map(({ members: [first], called }) =>
          Object.fromEntries(
            Object.entries(all[first].uniforms).map(([name, uniform]) => [
              called.find(([own]) => own === name)?.[1] ?? name,
              uniform,
            ]),
          ),
        ),
      )
      const head = all[kinds[0].members[0]].loose ? ofLoose : ''
      const text = { vertexShader: head + texts[2 * i], fragmentShader: texts[2 * i + 1] }
      kinds.forEach(({ members, called }, kind) => {
        for (const m of members) answer.set(keys[m], { ...text, id, kind, maps: used, uniforms, called })
      })
    },
  )
  return answer
}

const white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
white.needsUpdate = true
/** Make a stand-in of a material draw with the shader of several. */
export function useShared(
  stand: T.Material,
  material: T.MeshStandardMaterial,
  { id, kind, maps: used, uniforms, called, vertexShader, fragmentShader }: Shared,
) {
  // Every finish in the family tells three.js the same, so that it finds the same
  // shader. The maps that one lacks are never read.
  for (const slot of maps)
    Object.defineProperty(stand, slot, {
      get: () => material[slot] ?? (used.has(slot) ? white : null),
    })
  Object.defineProperties(stand, {
    defines: { value: { STANDARD: '' } },
    vertexColors: { value: true, configurable: true },
  })
  stand.customProgramCacheKey = () => 'shared-' + id
  return (shader: { uniforms: Record<string, T.IUniform> } & Code) => {
    const own = called.filter(([name]) => name in shader.uniforms)
    const values = own.map(([name]) => shader.uniforms[name])
    for (const [name] of own) delete shader.uniforms[name]
    own.forEach(([, there], i) => void (shader.uniforms[there] = values[i]))
    for (const [name, uniform] of Object.entries(uniforms)) shader.uniforms[name] ??= uniform
    shader.uniforms.joinedKind = { value: kind }
    Object.assign(shader, { vertexShader, fragmentShader })
  }
}
