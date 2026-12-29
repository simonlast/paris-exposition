// Turns a record of all that the card was told for the view from the entrance into small files
// (src/loading/entrance): pictures that a file of the site decodes to, to the last dot, are named by
// that file, and all else is written in as few bytes as it comes back from unchanged.
//   node tools/entrance/pack.mjs <folder of the record> <folder for the files> [found.json]
import { createHash } from 'node:crypto'
import { closeSync, mkdirSync, openSync, readFileSync, writeFileSync, writeSync } from 'node:fs'
import { join } from 'node:path'
import { constants, gzipSync } from 'node:zlib'
import { write } from '../../src/loading/entrance/numbers.ts'
import { lastOf, lensOf } from './lens.mjs'
import { recordOf } from './read.mjs'

const [from, to, matched] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const record = recordOf(from)
const found = matched ? JSON.parse(readFileSync(matched)) : {}
const { objects, canvas, bytesOf } = record

/** Bytes a number and numbers a dot. */
const kinds = {
  rgba8unorm: [1, 4],
  'rgba8unorm-srgb': [1, 4],
  r8unorm: [1, 1],
  rg8unorm: [1, 2],
  rgba16float: [2, 4],
  rg16float: [2, 2],
  rg16uint: [2, 2],
  depth16unorm: [2, 1],
  depth32float: [4, 1],
  r32float: [4, 1],
  rg11b10ufloat: [4, 1],
  rgba32float: [4, 4],
  rgba32uint: [4, 4],
}
const quick = { level: constants.Z_BEST_SPEED }
/** A few pieces out of the middle that stand for the whole. */
const sample = (bytes, row) => {
  if (bytes.length < 4 * row * 64 || bytes.length < 1 << 19) return bytes
  const some = row * Math.max(1, Math.round(60000 / row))
  const starts = [0.2, 0.45, 0.7].map((x) => row * Math.floor((x * bytes.length) / row))
  return Buffer.concat(starts.map((at) => bytes.subarray(at, at + some)))
}
function shortest(bytes, ways) {
  let best
  for (const how of [undefined, ...ways]) {
    const row = how ? how.size * how.across * how.wide : 4
    if (bytes.length % row) continue
    const some = sample(bytes, row)
    const many = gzipSync(how ? write(some, how) : some, quick).length
    // The plain one is the quickest to read.
    if (!best || many < 0.93 * best.many) best = { how, many }
  }
  return best.how
}
function writtenOf(put, bytes) {
  const o = objects[put.id]
  if (o.kind === 'buffer') {
    const rows = [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 16, 20]
    return shortest(
      bytes,
      rows.map((across) => ({ size: 4, across, wide: 1, by: 'above' })),
    )
  }
  const [size, across] = kinds[o.args[0].format]
  const way = { size, across, wide: put.row / (size * across), by: 'corner' }
  const ways = [way, { ...way, by: 'none' }]
  if (size > 1 && size < 4) {
    const n = new Uint16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length))
    const list = new Set(n).size
    if (list <= 256) return { ...way, list: list * size }
  }
  return shortest(bytes, ways)
}

// Pictures as large as the screen hold what was drawn before, and are drawn anew.
const drawnAnew = (id) => {
  const { size } = objects[id].args[0]
  return objects[id].kind === 'texture' && size[0] === canvas.width && size[1] === canvas.height
}
/**
 * What the card works out for each picture anew: what a step writes that looks for the pieces in
 * view. The lists of corners are not among it, as some of them stand there from the beginning.
 * With `--whole` it stays in.
 */
const madeAnew = new Set()
/** The buffers of all copies and of all pieces, as the step that chooses names them. */
const tables = new Map()
{
  const see = (commands, state) => {
    for (const [name, args, inner] of commands) {
      if (inner) see(inner, { groups: [] })
      else if (name === 'setPipeline') state.pipeline = args[0].$
      else if (name === 'setBindGroup') state.groups[args[0]] = args[1]?.$
      else if (name.startsWith('dispatch')) {
        const { compute } = objects[state.pipeline].args[0]
        const { code } = objects[compute.module.$].args[0]
        for (const [, group, binding, access, name] of code.matchAll(
          /@group\((\d+)\)\s*@binding\((\d+)\)\s*var<storage,\s*(read|read_write)>\s*(\w+)/g,
        )) {
          const entry = objects[state.groups[group]].args[0].entries.find((e) => e.binding === +binding)
          if (!entry) continue
          const { $: id } = entry.resource.buffer
          if (access === 'read') {
            if (/read_write>\s*seen/.test(code) && ['copies', 'pieces'].includes(name))
              tables.set(id, name)
          } else if (lists.includes(name) && !process.argv.includes('--whole')) madeAnew.add(id)
        }
      }
    }
  }
  const lists = ['seen', 'work', 'rows']
  for (const [name, args] of record.frames.at(-1))
    if (name === 'submit') for (const id of args) see(objects[id].cmds, { groups: [] })
}
/**
 * What is never chosen around the entrance (around.mjs) is laid aside: a copy without a size, and a
 * piece whose ball is in no view. Both are passed over, and take no room when zipped.
 */
const used = process.argv.find((a) => a.startsWith('--used='))
const aside = new Map()
if (used) {
  const file = readFileSync(used.slice(7))
  const words = new Uint32Array(file.buffer.slice(file.byteOffset, file.byteOffset + file.length))
  const [many] = words
  const bits = { copies: words.subarray(1, 1 + many), pieces: words.subarray(1 + many) }
  for (const [id, name] of tables) aside.set(id, { each: name === 'copies' ? 64 : 32, bits: bits[name] })
}
const nowhere = new Uint8Array(Float32Array.of(0, 0, 0, -1e9, 0, 0, 0, 0).buffer)
function laid(part, bytes) {
  const { each, bits } = aside.get(part.id) ?? {}
  if (!each) return bytes
  for (let i = 0; i < bytes.length / each; i++) {
    const n = part.at / each + i
    if ((bits[n >> 5] >>> (n & 31)) & 1) continue
    bytes.fill(0, i * each, (i + 1) * each)
    if (each === 32) bytes.set(nowhere, i * each)
  }
  return bytes
}
/** Only the rows of a picture, or the stretches of a buffer, in which there is anything. A new one is all nought. */
function* filled(put, bytes) {
  const row = put.row ?? 65536
  const many = Math.ceil(bytes.length / row)
  const any = (y) => bytes.subarray(y * row, (y + 1) * row).some((x) => x)
  if (objects[put.id].args[0].format?.startsWith('depth')) return yield [bytes, put]
  for (let y = 0; y < many; y++) {
    if (!any(y)) continue
    const first = y
    // A row or two without anything are cheaper than another part.
    let last = y
    while (y + 1 < many && y - last < 4) if (any(++y)) last = y
    const part = bytes.subarray(first * row, (last + 1) * row)
    yield [
      part,
      put.at === undefined
        ? { ...put, y: put.y + first, size: [put.size[0], last + 1 - first] }
        : { ...put, at: put.at + first * row },
    ]
    y = last
  }
}
/** The places where a shadow map isn't what its files say. */
function* mended(put, bytes, mends) {
  const size = 64
  for (const [x, y] of mends) {
    const part = new Uint8Array(2 * size * size)
    for (let v = 0; v < size; v++) {
      const from = (y + v) * put.row + 2 * x
      part.set(bytes.subarray(from, from + 2 * size), 2 * size * v)
    }
    yield [part, { ...put, x, y, row: 2 * size, size: [size, size], late: true }]
  }
}
mkdirSync(to, { recursive: true })
const out = openSync(join(to, 'entrance.bin'), 'w')
const puts = [],
  files = [],
  groups = [],
  spent = {}
let open = { puts: [], parts: [], many: 0 },
  at = 0
const close = () => {
  if (!open.many) return
  const zip = gzipSync(Buffer.concat(open.parts), { level: 9 })
  writeSync(out, zip)
  for (const [id, many] of open.puts) spent[id] = (spent[id] ?? 0) + (zip.length * many) / open.many
  groups.push([at, zip.length])
  at += zip.length
  open = { puts: [], parts: [], many: 0 }
}
let made = 0
for (const part of record.parts) {
  if (drawnAnew(part.id)) continue
  const file = found[`${part.id} ${part.z}`]
  if (file) {
    // The steps down are made from it.
    if (part.mip || part.y) continue
    const [name, y, flip] = file
    if (!files.includes(name)) files.push(name)
    puts.push({ id: part.id, z: part.z, size: part.size, file: files.indexOf(name), y, flip })
    made++
    continue
  }
  if (madeAnew.has(part.id)) continue
  const { zip: _, from: __, bytes: ___, ...put } = part
  const squares = !part.mip && found.squares?.[part.id]
  if (squares)
    squares.files.forEach((name, i) => {
      const { size, wide } = squares
      puts.push({
        ...{ id: part.id, square: files.push(name) - 1, size },
        ...{ x: (i * size) % wide, y: Math.floor((i * size) / wide) * size },
      })
      made++
    })
  for (const [bytes, own] of squares
    ? mended(put, bytesOf(part), squares.mends)
    : filled(put, laid(part, bytesOf(part)))) {
    const how = writtenOf(own, bytes)
    const packed = how ? write(bytes, how) : bytes
    puts.push({ ...own, ...(how && { how }), in: [groups.length, open.many, packed.length] })
    open.parts.push(packed)
    open.puts.push([part.id, packed.length])
    open.many += packed.length
    if (open.many > 8e6) close()
  }
}
close()
closeSync(out)
const { limits, order, frames, at: places } = record
const data = gzipSync(record.data, { level: 9 })
/** What a buffer held before the picture, for the numbers that it leaves alone. */
let last
function held(id, at, many) {
  const part = record.parts.find((p) => p.id === id && at >= p.at && at + many <= p.at + p.bytes)
  if (!part) return
  if (last?.part !== part) last = { part, bytes: bytesOf(part) }
  return last.bytes.subarray(at - part.at, at - part.at + many)
}
const size = [canvas.width, canvas.height]
const lens = lensOf({ objects, frame: frames.at(-1), runs: places, data: record.data, held, size })
// The page asks for whatever the card can do. A card that lacks what nothing here uses will do.
const uses = (kind, what) =>
  Object.values(objects).some((o) => o.kind === kind && what.test(o.args[0].format ?? o.args[0].code))
const spare = {
  'texture-compression-bc': !uses('texture', /^bc\d/),
  'primitive-index': !uses('ShaderModule', /primitive_index/),
}
const features = record.features.filter((f) => !spare[f])
const told = {
  features,
  limits,
  canvas,
  objects,
  order,
  frame: frames.at(-1),
  last: lastOf({ objects, frame: frames.at(-1) }),
  places,
  lens,
  puts,
  files,
  groups,
}
const text = gzipSync(JSON.stringify(told), { level: 9 })
writeFileSync(join(to, 'entrance.json.gz'), text)
writeFileSync(join(to, 'entrance.data.gz'), data)
const MB = (n) => (n / 1e6).toFixed(2)
console.log(
  `${made} pictures from ${files.length} files, ${puts.length - made} other parts in ${groups.length} groups`,
)
console.log(`${MB(at)} MB, ${MB(text.length)} of commands, ${MB(data.length)} of numbers`)
for (const [id, many] of Object.entries(spent)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 24)) {
  const { size, format } = objects[id].args[0]
  console.log(
    `${id} ${format ?? 'buffer'} ${size} ${MB(many)} ${JSON.stringify(puts.find((p) => p.id === +id).how ?? 'plain')}`,
  )
}
console.log(createHash('sha1').update(text).digest('hex').slice(0, 12))
