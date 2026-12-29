// Whether all that comes back from the files of an entrance is what the record had, byte for byte. Pictures of
// the site's own files, and the steps down that are made from them, are read back from the card.
//   node tools/entrance/check.mjs <folder of the record> <folder of the files> <folder of the site's pictures> [--used=used.bin]
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { read } from '../../src/loading/entrance/numbers.ts'
import { asideOf, namesOf } from './aside.mjs'
import { closed, openBrowser } from './browser.mjs'
import { recordOf } from './read.mjs'
import { serve } from './serve.mjs'

const [, , from, to, pictures] = process.argv
const record = recordOf(from)
const { bytesOf, wholeOf, objects } = record
// What is never seen from there was laid aside.
const used = process.argv.find((a) => a.startsWith('--used='))
const { laid = (_, bytes) => bytes, held } = used
  ? asideOf({
      ...{ objects, whole: wholeOf, file: readFileSync(used.slice(7)) },
      found: namesOf(objects, record.frames.at(-1)).found,
    })
  : {}
const told = JSON.parse(gunzipSync(readFileSync(join(to, 'entrance.json.gz'))))
const packed = readFileSync(join(to, 'entrance.bin'))
const nameOf = ({ id, at, mip, z, y }) => [id, at, mip, z, y].join()
const parts = new Map()
for (const part of record.parts) {
  if (!parts.has(part.id)) parts.set(part.id, [])
  parts.get(part.id).push(part)
}
let last
/** The same bytes in the record. */
function was(put, many) {
  if (put.id === held?.id) return held.bytes.subarray(put.y * put.row, put.y * put.row + many)
  const part = parts
    .get(put.id)
    .find((p) =>
      put.at === undefined
        ? p.mip === put.mip && p.z === put.z && put.y >= p.y && put.y < p.y + p.size[1]
        : put.at >= p.at && put.at < p.at + p.bytes,
    )
  if (last?.part !== part) last = { part, bytes: laid(part, bytesOf(part)) }
  if (put.x !== undefined)
    return Buffer.concat(
      Array.from({ length: put.size[1] }, (_, v) => {
        const from = (put.y + v) * part.row + (part.row / part.size[0]) * put.x
        return last.bytes.subarray(from, from + put.row)
      }),
    )
  const from = put.at === undefined ? (put.y - part.y) * part.row : put.at - part.at
  return last.bytes.subarray(from, from + many)
}
let same = 0,
  off = 0
if (!process.argv.includes('--pictures'))
  for (const [g, [at, many]] of told.groups.entries()) {
    const group = gunzipSync(packed.subarray(at, at + many))
    for (const put of told.puts) {
      if (put.in?.[0] !== g) continue
      const some = new Uint8Array(group.subarray(put.in[1], put.in[1] + put.in[2]))
      const back = put.how ? read(some, put.how) : some
      if (Buffer.compare(back, was(put, back.length))) {
        if (off++ < 9) console.log('differs:', nameOf(put), JSON.stringify(put.how))
      } else same++
    }
  }
console.log(`${same} parts come back as they were, ${off} do not`)

const browser = await openBrowser()
// Only the pictures of the site, and no more of the card than they need.
const few = { ...told, groups: [], puts: told.puts.filter((p) => 'file' in p) }
const { url } = await serve(to, pictures, (name) =>
  name === 'few.json' ? JSON.stringify(few) : name === 'nothing' ? Buffer.alloc(4) : undefined,
)
const page = await browser.newPage()
page.on('response', (r) => r.status() === 404 && console.log('missing', r.url().slice(0, 200)))
page.setDefaultTimeout(0)
page.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 300)))
await page.goto(url)
await page.evaluate(async () => {
  const zip = async (name) =>
    URL.createObjectURL(
      await new Response((await fetch(name)).body.pipeThrough(new CompressionStream('gzip'))).blob(),
    )
  const names = {
    'entrance.json.gz': await zip('few.json'),
    'entrance.data.gz': await zip('nothing'),
    'entrance.bin': '/',
  }
  const { play } = await import('/play.js')
  window.one = await play(
    document.querySelector('#view'),
    { url: (n) => names[n], files: (n) => '/' + n },
    () => {},
    { most: 0 },
  )
})
let worst = {}
for (const { id, z } of few.puts) {
  const { mipLevelCount = 1 } = told.objects[id].args[0]
  for (let mip = 0; mip < mipLevelCount; mip++) {
    const part = record.parts.find((p) => p.id === id && p.z === z && p.mip === mip && !p.y)
    if (!part) continue
    const was = bytesOf(part)
    const text = await page.evaluate(async ({ id, z, mip, size: [w, h], row }) => {
      const { device, card } = window.one
      const wide = Math.ceil(row / 256) * 256
      const buffer = device.createBuffer({ size: wide * h, usage: 9 })
      const encoder = device.createCommandEncoder()
      encoder.copyTextureToBuffer(
        { texture: card.get(id), mipLevel: mip, origin: [0, 0, z] },
        { buffer, bytesPerRow: wide },
        [w, h],
      )
      device.queue.submit([encoder.finish()])
      await buffer.mapAsync(1)
      const from = new Uint8Array(buffer.getMappedRange())
      const out = new Uint8Array(row * h)
      for (let y = 0; y < h; y++) out.set(from.subarray(y * wide, y * wide + row), y * row)
      buffer.destroy()
      let text = ''
      for (let i = 0; i < out.length; i += 32768)
        text += String.fromCharCode(...out.subarray(i, i + 32768))
      return btoa(text)
    }, part)
    const is = Buffer.from(text, 'base64')
    let most = 0,
      some = 0
    for (let i = 0; i < was.length; i++) {
      const by = Math.abs(was[i] - is[i])
      if (by) some++
      if (by > most) most = by
    }
    const of = (worst[mip] ??= { pictures: 0, unlike: 0, 'by over 1': 0, 'by over 3': 0, share: 0 })
    of.pictures++
    if (some) of.unlike++
    if (most > 1) of['by over 1']++
    if (most > 3) of['by over 3']++
    of.share = Math.max(of.share, +(some / was.length).toFixed(3))
    if (most > 3 && mip < 2)
      console.log(
        id,
        z,
        mip,
        JSON.stringify(told.objects[id].args[0]),
        most,
        (some / was.length).toFixed(3),
        told.files[few.puts.find((p) => p.id === id && p.z === z).file],
      )
  }
}
console.table(worst)
console.log('wrong:', await page.evaluate(() => window.one.wrong))
await closed(browser)
process.exit()
