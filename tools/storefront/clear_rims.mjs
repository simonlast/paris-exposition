// Plain cloth, metal and paint are read a little inside the rim of their swatch. In the small
// sizes of a shop's picture the rim holds the neighbour's colour too, and from afar pale stripes
// ran down a dark coat. Prints and pelts stay as they are: their rim is part of the picture.
//   node --experimental-strip-types tools/storefront/clear_rims.mjs [shop ...]
// Changes the swatches in <shop>.json and moves the finished shapes along, without a bake.
// Run it after a shop's prints were packed anew. A second run finds nothing left to do.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

export const room = 12
const here = (name) => fileURLToPath(new URL(name, import.meta.url))
// Shown whole, once, or in layers that must lie on each other.
const whole = /hand$|^(card|cardback|ticket|label|mesh)$|\d$/
// Cloth of more than one tone that is laid in repeats.
const repeats = { weil: ['velvet'], enamel: ['curtain'] }
const pictures = { acropole: 'acropoleGoods' }

export const shops = readdirSync(here('.'))
  .filter((name) => name.endsWith('.json'))
  .map((name) => name.slice(0, -5))
  .filter((shop) => existsSync(here(`../../src/places/bridge/shops/${shop}.bin`)) && existsSync(here(pictureOf(shop))))

function pictureOf(shop) {
  return `../../src/places/bridge/shops/${pictures[shop] ?? shop}.webp`
}

// The swatches of a shop whose rim shows its neighbours though the swatch itself is plain,
// with the rectangle that is clear of them.
export async function crowded(shop) {
  const rects = JSON.parse(readFileSync(here(shop + '.json')))
  const { data, info } = await sharp(here(pictureOf(shop)))
    .raw()
    .toBuffer({ resolveWithObject: true })
  const { width: W, height: H, channels } = info
  const found = {}
  // Mean colour of a part of the picture, and whether one can see through it.
  const mean = (x0, y0, x1, y1) => {
    const sum = [0, 0, 0]
    let n = 0
    for (let y = Math.max(0, y0); y < Math.min(H, y1); y++)
      for (let x = Math.max(0, x0); x < Math.min(W, x1); x++, n++) {
        const at = (y * W + x) * channels
        if (channels === 4 && data[at + 3] < 250) return null
        for (let c = 0; c < 3; c++) sum[c] += data[at + c]
      }
    return n ? sum.map((v) => v / n) : null
  }
  const apart = (a, b) => Math.max(...a.map((v, c) => Math.abs(v - b[c])))
  for (const [name, [u, v, w, h]] of Object.entries(rects)) {
    const [x0, y0, x1, y1] = [u * W, v * H, (u + w) * W, (v + h) * H].map(Math.round)
    if (Math.min(x1 - x0, y1 - y0) < 4 * room) continue
    const tone = mean(x0, y0, x1, y1)
    if (!tone || whole.test(name)) continue
    // Plain: no part of 12 dots strays from the whole.
    let plain = true
    for (let y = y0; !repeats[shop]?.includes(name) && plain && y + room <= y1; y += room)
      for (let x = x0; plain && x + room <= x1; x += room)
        plain = apart(mean(x, y, x + room, y + room), tone) < 14
    if (!plain) continue
    const rims = [
      mean(x0 - room, y0, x0, y1),
      mean(x1, y0, x1 + room, y1),
      mean(x0, y0 - room, x1, y0),
      mean(x0, y1, x1, y1 + room),
    ]
    if (!rims.some((rim) => rim && apart(rim, tone) > 14)) continue
    found[name] = [(x0 + room) / W, (y0 + room) / H, (x1 - x0 - 2 * room) / W, (y1 - y0 - 2 * room) / H]
  }
  return { rects, found }
}

// The marks of a shop's shapes in the picture follow their swatch from the old place to the new.
function move(file, moves) {
  const raw = gunzipSync(readFileSync(file))
  const head = new Uint32Array(raw.buffer, raw.byteOffset, raw.length >> 2)
  const parts = []
  // The first shape's numbers begin right after the counts, whose number depends on the finishes.
  for (let finishes = 1; finishes < 20 && !parts.length; finishes++) {
    let at = 4 + 8 * finishes
    const list = []
    for (let i = 0; i < finishes; i++) {
      const [count, corners] = [head[1 + 2 * i], head[2 + 2 * i]]
      list.push([at + 12 * count, count])
      at += 16 * count + Math.ceil((corners * (count > 65535 ? 4 : 2)) / 4) * 4
    }
    if (at === raw.length) parts.push(...list)
  }
  if (!parts.length) throw Error('Cannot read ' + file)
  let moved = 0
  for (const [at, count] of parts)
    for (let i = 0; i < count; i++) {
      const u = raw.readUInt16LE(at + 4 * i) / 65535,
        v = 1 - raw.readUInt16LE(at + 4 * i + 2) / 65535
      const it = moves.find(
        ([[x, y, w, h]]) => u >= x - 1e-4 && u <= x + w + 1e-4 && v >= y - 1e-4 && v <= y + h + 1e-4,
      )
      if (!it) continue
      const [a, b] = it
      const into = (t, k) =>
        Math.round(65535 * (b[k] + Math.min(1, Math.max(0, (t - a[k]) / a[k + 2])) * b[k + 2]))
      raw.writeUInt16LE(into(u, 0), at + 4 * i)
      raw.writeUInt16LE(65535 - into(v, 1), at + 4 * i + 2)
      moved++
    }
  writeFileSync(file, gzipSync(raw, { level: 9 }))
  return moved
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const wanted = process.argv.slice(2)
  for (const shop of wanted.length ? wanted : shops) {
    const { rects, found } = await crowded(shop)
    const names = Object.keys(found)
    if (!names.length) continue
    const moved = move(
      here(`../../src/places/bridge/shops/${shop}.bin`),
      names.map((name) => [rects[name], found[name]]),
    )
    let text = readFileSync(here(shop + '.json'), 'utf8')
    for (const name of names) {
      const line = new RegExp(`"${name}":\\s*\\[[^\\]]*\\]`)
      if (!line.test(text)) throw Error('No swatch ' + name)
      const numbers = found[name].map((v) => String(+v.toFixed(6)))
      text = text.replace(line, (old) => {
        const from = old.indexOf('[')
        return old.slice(0, from) + old.slice(from).replace(/[\d.e-]+/g, () => numbers.shift())
      })
    }
    writeFileSync(here(shop + '.json'), text)
    console.log(`${shop}: ${moved} points clear of the rim of ${names.join(', ')}`)
  }
}
