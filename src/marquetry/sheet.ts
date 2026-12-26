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

export const across = 4096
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
  const data = new Uint32Array(4 * across * Math.max(1, Math.ceil((vertices * texels) / across)))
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
/**
 * Have a vertex shader look its numbers up in a sheet. The answer goes before
 * the shader and into its start, where `joinedVertex` holds the number of the vertex.
 * `spare`: the shader is for several finishes, some of which need numbers that this shape lacks.
 * They are 0 and nobody reads them.
 */
export function lookUp(text: string, { fields, texels }: Layout, spare = false) {
  let head = '',
    load = ''
  for (let t = 0; t < texels; t++) load += `uvec4 joinedWords${t}=joinedCorner(joinedVertex,${t});\n`
  const others: Field[] = []
  if (spare) {
    const declared = [
      ...text.matchAll(/^[ \t]*attribute\s+(?:(?:high|medium|low)p\s+)?\w+\s+([\w\s,]+);/gm),
    ].flatMap(([, names]) => names.split(',').map((name) => name.trim()))
    const there = new Set(fields.map(({ name }) => name))
    for (const name of new Set([...declared, ...Object.keys(known), 'color']))
      if (!there.has(name) && !/^instance/.test(name))
        others.push({ name, word: 0, size: 0, type: 'float', one: 1 })
  }
  for (const field of [...fields, ...others]) {
    const { name } = field
    if (!new RegExp(`\\b${name}\\b`).test(whole(text))) continue
    let type = known[name]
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
    const list = numbers(field)
    const set = (type: string) => {
      const size = type === 'float' ? 1 : +type.slice(3)
      return `${type}(${list.slice(0, size)})`
    }
    // Three gives a tone three or four numbers.
    if (!type && name === 'color') {
      head += `#ifdef USE_COLOR_ALPHA\n vec4 joinedIn_color;\n#else\n vec3 joinedIn_color;\n#endif\n#define color joinedIn_color\n`
      load += `#ifdef USE_COLOR_ALPHA\n joinedIn_color=${set('vec4')};\n#else\n joinedIn_color=${set('vec3')};\n#endif\n`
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
    load += `joinedIn_${name}=${set(type)};\n`
  }
  return { text, head, load }
}
