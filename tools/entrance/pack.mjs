// Turns a record of all that the card was told for the view from the entrance into small files
// (src/loading/entrance): pictures that a file of the site decodes to, to the last dot, are named by
// that file, and all else is written in as few bytes as it comes back from unchanged.
//   node tools/entrance/pack.mjs <folder of the record> <folder for the files> [found.json]
import { createHash } from 'node:crypto'
import { closeSync, mkdirSync, openSync, readFileSync, writeFileSync, writeSync } from 'node:fs'
import { join } from 'node:path'
import { constants, gzipSync } from 'node:zlib'
import { write } from '../../src/loading/entrance/numbers.ts'
import { drawnOf } from '../../src/loading/entrance/eye.ts'
import { farOf, lastOf, lensOf, sceneOf } from './lens.mjs'
import { asideOf, namesOf } from './aside.mjs'
import { neededOf } from './needed.mjs'
import { recordOf } from './read.mjs'

const [from, to, matched] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const record = recordOf(from)
const found = matched ? JSON.parse(readFileSync(matched)) : {}
const { canvas, bytesOf } = record
const size = [canvas.width, canvas.height]
const all = { objects: record.objects, frame: record.frames.at(-1) }
const far = farOf(all)
const last = lastOf(all)
const { objects, frame } = neededOf({
  ...all,
  keeps: [...last.flat(), ...(far ? [far.id, far.depth] : [])],
  sizes: [size, sceneOf(all)].map(String),
})

/** Bytes a number and numbers a dot. */
const kinds = {
  rgba8unorm: [1, 4],
  'rgba8unorm-srgb': [1, 4],
  r8unorm: [1, 1],
  rg8unorm: [1, 2],
  rgba16float: [2, 4],
  rg16float: [2, 2],
  rg16uint: [2, 2],
  r16uint: [2, 1],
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

const { found: names, lists } = namesOf(objects, frame)
/**
 * What the card works out for each picture anew: what a step writes that looks for the pieces in
 * view. The lists of corners are not among it, as some of them stand there from the beginning.
 * With `--whole` it stays in.
 */
const madeAnew = new Set(
  process.argv.includes('--whole')
    ? []
    : lists.filter(([name]) => ['seen', 'work', 'rows'].includes(name)).map(([, id]) => id),
)
const used = process.argv.find((a) => a.startsWith('--used='))
const {
  laid = (_, bytes) => bytes,
  placed,
  held: together,
} = used
  ? asideOf({ found: names, objects, whole: record.wholeOf, file: readFileSync(used.slice(7)) })
  : {}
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
const { limits, at: places } = record
const order = record.order.filter((id) => objects[id])
/** What a buffer held before the picture, for the numbers that it leaves alone. */
let lately
function held(id, at, many) {
  const part = record.parts.find((p) => p.id === id && at >= p.at && at + many <= p.at + p.bytes)
  if (!part) return
  if (lately?.part !== part) lately = { part, bytes: bytesOf(part) }
  return lately.bytes.subarray(at - part.at, at - part.at + many)
}
const lens = lensOf({ objects, frame, runs: places, data: record.data, held, size, far })
/** Pictures as large as the screen or the scene hold what was drawn before, and are drawn anew. */
const drawnAnew = new Set()
{
  const sizes = [size, drawnOf(size, lens.eye.across)].map(String)
  for (const id of order) {
    const { kind, args } = objects[id]
    if (kind === 'texture' && args[0].usage & 16 && sizes.includes(String(args[0].size.slice(0, 2))))
      drawnAnew.add(id)
    if (id === far?.id) drawnAnew.add(id)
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
/** Some rows at a time. */
function* rowsOf({ id, size: [wide, high], bytes }) {
  const row = 16 * wide
  for (let y = 0; y < high; y += 256) {
    const some = Math.min(256, high - y)
    yield [bytes.subarray(y * row, (y + some) * row), { id, mip: 0, z: 0, y, row, size: [wide, some] }]
  }
}
function add([bytes, own]) {
  const how = writtenOf(own, bytes)
  const packed = how ? write(bytes, how) : bytes
  puts.push({ ...own, ...(how && { how }), in: [groups.length, open.many, packed.length] })
  open.parts.push(packed)
  open.puts.push([own.id, packed.length])
  open.many += packed.length
  if (open.many > 8e6) close()
}
if (together) {
  objects[together.id].args[0].size = together.size
  for (const one of rowsOf(together)) add(one)
}
for (const part of record.parts) {
  if (part.id === together?.id || !objects[part.id] || drawnAnew.has(part.id)) continue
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
  for (const one of squares
    ? mended(put, bytesOf(part), squares.mends)
    : filled(put, laid(part, bytesOf(part))))
    add(one)
}
close()
if (placed) puts.push({ id: names.table, copies: names.copies })
closeSync(out)
const data = gzipSync(record.data, { level: 9 })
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
  frame,
  last,
  far,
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
    `${id} ${format ?? 'buffer'} ${size} ${MB(many)} ${JSON.stringify(puts.find((p) => p.id === +id && 'in' in p).how ?? 'plain')}`,
  )
}
console.log(createHash('sha1').update(text).digest('hex').slice(0, 12))
