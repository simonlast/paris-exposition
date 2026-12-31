// Turns the shaders of a WebGL program into WGSL, so that finishes written for WebGL
// also draw with WebGPU. The text is brought into the form that Vulkan asks for:
// every picture apart from its sampler, loose numbers in one block, a place for
// everything that goes between the stages. Then glslang and naga do the rest.

import { atCorners } from './corners.ts'
import { probe } from './switches.ts'
import { leaner } from './dots.ts'
import { own } from './lists.ts'
import { shelfNames, shelfRead } from './shelves.ts'
import { placed } from './placed.ts'
import { blockBits, blockOf, inOneGo } from './shows.ts'

type Macro = { args?: string[]; body: string }
const token = /[A-Za-z_]\w*|\d[\w.]*|\s+|[^\s\w]/g

function expand(
  text: string,
  macros: Map<string, Macro>,
  hidden: ReadonlySet<string> = new Set(),
): string {
  const parts = text.match(token) ?? []
  let out = ''
  for (let i = 0; i < parts.length; i++) {
    const word = parts[i]
    const macro = hidden.has(word) ? undefined : macros.get(word)
    if (!macro) {
      out += word
      continue
    }
    const inner = new Set(hidden).add(word)
    if (!macro.args) {
      out += expand(macro.body, macros, inner)
      continue
    }
    let k = i + 1
    while (k < parts.length && !parts[k].trim()) k++
    if (parts[k] !== '(') {
      out += word
      continue
    }
    const given = ['']
    for (let deep = 1; ++k < parts.length;) {
      const p = parts[k]
      if (p === '(' || p === '[') deep++
      if (p === ')' || p === ']') deep--
      if (!deep) break
      if (p === ',' && deep === 1) given.push('')
      else given[given.length - 1] += p
    }
    const own = new Map(
      macro.args.map((name, n) => [name, expand(given[n]?.trim() ?? '', macros, hidden)]),
    )
    const body = (macro.body.match(token) ?? []).map((p) => own.get(p) ?? p).join('')
    out += expand(body, macros, inner)
    i = k
  }
  return out
}
function holds(condition: string, macros: Map<string, Macro>) {
  const text = condition.replace(/\bdefined\s*(?:\(\s*(\w+)\s*\)|(\w+))/g, (_, a, b) =>
    macros.has(a ?? b) ? '1' : '0',
  )
  const sum = expand(text, macros)
    .replace(/\b[A-Za-z_]\w*\b/g, '0')
    .replace(/\b(\d+)[uU]\b/g, '$1')
  if (!/^[\d\s()+\-*/%<>=!&|.]*$/.test(sum)) throw Error('Cannot read the condition ' + condition)
  return !!Function(`return (${sum || 0})`)()
}
/** What the text is after its #defines and #ifs. */
export function preprocess(text: string, given: Record<string, string> = {}) {
  const macros = new Map<string, Macro>(Object.entries(given).map(([k, body]) => [k, { body }]))
  const lines = text
    .replace(/\\\r?\n/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/.*$/gm, '')
    .split('\n')
  // For each open #if whether its present branch counts, and whether one did before.
  const open: { now: boolean; done: boolean; outer: boolean }[] = []
  let out = '',
    chunk = ''
  const active = () => open.every(({ now }) => now)
  const flush = () => {
    if (chunk.trim()) out += expand(chunk, macros)
    chunk = ''
  }
  for (const line of lines) {
    const found = line.match(/^\s*#\s*(\w+)\s*(.*)$/)
    if (!found) {
      if (line.trim() && active()) chunk += line + '\n'
      continue
    }
    const [, what, rest] = found
    if (/^if/.test(what)) {
      const outer = active()
      const now =
        outer &&
        (what === 'if'
          ? holds(rest, macros)
          : macros.has(rest.trim().split(/\s/)[0]) === (what === 'ifdef'))
      open.push({ now, done: now, outer })
    } else if (what === 'elif') {
      const top = open[open.length - 1]
      top.now = top.outer && !top.done && holds(rest, macros)
      top.done ||= top.now
    } else if (what === 'else') {
      const top = open[open.length - 1]
      top.now = top.outer && !top.done
      top.done = true
    } else if (what === 'endif') open.pop()
    else if (!active()) continue
    else if (what === 'define') {
      flush()
      const [, name, args, body] = rest.match(/^(\w+)(\([^)]*\))?\s*(.*)$/)!
      // WebGL refuses this too. What came before has used the first one already.
      const { body: before } = macros.get(name) ?? {}
      const tidy = (text: string) => text.trim().replace(/\s+/g, ' ')
      if (before !== undefined && tidy(before) !== tidy(body))
        throw Error(`${name} is defined twice, as ${before} and as ${body}`)
      macros.set(name, {
        body: body.trim(),
        args: args
          ?.slice(1, -1)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      })
    } else if (what === 'undef') {
      flush()
      macros.delete(rest.trim())
    } else if (what === 'error') throw Error(rest)
  }
  flush()
  return out
}

/** One number, or a list of them, that a program is told by name. */
export type Loose = { name: string; type: string; count: number; offset: number; stride: number }
export type Reflection = {
  attributes: { name: string; type: string; location: number }[]
  /** The loose numbers of the vertex and of the fragment stage. */
  loose: { size: number; list: Loose[] }[]
  /** Pictures. The sampler comes right after the picture. */
  pictures: {
    name: string
    type: string
    binding: number
    /** The stages that read it, and those that need its sampler for that, 1 for the first and 2 for the second. */
    stages: number
    samples: number
    list: boolean
  }[]
  blocks: { name: string; binding: number; stages: number }[]
  outputs: number
  /** Whether it asks which draw of a list it is. */
  lists: boolean
  /** Whether the second stage has to know that depth is turned. */
  turns: boolean
  /** Whether its small triangles may be finished at their corners. */
  small: boolean
}
const plain = (type: string) => type.replace(/^([iu]?)sampler/, '$1texture').replace(/Shadow$/, '')
const samplerOf = (type: string) => (type.endsWith('Shadow') ? 'samplerShadow' : 'sampler')
const wide: Record<string, number> = { mat2: 2, mat3: 3, mat4: 4 }
const names = (list: string) => list.split(/,(?![^[]*\])/).map((n) => n.trim())
const bare = (name: string) => name.replace(/\W.*/s, '')
const many = (name: string) => +(name.match(/\[\s*(\d+)/)?.[1] ?? 1)

const sizes: Record<string, [size: number, align: number]> = {
  float: [4, 4],
  int: [4, 4],
  uint: [4, 4],
  bool: [4, 4],
  vec2: [8, 8],
  ivec2: [8, 8],
  uvec2: [8, 8],
  vec3: [12, 16],
  ivec3: [12, 16],
  uvec3: [12, 16],
  vec4: [16, 16],
  ivec4: [16, 16],
  uvec4: [16, 16],
  mat3: [48, 16],
  mat4: [64, 16],
}
type Struct = [type: string, name: string][]
const up = (n: number, to: number) => Math.ceil(n / to) * to
// Where every number lies, as WGSL has it: a list of single numbers lies close, where WebGL's
// own blocks give each of them the room of four.
function layOut(list: Struct, structs: Map<string, Struct>) {
  const out: Loose[] = []
  const sizeOf = (type: string): [number, number] => {
    const struct = structs.get(type)
    if (!struct) {
      if (!sizes[type]) throw Error('No place is known for numbers of the kind ' + type)
      return sizes[type]
    }
    const align = Math.max(...struct.map(([type]) => sizeOf(type)[1]))
    return [up(walk(struct, 0, ''), align), align]
  }
  function walk(list: Struct, at: number, prefix: string, keep?: Loose[]): number {
    for (const [type, full] of list) {
      const name = bare(full),
        array = full.includes('[')
      const [one, align] = sizeOf(type)
      const count = many(full)
      const size = array ? up(one, align) : one
      at = up(at, align)
      const struct = structs.get(type)
      if (keep && struct)
        for (let i = 0; i < count; i++)
          walk(struct, at + i * size, `${prefix}${name}${array ? `[${i}]` : ''}.`, keep)
      else
        keep?.push({ name: prefix + name + (array ? '[0]' : ''), type, count, offset: at, stride: size })
      at += size * count
    }
    return at
  }
  return { size: up(walk(list, 0, '', out), 16) || 16, list: out }
}

// A function that takes a shadow map is written once for each map, since what is
// made of a depth picture must be known where it is read. The last one comes first, as it may
// call those before it, and only its copies name the map that they are to read.
function special(text: string, pictures: Map<string, string>) {
  for (let round = 0; round < 12; round++) {
    const m = [
      ...text.matchAll(
        /((?<=^|[;}\n])\s*)(\w+)\s+(\w+)\s*\(([^)]*?)\btexture2D\s+(\w+)_t\s*,\s*samplerShadow\s+\w+_s\s*(,?)([^)]*)\)\s*\{/g,
      ),
    ].at(-1)
    if (!m) return text
    const from = m.index! + m[1].length
    let to = m.index! + m[0].length
    for (let deep = 1; deep; to++) {
      if (text[to] === '{') deep++
      if (text[to] === '}') deep--
    }
    const body = text.slice(from, to),
      [, , , name, , own] = m
    let made = ''
    text = text.slice(0, from) + '\u0001' + text.slice(to)
    for (const [map, type] of pictures) {
      if (!type.endsWith('Shadow')) continue
      const call = new RegExp(
        `\\b${name}\\s*\\((\\s*(?:[^();]|\\([^()]*\\))*?)\\b${map}_t\\s*,\\s*${map}_s\\s*(,?)`,
        'g',
      )
      let used = false
      text = text.replace(call, (_, before) => ((used = true), `${name}_${map}(${before}`))
      if (!used) continue
      made +=
        '\n' +
        body
          .replace(new RegExp(`\\b${name}\\s*\\(`), `${name}_${map}(`)
          .replace(/\btexture2D\s+\w+_t\s*,\s*samplerShadow\s+\w+_s\s*,?/, '')
          .replace(new RegExp(`\\b${own}_(t|s)\\b`, 'g'), `${map}_$1`)
    }
    text = text.replace('\u0001', () => made)
  }
  return text
}
/** The names that a stage comes to from its `main`, but not those of the parts of something. */
export function reached(text: string, main = 'main') {
  const parts = new Map<string, string>()
  const head = /\b([A-Za-z_]\w*)\s*\([^;{}()]*\)\s*\{/g
  for (let m = head.exec(text); m; m = head.exec(text)) {
    let to = head.lastIndex
    for (let deep = 1; deep && to < text.length; to++)
      deep += text[to] === '{' ? 1 : text[to] === '}' ? -1 : 0
    // Functions may share a name.
    parts.set(m[1], (parts.get(m[1]) ?? '') + text.slice(m.index, to))
    head.lastIndex = to
  }
  const seen = new Set<string>(),
    next = [main]
  while (next.length)
    for (const [word] of (parts.get(next.pop()!) ?? '').matchAll(/(?<!\.\s*)[A-Za-z_]\w*/g))
      if (!seen.has(word)) {
        seen.add(word)
        if (parts.has(word)) next.push(word)
      }
  return seen
}
const isDeep = (text: string, at: number) => {
  let deep = 0
  for (let i = 0; i < at; i++) deep += text[i] === '{' ? 1 : text[i] === '}' ? -1 : 0
  return deep > 0
}

/** Whether a corner stands where a camera's matrix puts it. What moves its depth after that
 *  is then also added up on its own, in `moved_`. */
function turning(text: string, source: string) {
  const places = [...text.matchAll(/\bgl_Position\s*=(?!=)([^;]*);/g)].map((m) => m[1])
  // The matrix must be what is multiplied last, with nothing added.
  const plain = (x: string) => {
    if (!/^\s*projectionMatrix\s*\*/.test(x)) return false
    let deep = 0
    for (const c of x) {
      if (c === '(' || c === '[') deep++
      else if (c === ')' || c === ']') deep--
      else if (!deep && /[-+?/]/.test(c)) return false
    }
    return true
  }
  const others = text
    .replace(/\bgl_Position\s*=(?!=)/g, '')
    .replace(/\bgl_Position\s*\.\s*z\s*[-+]=/g, '')
    .replace(/\bgl_Position\s*\.\s*(?:x|y|xy)\s*[-+*/]?=(?!=)/g, '')
  const seen =
    /\buniform\s+mat4\s+projectionMatrix\s*;/.test(source) &&
    !!places.length &&
    places.every(plain) &&
    !/\bgl_Position\b\s*(?:\.\s*\w+|\[[^\]]*\])?\s*[-+*/]?=(?!=)/.test(others)
  return {
    seen,
    text: seen
      ? text.replace(
          /\bgl_Position\s*\.\s*z\s*([-+])=([^;]*);/g,
          (all, sign, by) => `{${all}moved_${sign}=(${by});}`,
        )
      : text,
  }
}

/**
 * What is left of one whole number divided by another. For numbers with a sign naga goes by way
 * of fractions, and those are too coarse from 12 to 17 million on, depending on how the card
 * divides: 12,582,959 % 48 came out as -1 instead of 47.
 */
export const remainders = (wgsl: string) =>
  wgsl.replace(/\((\w+) - \(i32\(floor\(\(f32\(\1\) \/ f32\((\w+)\)\)\)\) \* \2\)\)/g, '($1 % $2)')

/** A corner stands at the very same spot in every program that places it by the same words.
 *  Otherwise a card is free to round differently in each. What shows is found with a bare
 *  program (shows.ts), and where that is off by a millionth, a triangle smaller than a dot
 *  is missing and the sky shines through. Takes the WGSL of a first stage. */
export const alike = (wgsl: string) =>
  wgsl.replace(/(?<!@invariant )@builtin\(position\)/g, '@invariant @builtin(position)')

// A name that only its own text decides, so that functions many shaders share stay the same.
function nameOfList(text: string) {
  let sum = 0x811c9dc5
  for (let i = 0; i < text.length; i++) sum = Math.imul(sum ^ text.charCodeAt(i), 0x01000193)
  return 'list_' + (sum >>> 0).toString(36)
}

/**
 * What passes between the stages `centroid`, asked for where the triangle is covered and not
 * outside it, says so in WGSL too: the translator leaves it out without a word. `glsl` is the
 * text of the same stage.
 */
export function whereCovered(wgsl: string, glsl: string, stage: 'vertex' | 'fragment') {
  const way = stage === 'vertex' ? 'out' : 'in'
  const places = new Set(
    [...glsl.matchAll(/layout\(location=(\d+)\) smooth centroid (in|out) /g)]
      .filter((m) => m[2] === way)
      .map((m) => m[1]),
  )
  if (!places.size) return wgsl
  // What the first stage takes and the second gives has numbers of its own.
  const between =
    stage === 'vertex' ? /^struct VertexOutput \{[^}]*\}/m : /^fn main\([^{]*?\)(?= ->| \{)/m
  return wgsl.replace(between, (all) =>
    all.replace(/@location\((\d+)\)(?! @interpolate)/g, (one, at) =>
      places.has(at) ? `${one} @interpolate(perspective, centroid)` : one,
    ),
  )
}

/**
 * Lists of fixed numbers stand once in the shader, outside its functions. The translator writes
 * the whole list into a variable each time one entry is read, so a loop over 46 walls wrote 46
 * walls at every step, for every dot. Only lists that are written once, whole, and with nothing
 * but numbers are moved.
 */
export function lists(wgsl: string) {
  const made = new Map<string, string>()
  const text = wgsl.replace(/^fn \w+\([^\n]*\{\n[\s\S]*?\n\}$/gm, (whole) => {
    let own = whole
    for (const [line, name, value] of whole.matchAll(
      /^ +(\w+) = (array<[^;\n]*, \d+u?>\([^;\n]*\));\n/gm,
    )) {
      // Types aside, nothing in it has a name.
      const rest = value
        .replace(/\b(?:array|vec[234]|mat[234]x[234])\b/g, '')
        .replace(/<[^()]*?>(?=\()/g, '')
        .replace(/-?\b\d[\w.]*(?:[-+]\d+[fh]?)?/g, '')
      if (/[A-Za-z_]/.test(rest)) continue
      const declared = new RegExp(`^ +var ${name}: array<[^;\\n]*;\\n`, 'm')
      if (!declared.test(own)) continue
      const without = own.replace(line, '').replace(declared, '')
      // Every other use has to read one entry.
      const uses = without.match(new RegExp(`\\b${name}\\b`, 'g'))?.length ?? 0
      const reads = without.match(new RegExp(`(?<!&)\\b${name}\\[`, 'g'))?.length ?? 0
      const writes = new RegExp(`^ +${name}\\[[^\\n]*\\] *(?:\\.\\w+ *)?=[^=]`, 'm').test(without)
      if (uses !== reads || writes) continue
      const list = nameOfList(value)
      made.set(list, value)
      own = without.replace(new RegExp(`\\b${name}\\[`, 'g'), `${list}[`)
    }
    return own
  })
  // Each apart, as the file of stored shaders holds every part once.
  return [...made].map(([name, value]) => `const ${name} = ${value};\n\n`).join('') + text
}

/**
 * Numbers what a function holds from its own start. The translator counts through the whole text,
 * so a function that many shaders share has other names in each, and nothing of it is the same.
 * What `main` takes and gives keeps its names.
 */
export function numbered(wgsl: string) {
  const every = new Set(wgsl.match(/[A-Za-z_]\w*/g))
  return wgsl.replace(/^fn (?!main\()\w+(\([^\n]*\{\n[\s\S]*?\n\})$/gm, (whole, rest: string) => {
    const names = new Map<string, string>(),
      many = new Map<string, number>()
    const open = rest.indexOf('{\n')
    for (const [, name] of [
      ...rest.slice(0, open).matchAll(/(\w+): /g),
      ...rest.slice(open).matchAll(/^\s*(?:let|var|const) (\w+)/gm),
    ]) {
      if (names.has(name)) continue
      const base = name.replace(/(_?\d+)*_?$/, '') || 'v'
      const k = many.get(base) ?? 0
      many.set(base, k + 1)
      const own = `${base}_n${k}`
      if (every.has(own)) return whole
      names.set(name, own)
    }
    // What follows a dot is part of a struct, which has names of its own.
    const told = rest.replace(/(?<![.\w])[A-Za-z_]\w*/g, (word) => names.get(word) ?? word)
    return whole.slice(0, -rest.length) + told
  })
}

/** Both stages of a program as Vulkan would have them, and what they ask for. The
 *  attributes in `whole` arrive as whole numbers and become fractions here. A plus
 *  behind the name means that they have no sign. `covers`: the opacity of the first
 *  output chooses how many of the four samples are drawn. The card does that itself, but
 *  in WebGPU only for a picture that keeps opacity. The mask leaves at place 15, and has
 *  to be named the sample mask in WGSL, which naga cannot do. `alone`: the first stage
 *  only says where a corner stands and passes nothing on. With `pulled` it also takes the
 *  corners from a list and passes on which triangle of the list it is, for a card that
 *  does not count them. */
/**
 * For a draw whose corners the card has picked: the corner says which copy it belongs to,
 * from a certain bit on, and which vertex it is. So the shader looks up by itself what
 * arrives, from the buffers in group 3, by the place each has among the attributes. Where
 * each begins, its step and that bit are numbers it reads, not words of its text: otherwise
 * a tree of another size would be another program, made while somebody walks.
 */
export const mostReads = 16
export type Taken = {
  /** Otherwise the draw is still the whole one, and each corner says its triangle too. */
  picked: boolean
  reads: ReadonlyMap<
    number,
    { buffer: number; offset: number; stride: number; copies: boolean; format: string }
  >
}
// Four numbers as they lie in a buffer, what is missing filled up as a card does it.
function lookUp(
  { buffer, offset, stride, copies, format }: NonNullable<ReturnType<Taken['reads']['get']>>,
  type: string,
  /** Its place, if where it lies is read. */
  place?: number,
) {
  const [, kind, bits, , many = '1'] = format.match(/^([a-z]+)(\d+)(x(\d))?$/)!
  const [from, step] =
    place === undefined ? [`${offset}u`, `${stride}u`] : [`reads_[${place}].x`, `reads_[${place}].y`]
  const at = `(${from}+${copies ? 'copy_' : 'vertex_'}*${step})`
  const word = (k: number) => `from${buffer}_[(${at}>>2)+${k}u]`
  const short = (k: number) => {
    const byte = `(${at}+${(k * +bits) / 8}u)`
    return `((from${buffer}_[${byte}>>2]>>(8u*(${byte}&3u)))&${2 ** +bits - 1}u)`
  }
  const signed = (k: number) => `(int(${short(k)}<<${32 - +bits}u)>>${32 - +bits})`
  const most = 2 ** (+bits - 1) - 1
  const one = (k: number) =>
    k >= +many
      ? k === 3
        ? '1'
        : '0'
      : kind === 'float'
        ? bits === '32'
          ? `uintBitsToFloat(${word(k)})`
          : `unpackHalf2x16(${short(k)}).x`
        : kind === 'unorm'
          ? `(float(${short(k)})/${2 ** +bits - 1}.)`
          : kind === 'snorm'
            ? `max(float(${signed(k)})/${most}.,-1.)`
            : kind === 'uint'
              ? bits === '32'
                ? word(k)
                : short(k)
              : bits === '32'
                ? `int(${word(k)})`
                : signed(k)
  const part = /^u/.test(type) ? 'uint' : /^i/.test(type) ? 'int' : 'float'
  const size = +(type.match(/\d/)?.[0] ?? 1)
  return `${type}(${Array.from({ length: size }, (_, k) => `${part}(${one(k)})`).join(',')})`
}

/**
 * Said by a finish in whose small triangles all that is drawn counts as finer than a dot, as in blades of
 * grass. Any other finish of joined shapes reads its patterns and pictures there by how wide a dot is. A draw
 * that three.js makes by itself knows no corner but its own, so without this word it keeps its dots.
 */
const finelySmall = /^[ \t]*#define SMALL_AT_CORNERS\b.*$/m
/** Whether small triangles may be finished at their corners, after `preprocess`. */
function mayBeSmall(vertex: string, fragment: string, [, second]: [string, string]) {
  if (/\bdiscard\b|\bgl_FragDepth\b/.test(second)) return false
  if (finelySmall.test(fragment)) return true
  // Lacquer, velvet and the like flash up at a rim within less than a triangle.
  if (/\.(?:clearcoat|sheenColor|iridescence|anisotropy|transmission)\b/.test(second)) return false
  // Only shapes in pieces are drawn by the triangle, and only a lit finish costs much.
  const joined = /^[ \t]*#define JOINED_SHEET\b/m.test(vertex)
  return joined && /\bvNormal\b/.test(second) && /\bvViewPosition\b/.test(second)
}
/** A finish that keeps its dots in small triangles too, as they need to know more than a corner does. */
export class KeepsDots extends Error {}
export function toVulkan(
  vertex: string,
  fragment: string,
  whole: ReadonlySet<string> = new Set(),
  covers = false,
  way?: 'counted' | 'pulled' | 'numbered' | 'small',
  lean = true,
  taken?: Taken,
) {
  const alone = way === 'small' ? undefined : way
  const reflection: Reflection = {
    attributes: [],
    loose: [],
    pictures: [],
    blocks: [],
    outputs: 1,
    lists: false,
    turns: false,
    small: false,
  }
  // Places of what goes from one stage to the next.
  const between = new Map<string, number>()
  // A triangle smaller than a dot seldom holds the middle of one, where a card asks for its
  // numbers. They are then guessed from outside it, and leaves come out dark and motley.
  // A finish of many tiny triangles says `#pragma centroid` to be asked where it is covered.
  const usual = /^\s*#pragma centroid\b/m.test(vertex + '\n' + fragment) ? 'centroid ' : ''
  // Both stages have to say it in WebGPU, one is enough in WebGL.
  const covered = new Set(
    [
      ...`${vertex}\n${fragment}`.matchAll(
        /\bcentroid\s+(?:in|out|varying)\s+(?:(?:highp|mediump|lowp)\s+)?\w+\s+([^;(){}]+);/g,
      ),
    ]
      .flatMap((m) => names(m[1]))
      .map(bare),
  )
  let next = 0
  // The numbers that each stage declares, and those of both once a corner needs them all.
  const declared: Struct[] = []
  let both: Struct[] | undefined
  const pictureOf = (name: string, type: string, stage: number, list: boolean) => {
    const { pictures } = reflection
    let found = pictures.find((p) => p.name === name)
    if (!found)
      pictures.push((found = { name, type, binding: 2 * pictures.length, stages: 0, samples: 0, list }))
    found.stages |= 1 << stage
    return found.binding
  }
  const plainly = (source: string) =>
    preprocess(source.replace(/^#version.*$/m, '').replace(/^\s*#extension.*$/gm, ''), {
      GL_ES: '1',
      __VERSION__: '300',
      // For what WebGL can't do.
      MARQUETRY: '1',
      highp: '',
      mediump: '',
      lowp: '',
      ...(/^\s*#extension\s+GL_ANGLE_multi_draw/m.test(source) && { GL_ANGLE_multi_draw: '1' }),
    })
  let whichRead: Set<string> | undefined
  const convert = (source: string, stage: number, needs?: Set<string>) => {
    let s = source.replace(/\bprecision\s+\w+\s*;/g, '').replace(/\binvariant\s+gl_Position\s*;/g, '')
    const loose: Struct = [],
      known = new Set<string>(),
      maps = new Map<string, string>(),
      structs = new Map<string, Struct>(),
      head: string[] = []
    s = s.replace(/\bstruct\s+(\w+)\s*\{([^}]*)\}\s*;/g, (text, name: string, body: string) => {
      const fields = body
        .split(';')
        .filter((f) => f.trim())
        .flatMap((f) => {
          const [, type, list] = f.trim().match(/^(\w+)\s+([\s\S]+)$/)!
          return names(list).map((n): [string, string] => [type, n])
        })
      structs.set(name, fields)
      head.push(text)
      return ''
    })
    s = s.replace(
      /\blayout\s*\(\s*std140\s*\)\s*uniform\s+(\w+)\s*(\{[^}]*\}[^;]*;)/g,
      (_, name: string, body: string) => {
        let found = reflection.blocks.find((b) => b.name === name)
        if (!found)
          reflection.blocks.push((found = { name, binding: 2 + reflection.blocks.length, stages: 0 }))
        found.stages |= 1 << stage
        head.push(`layout(std140,set=0,binding=${found.binding}) uniform ${name} ${body}`)
        return ''
      },
    )
    s = s.replace(/\buniform\s+(\w+)\s+([^;{]+);/g, (_, type: string, list: string) => {
      for (const n of names(list)) {
        const name = bare(n)
        if (known.has(name)) continue
        known.add(name)
        if (!/sampler/.test(type)) {
          loose.push([type, n])
          continue
        }
        if (many(n) > 1) throw Error('A list of pictures cannot be moved to WebGPU: ' + n)
        maps.set(name, type)
        const at = pictureOf(name, type, stage, n.includes('['))
        if (needs && !needs.has(name)) continue
        head.push(
          `layout(set=1,binding=${at}) uniform ${plain(type)} ${name}_t;`,
          `layout(set=1,binding=${at + 1}) uniform ${samplerOf(type)} ${name}_s;`,
        )
      }
      return ''
    })
    if (needs) {
      // What nobody reads at the end of the numbers is not written down.
      while (loose.length && !needs.has(bare(loose[loose.length - 1][1]))) loose.pop()
      for (let i = head.length - 1; i >= 0; i--) {
        const name = head[i].match(/^\s*struct\s+(\w+)/)?.[1]
        if (name && !needs.has(name) && !loose.some(([type]) => type === name)) head.splice(i, 1)
      }
    }
    // One function at a time, as its own names may be those of pictures elsewhere.
    const functions: string[] = []
    for (let i = 0, deep = 0, from = 0; i <= s.length; i++) {
      if (s[i] === '{') deep++
      else if (i === s.length || (s[i] === '}' && !--deep)) {
        functions.push(s.slice(from, i + 1))
        from = i + 1
      }
    }
    s = functions
      .map((text) => {
        const own = new Map<string, string>()
        text = text.replace(
          /(\bin\s+)?\b([iu]?sampler\w+)\s+(\w+)(?=\s*[,)])/g,
          (_, _in, type: string, name: string) => {
            own.set(name, type)
            return `${plain(type)} ${name}_t,${samplerOf(type)} ${name}_s`
          },
        )
        const all = new Map([...maps].filter(([n]) => !own.has(n)))
        for (const [n, type] of own) all.set(n, type)
        for (const [name, type] of all) {
          if (!text.includes(name)) continue
          // A number of the same name somewhere in it: only what reads a picture is one.
          const alone = own.has(name) || !RegExp(`\\b(float|int|[iu]?vec\\d)\\s+${name}\\b`).test(text)
          text = text
            .replace(
              RegExp(`\\b(texelFetch|texelFetchOffset|textureSize)\\s*\\(\\s*${name}\\b`, 'g'),
              `$1(${name}_t`,
            )
            .replace(
              RegExp(`\\b(texture\\w*)\\s*\\(\\s*${name}(?:\\[\\s*0\\s*\\])?\\s*(?=,)`, 'g'),
              (all, call: string) =>
                call === 'textureSize' ? all : `${call}(${type}(${name}_t,${name}_s)`,
            )
          if (alone)
            text = text.replace(
              RegExp(`([(,]\\s*)${name}(?:\\[\\s*0\\s*\\])?(?=\\s*[,)])`, 'g'),
              `$1${name}_t,${name}_s`,
            )
        }
        return text
      })
      .join('')
    s = special(s, maps)
    // naga learns that a picture holds depths where it meets a comparison with it, and what it
    // read before that it takes for four numbers. So a single depth is read right after one,
    // which the card then leaves out, as nobody asks for its answer.
    for (const [name, type] of maps) {
      if (!type.endsWith('Shadow')) continue
      const read = RegExp(`\\btexelFetch\\s*\\(\\s*${name}_t\\s*,`, 'g')
      if (!read.test(s)) continue
      s = `
vec4 depth_${name}(ivec2 at,int level){
  float compared=textureLod(${type}(${name}_t,${name}_s),vec3(0.),0.);
  return texelFetch(${name}_t,at,level);
}
${s.replace(read, `depth_${name}(`)}`
    }
    // What arrives and what leaves. Matrices and lists go in parts.
    const before: string[] = [],
      after: string[] = []
    const place = (name: string, size: number) => {
      let at = between.get(name)
      if (at === undefined) {
        between.set(name, (at = next))
        next += size
      }
      return at
    }
    const passing = (said: string, way: string, type: string, list: string) =>
      names(list)
        .map((n) => {
          // Nothing sends it, so nothing reads it either.
          if (stage && !between.has(bare(n))) return `${type} ${n};`
          const kind =
            !/flat/.test(said) && (/centroid/.test(said) || covered.has(bare(n)))
              ? 'smooth centroid '
              : said
          const name = bare(n),
            columns = wide[type] ?? 1,
            array = n.includes('['),
            count = many(n)
          const start = place(name, columns * count)
          if (columns === 1 && !array) return `layout(location=${start}) ${kind}${way} ${type} ${n};`
          let text = `${type} ${n};`
          for (let i = 0; i < count; i++)
            for (let k = 0; k < columns; k++) {
              const part = `${name}_${i}_${k}`
              const inside = name + (array ? `[${i}]` : '') + (columns > 1 ? `[${k}]` : '')
              text += `\nlayout(location=${start + i * columns + k}) ${kind}${way} ${columns > 1 ? 'vec' + columns : type} ${part};`
              if (way === 'out') after.push(`${part}=${inside};`)
              else before.push(`${inside}=${part};`)
            }
          return text
        })
        .join('\n')
    const outside = (what: RegExp, make: (...m: string[]) => string) => {
      s = s.replace(what, (...m) => {
        const at = m.find((v) => typeof v === 'number') as unknown as number
        return isDeep(s, at) ? m[0] : '\n' + make(...m.slice(1))
      })
    }
    if (!stage) {
      outside(
        /(?<=^|[;}\n])\s*(flat\s+|smooth\s+|centroid\s+)?out\s+(\w+)\s+([^;(){}]+);/g,
        (kind = usual, type, list) =>
          alone || (taken && !taken.picked)
            ? names(list)
                .filter((name) => !needs || needs.has(bare(name)))
                .map((name) => `${type} ${name};`)
                .join('')
            : passing(kind, 'out', type, list),
      )
      let at = 0
      const read = whichRead ?? reached(s)
      outside(/(?<=^|[;}\n])\s*(?:layout\s*\([^)]*\)\s*)?in\s+(\w+)\s+([\w\s,]+);/g, (type, list) =>
        names(list)
          .map((name) => {
            const columns = wide[type]
            if (!read.has(name)) return needs ? '' : `${type} ${name};`
            reflection.attributes.push({ name, type, location: at })
            if (needs && !needs.has(name)) {
              at += columns ?? 1
              return ''
            }
            if (taken) {
              for (let k = 0; k < (columns ?? 1); k++)
                before.push(
                  `${name}${columns ? `[${k}]` : ''}=${lookUp(taken.reads.get(at)!, columns ? 'vec' + columns : type, taken.picked ? at++ : void at++)};`,
                )
              return `${type} ${name};`
            }
            const plus = whole.has(name + '+')
            if (plus || whole.has(name)) {
              const raw = type === 'float' ? (plus ? 'uint' : 'int') : (plus ? 'u' : 'i') + type
              before.push(`${name}=${type}(${name}_raw);`)
              return `${type} ${name};\nlayout(location=${at++}) in ${raw} ${name}_raw;`
            }
            if (!columns) return `layout(location=${at++}) in ${type} ${name};`
            let text = `${type} ${name};`
            for (let k = 0; k < columns; k++) {
              text += `\nlayout(location=${at++}) in vec${columns} ${name}_${k};`
              before.push(`${name}[${k}]=${name}_${k};`)
            }
            return text
          })
          .join('\n'),
      )
      // Pictures are kept as WebGL has them, the lowest row first, and only turned
      // when the page is shown. naga turns them, as Vulkan's are. Depth runs from 0.
      // Depth may also be kept the other way round, near at 1 and far at 0, where numbers are
      // finest: a small difference far away still counts. Working that out from z would bring
      // back what z had lost, so where a camera's matrix made the place, it comes from w.
      const { seen, text } = turning(s, source)
      s = text
      head.push(
        'layout(constant_id=7) const bool turned=false;',
        'layout(constant_id=8) const float nearer=0.;',
        'float moved_;',
      )
      before.push('moved_=0.;')
      after.push(
        seen
          ? `if(turned){mat4 m=projectionMatrix;bool sees=m[2][3]==-1.&&vec3(m[0][3],m[1][3],m[3][3])==vec3(0.)&&vec2(m[0][2],m[1][2])==vec2(0.);gl_Position.z=.5*(sees?(1.+m[2][2])*gl_Position.w-m[3][2]-moved_:gl_Position.w-gl_Position.z)+nearer*gl_Position.w;}else `
          : 'if(turned)gl_Position.z=.5*(gl_Position.w-gl_Position.z)+nearer*gl_Position.w;else ',
        'gl_Position.z=.5*(gl_Position.z+gl_Position.w);',
      )
      if (alone === 'pulled') {
        // Of the six corners of two triangles the first and the third say which one it is.
        after.push('triangle=int((all_+uint(all_%3u==2u))/3u);')
        // Which corner of which piece it is, from the list of blocks (`cornerOf` in shows.ts).
        // What a last block has too much falls together in one point.
        before.unshift(
          `all_=uint(gl_VertexIndex)+uint(gl_InstanceIndex)*${blockOf * inOneGo}u;` +
            `uint of_=5u*group_.x,end_=draws_[of_]+draws_[of_+2u],nth_=min(all_,end_-1u),block_=theirs[nth_/${blockOf}u],slot_=block_>>${blockBits},c_=(block_&${2 ** blockBits - 1}u)*${blockOf}u+nth_%${blockOf}u;` +
            `vec4 where_=texelFetch(slots_,ivec2(slot_&1023u,slot_>>10),0);if(c_>=uint(where_.w)||all_>=end_)c_=0u;` +
            `int at_=int(4u*uint(where_.y)+uint(where_.z)+(c_>>3));` +
            `corner_=int((slot_<<${own})|((heldAt_(at_)[(c_>>1)&3u]>>(16u*(c_&1u)))&65535u));`,
        )
      }
      if (alone === 'numbered') after.push('copy=gl_InstanceIndex;')
      if (taken) {
        head.push('uint copy_,vertex_,triangle_;')
        for (const i of new Set([...taken.reads.values()].map(({ buffer }) => buffer)))
          head.push(`layout(std430,set=3,binding=${i}) readonly buffer From${i}_{uint from${i}_[];};`)
        if (!taken.picked) {
          // Its triangles are counted here, for cards whose dots don't know theirs. See `Alone`
          // in shows.ts for what is told of the draw.
          head.push(
            'layout(std430,set=3,binding=13) readonly buffer Kept_{uint kept_[];};',
            'layout(std140,set=3,binding=14) uniform Its_{uvec4 its_[4];};',
            'layout(std430,set=3,binding=15) readonly buffer List_{uint list_[];};',
            'layout(location=0) flat out uint name_;',
          )
          before.unshift(
            'copy_=uint(gl_InstanceIndex);uint part_=0u;if(its_[2].y>0u){copy_=kept_[its_[2].x+copy_];part_=copy_>>28;copy_&=0xfffffffu;}vertex_=its_[1].y+uint(gl_VertexIndex);triangle_=uint(gl_VertexIndex)/3u;' +
              'if(its_[2].w>0u){vertex_=list_[gl_VertexIndex];triangle_=(vertex_>>16)+part_*(its_[3].w&65535u);vertex_=(vertex_&65535u)+part_*(its_[3].w>>16);}' +
              'else if(its_[1].x==4u)vertex_=list_[vertex_];' +
              'else if(its_[1].x==2u)vertex_=(list_[vertex_>>1]>>(16u*(vertex_&1u)))&65535u;',
          )
          after.push('name_=its_[0].x+copy_*its_[0].y+triangle_+1u;')
        } else {
          head.push(`layout(std140,set=3,binding=12) uniform Reads_{uvec4 reads_[${mostReads + 1}];};`)
          before.unshift(
            `copy_=uint(gl_VertexIndex)>>reads_[${mostReads}].x;vertex_=uint(gl_VertexIndex)&((1u<<reads_[${mostReads}].x)-1u);`,
          )
        }
      }
    } else {
      outside(
        /(?<=^|[;}\n])\s*(flat\s+|smooth\s+|centroid\s+)?in\s+(\w+)\s+([^;(){}]+);/g,
        (kind = usual, type, list) => passing(kind, 'in', type, list),
      )
      // What a program reads and writes of depth stays as WebGL has it.
      const reads = /\bgl_FragCoord\b(?!\s*\.\s*(?:x|y|w|xy)\b)/g
      const read = s.search(reads) >= 0,
        writes = /\bgl_FragDepth\b/.test(s)
      reflection.turns = read || writes
      if (reflection.turns) head.push('layout(constant_id=7) const bool turned=false;')
      if (read) {
        head.push('vec4 dot_;')
        before.push('dot_=gl_FragCoord;if(turned)dot_.z=1.-dot_.z;')
        s = s.replace(reads, 'dot_')
      }
      if (writes) after.push('if(turned)gl_FragDepth=1.-gl_FragDepth;')
      let first = true
      outside(/(?<=^|[;}\n])\s*(layout\s*\([^)]*\)\s*)?out\s+vec4\s+(\w+)\s*;/g, (where, name) => {
        const at = +(where?.match(/\d+/)?.[0] ?? 0)
        if (!where && !first) throw Error('Two outputs without a place')
        first = false
        reflection.outputs = Math.max(reflection.outputs, at + 1)
        if (covers && !at)
          after.push(`covered=uint(dot(step(vec4(.2,.4,.6,.8),vec4(${name}.a)),vec4(1.,2.,4.,8.))+.5);`)
        return `layout(location=${at}) out vec4 ${name};${covers && !at ? 'layout(location=15) out uint covered;' : ''}`
      })
    }
    s =
      s.replace(/\bvoid\s+main\s*\(\s*(void)?\s*\)/, 'void joined_main()') +
      `\nvoid main(){${before.join('')}joined_main();${after.join('')}}`
    // One number says which draw of a list it is and which copy.
    const listing = /\bgl_DrawID\b/.test(s)
    const pulled = alone === 'pulled' && !stage
    if (listing) reflection.lists = true
    s = s
      .replace(
        /\bgl_VertexID\b/g,
        pulled ? 'corner_' : taken && !stage ? 'int(vertex_)' : 'gl_VertexIndex',
      )
      .replace(
        /\bgl_InstanceID\b/g,
        // A list in blocks is drawn as copies of the same numbers, which stand for no copies.
        pulled
          ? '0'
          : listing
            ? '(gl_InstanceIndex&65535)'
            : taken && !stage
              ? 'int(copy_)'
              : 'gl_InstanceIndex',
      )
      .replace(/\bgl_DrawID\b/g, pulled ? 'listed' : '(gl_InstanceIndex>>16|listed)')
    const numbersOf = (loose: Struct, stage: number) =>
      loose.length
        ? `layout(std140,set=0,binding=${stage}) uniform Loose${stage || ''}{\n${loose
            .map(([type, n]) => (type === 'bool' ? `int ${bare(n)}_b;` : `${type} ${n};`))
            .join('\n')}\n};\n${loose
            .filter(([type]) => type === 'bool')
            .map(([, n]) => `#define ${bare(n)} (${bare(n)}_b!=0)`)
            .join('\n')}\n`
        : ''
    let block: string
    if (both) {
      // The numbers of both stages, each at its own place. What both have is read from the first.
      const has = new Set(both[0].map(([, n]) => bare(n)))
      const rest = both[1].map(([type, n]): [string, string] => [
        type,
        has.has(bare(n)) ? n.replace(/^\w+/, '$&_too') : n,
      ])
      for (const [, n] of rest) has.add(bare(n))
      for (const [, n] of loose)
        if (!has.has(bare(n))) throw new KeepsDots('A corner needs a number that no stage has: ' + n)
      block = stage ? '' : numbersOf(both[0], 0) + numbersOf(rest, 1)
    } else {
      declared.push(loose)
      reflection.loose.push(layOut(loose, structs))
      block = numbersOf(loose, stage)
    }
    const structsFirst = [...head].sort((a, b) => +/^struct/.test(b) - +/^struct/.test(a))
    // Which draw it is comes from here when copies have attributes of their own, as
    // those are then counted from the first.
    const number =
      (listing ? 'layout(set=2,binding=0) uniform List{int listed;};\n' : '') +
      (pulled
        ? 'layout(std140,set=3,binding=0) uniform Group_{uvec4 group_;};\nlayout(std430,set=3,binding=1) readonly buffer Draws_{uint draws_[];};\nuint all_;\nlayout(std430,set=3,binding=2) readonly buffer Theirs{uint theirs[];};\nlayout(set=3,binding=3) uniform texture2D slots_;\n' +
          shelfNames('held_')
            .map((name, i) => `layout(set=3,binding=${4 + i}) uniform utexture2D ${name};\n`)
            .join('') +
          shelfRead('heldAt_', 'held_') +
          '\nint corner_;\nlayout(location=0) flat out int triangle;\n'
        : '') +
      (alone === 'numbered' && !stage ? 'layout(location=0) flat out int copy;\n' : '')
    const text = `#version 450\n#extension GL_EXT_samplerless_texture_functions : enable\n${number}${structsFirst.join('\n')}\n${block}${s}`
    // The same words are the same program, however they were spaced.
    return needs ? text.replace(/[ \t]+/g, ' ').replace(/ ?\n\s*/g, '\n') : text
  }
  const texts: [string, string] = [plainly(vertex), plainly(fragment)]
  // What is drawn bare has no finish at all, but finds its numbers in the same places.
  const atItsCorners =
    !probe?.atDots && /^\s*#define FINISH_AT_CORNERS\b/m.test(fragment) && atCorners(...texts)
  const isBare = alone || (taken && !taken.picked)
  const [first, second] =
    atItsCorners && !isBare ? atItsCorners : lean && !atItsCorners ? leaner(...texts, !!usual) : texts
  reflection.small = !atItsCorners && mayBeSmall(vertex, fragment, texts)
  // A corner may ask where its dot lies when no dot does.
  const lies = reflection.small && !/\buniform\s+vec4\s+dotView\b/.test(first + second)
  // Its numbers and attributes keep the places that the whole program gives them.
  const only = isBare ? placed(first) : undefined
  if (only) whichRead = reached(first)
  const stages = [
    convert(only?.text ?? first, 0, only?.needs),
    convert((lies ? 'uniform vec4 dotView;\n' : '') + second, 1),
  ]
  if (way !== 'small') return { stages, reflection }
  // The same finish at the corners, with all its numbers and pictures where the usual one has them.
  const finely = finelySmall.test(fragment)
  const small = atCorners(
    texts[0],
    plainly(
      fragment.replace(finely ? finelySmall : /^(?=#(?!version))/m, '#define FINISH_AT_CORNERS\n'),
    ),
    !finely,
  )
  if (!small) throw new KeepsDots('A finish that asks for it cannot be laid on at the corners')
  both = declared
  between.clear()
  next = 0
  const { attributes } = reflection
  const pictures = reflection.pictures.length
  reflection.attributes = []
  const corners = [convert(small[0], 0), convert(small[1], 1)]
  if (
    reflection.pictures.length > pictures ||
    String(attributes.map((a) => a.name)) !== String(reflection.attributes.map((a) => a.name))
  )
    throw new KeepsDots('A finish at the corners reads what the usual one does not')
  return { stages: corners, reflection }
}
