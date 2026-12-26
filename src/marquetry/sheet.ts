import * as T from 'three'

const include = /^[ \t]*#include +<([\w\d./]+)>/gm
const chunks = T.ShaderChunk as Record<string, string>
// A shader with everything that it includes written out.
const whole = (text: string): string => text.replace(include, (_all, name) => whole(chunks[name]))

// The vertices of joined shapes in one picture instead of lists that the card
// reads by itself. Then a corner can say more than which vertex it is, such as
// which piece it belongs to, and pieces need no call of their own (pool.ts).
// Every number keeps the form it has in its list, bit by bit.
type Field = { name: string; word: number; size: number; type: string; one: number }
export type Layout = { fields: Field[]; texels: number }
export type Sheet = { layout: Layout; data: Uint32Array<ArrayBuffer>; texture?: T.ExternalTexture }

export const across = 8192
const types: Record<string, [type: string, one: number]> = {
  Float32Array: ['float', 1],
  Uint32Array: ['uint', 1],
  Int16Array: ['short', 32767],
  Uint16Array: ['ushort', 65535],
  Int8Array: ['byte', 127],
  Uint8Array: ['ubyte', 255],
  Uint8ClampedArray: ['ubyte', 255],
}
const wordsOf = ({ itemSize, array }: T.BufferAttribute) =>
  Math.ceil((itemSize * array.BYTES_PER_ELEMENT) / 4)

/** Take the vertex lists of a shape into a sheet. */
export function sheetOf(g: T.BufferGeometry): Sheet {
  const lists = Object.entries(g.attributes as Record<string, T.BufferAttribute>)
    .filter(([, a]) => !(a instanceof T.InstancedBufferAttribute))
    .sort(([a], [b]) => +(b === 'position') - +(a === 'position') || (a < b ? -1 : 1))
  let word = 0
  const fields = lists.map(([name, a]): Field => {
    const [type, one] =
      a instanceof T.Float16BufferAttribute ? ['half', 1] : types[a.array.constructor.name]
    const field = { name, word, size: a.itemSize, type, one: a.normalized ? one : 1 }
    word += wordsOf(a)
    return field
  })
  const texels = Math.ceil(word / 4)
  const vertices = g.attributes.position.count
  const row = 4 * texels
  const long = Math.max(1, vertices * texels)
  const data = new Uint32Array(4 * (long < across ? long : across * Math.ceil(long / across)))
  const bytes = new Uint8Array(data.buffer)
  lists.forEach(([, a], k) => {
    const words = wordsOf(a),
      at = fields[k].word
    const from = new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength)
    const each = a.itemSize * a.array.BYTES_PER_ELEMENT
    // Whole words copy faster, but only a list that begins at one can be read so.
    if (each === 4 * words && a.array.byteOffset % 4 === 0) {
      const own = new Uint32Array(a.array.buffer, a.array.byteOffset, vertices * words)
      for (let i = 0, to = at, v = 0; i < vertices; i++, to += row)
        for (let w = 0; w < words; w++) data[to + w] = own[v++]
    } else
      for (let i = 0; i < vertices; i++)
        for (let b = 0; b < each; b++) bytes[4 * (i * row + at) + b] = from[i * each + b]
  })
  return { layout: { fields, texels }, data }
}

export const nameOf = ({ fields }: Layout) =>
  fields.map(({ name, size, type, one }) => name + type + size + (one > 1)).join()

// What three.js declares for a finish by itself.
const known: Record<string, string> = {
  position: 'vec3',
  normal: 'vec3',
  uv: 'vec2',
  uv1: 'vec2',
  uv2: 'vec2',
  uv3: 'vec2',
  tangent: 'vec4',
}
/** What a shader for several finishes calls a tone with its opacity, where others have none. */
export const toneOfFour = 'color4'
const parts = 'xyzw'
const read: Record<string, (i: string) => string> = {
  uint: (i) => `float(${i})`,
  float: (i) => `uintBitsToFloat(${i})`,
  short: (i) => `float((int(${i})<<16)>>16)`,
  ushort: (i) => `float(${i}&65535u)`,
  byte: (i) => `float((int(${i})<<24)>>24)`,
  ubyte: (i) => `float(${i}&255u)`,
}
const bits: Record<string, number> = { short: 16, ushort: 16, byte: 8, ubyte: 8 }
function numbers({ word, size, type, one }: Field) {
  const wordAt = (w: number) => `joinedWords${(word + w) >> 2}.${parts[(word + w) & 3]}`
  return Array.from({ length: 4 }, (_, k) => {
    if (k >= size) return k === 3 && size ? '1.' : '0.'
    if (type === 'half') return `unpackHalf2x16(${wordAt(k >> 1)}).${parts[k & 1]}`
    const wide = bits[type] ?? 32
    const shift = (k * wide) % 32
    const text = read[type](
      shift ? `(${wordAt(Math.floor((k * wide) / 32))}>>${shift})` : wordAt(Math.floor((k * wide) / 32)),
    )
    return one > 1 ? `max(${text}/${one}.,-1.)` : text
  })
}
/** How the corners of a shape lie, and what each of its copies carries. */
export type Laid = { layout: Layout; own?: { name: string; size: number } }
/** Tells apart what would be looked up differently. */
export const nameOfLaid = ({ layout, own }: Laid) => nameOf(layout) + (own ? own.name + own.size : '')
/**
 * Have a vertex shader look its numbers up in a sheet. The answer goes before
 * the shader and into its start, where `joinedVertex` holds the number of the vertex.
 */
export function lookUp(text: string, layout: Layout) {
  const names = layout.fields.map(({ name }) => name)
  return lookUpIn(text, [{ layout }], names, known)
}
/**
 * The same for a shader of several finishes, whose shapes lie in several ways. `joinedLaid`
 * tells which. Numbers that a shape lacks are 0, and its finish doesn't read them.
 */
export function lookUpAny(text: string, laid: readonly Laid[]) {
  const types = { ...known, color: 'vec3', [toneOfFour]: 'vec4' }
  const declared = [
    ...text.matchAll(/^[ \t]*attribute\s+(?:(?:high|medium|low)p\s+)?\w+\s+([\w\s,]+);/gm),
  ].flatMap(([, names]) => names.split(',').map((name) => name.trim()))
  const names = [...declared, ...Object.keys(types)].filter((name) => !/^instance/.test(name))
  const found = lookUpIn(text, laid, [...new Set(names)], types)
  if (laid.length > 1) found.head += 'uniform int joinedLaid;\n'
  return found
}
function lookUpIn(
  text: string,
  laid: readonly Laid[],
  names: readonly string[],
  types: Record<string, string>,
) {
  let head = ''
  const loads = laid.map(({ layout }) => {
    let load = ''
    for (let t = 0; t < layout.texels; t++)
      load += `uvec4 joinedWords${t}=joinedCorner(joinedVertex,${t});\n`
    return load
  })
  for (const name of names) {
    if (!new RegExp(`\\b${name}\\b`).test(whole(text))) continue
    let type = types[name]
    text = text.replace(
      new RegExp(
        `\\b(?:attribute|in)(\\s+(?:(?:high|medium|low)p\\s+)?(\\w+)\\s+)([^;(){}]*\\b${name}\\b[^;(){}]*);`,
      ),
      (_all, kind: string, found: string, names: string) => {
        type = found
        const rest = names.split(',').filter((other) => other.trim() !== name)
        return rest.length ? 'attribute' + kind + rest + ';' : ''
      },
    )
    const set = ({ layout, own }: Laid, type: string) => {
      const size = type === 'float' ? 1 : +type.slice(3)
      if (own?.name === name)
        return own.size === size
          ? `joinedOwn.${'rgba'.slice(0, size)}`
          : `${type}(${Array.from({ length: size }, (_, k) => (k < own.size ? 'joinedOwn.' + 'rgba'[k] : '0.'))})`
      const field = layout.fields.find((one) => one.name === (name === toneOfFour ? 'color' : name))
      return `${type}(${field ? numbers(field).slice(0, size) : '0.'})`
    }
    // Three gives a tone three or four numbers.
    if (!type && name === 'color') {
      head += `#ifdef USE_COLOR_ALPHA\n vec4 joinedIn_color;\n#else\n vec3 joinedIn_color;\n#endif\n#define color joinedIn_color\n`
      laid.forEach((one, i) => {
        loads[i] +=
          `#ifdef USE_COLOR_ALPHA\n joinedIn_color=${set(one, 'vec4')};\n#else\n joinedIn_color=${set(one, 'vec3')};\n#endif\n`
      })
      continue
    }
    if (!type) continue
    // A finish may give the name another meaning, such as a finer picture.
    text = text.replace(
      new RegExp(`#define[ \\t]+${name}[ \\t]+([^\\n]*)`),
      (_all, value: string) =>
        `#undef ${name}\n#define ${name} ${value.replace(new RegExp(`\\b${name}\\b`, 'g'), `joinedIn_${name}`)}`,
    )
    head += `${type} joinedIn_${name};\n#define ${name} joinedIn_${name}\n`
    laid.forEach((one, i) => (loads[i] += `joinedIn_${name}=${set(one, type)};\n`))
  }
  const load =
    loads.length === 1
      ? loads[0]
      : loads.map((load, i) => `${i ? 'else ' : ''}if(joinedLaid==${i}){\n${load}}\n`).join('')
  return { text, head, load }
}
