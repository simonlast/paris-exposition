// Finds which pictures of a record are, to the last number, pictures that the site has as files.
//   node tools/entrance/match.mjs <record folder> <folder of the site's pictures> <found.json>
import { createHash } from 'node:crypto'
import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { chromium } from 'playwright'
import { unpackDepth } from '../../src/marquetry/depth.ts'
import { recordOf } from './read.mjs'

const [, , from, pictures, to] = process.argv
const { objects, parts, bytesOf } = recordOf(from)
const across = { rgba8unorm: 4, 'rgba8unorm-srgb': 4, r8unorm: 1, rg8unorm: 2 }
const wanted = {}
const own = new Map()
for (const part of parts) {
  const { id, mip, y, z, size } = part
  const { kind, args } = objects[id]
  if (kind !== 'texture' || mip || y) continue
  const [w, h] = size
  const many = across[args[0].format]
  if (!many || w !== args[0].size[0] || h !== args[0].size[1] || w * h < 1024) continue
  const bytes = bytesOf(part)
  if (bytes.length !== w * h * many) continue
  const list = (wanted[w] ??= [])
  if (!list.some((x) => x[0] === h && x[1] === many)) list.push([h, many])
  own.set(
    `${id} ${z}`,
    `${w}x${h}x${many} ${createHash('sha1').update(bytes).digest('hex').slice(0, 20)}`,
  )
}
const names = globSync(['src/**/*.{webp,png,jpg}', 'public/**/*.{webp,png,jpg}'], { cwd: pictures })
const known = new Set(names)
const server = createServer((request, answer) => {
  const name = decodeURIComponent(request.url.slice(1))
  if (name === 'page.js') {
    answer.setHeader('content-type', 'text/javascript')
    answer.end(readFileSync(new URL('packPage.js', import.meta.url)))
  } else if (known.has(name)) answer.end(readFileSync(join(pictures, name)))
  else {
    answer.setHeader('content-type', 'text/html')
    answer.end('<!doctype html>')
  }
})
await new Promise((done) => server.listen(0, 'localhost', done))
const path = process.env.CHROME ?? '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(path) ? { executablePath: path } : { channel: 'chromium' }),
  args: [
    '--enable-unsafe-webgpu',
    ...(process.platform === 'darwin'
      ? ['--use-angle=metal', '--ignore-gpu-blocklist']
      : ['--enable-features=Vulkan', '--use-webgpu-adapter=swiftshader', '--enable-unsafe-swiftshader']),
  ],
})
const page = await browser.newPage()
page.setDefaultTimeout(0)
await page.goto(`http://localhost:${server.address().port}/`)
const told = await page.evaluate(
  async ([names, wanted]) => (await import('/page.js')).hashFiles(names, wanted),
  [names, wanted],
)
const by = new Map()
for (const [hash, ...where] of told) if (!by.has(hash)) by.set(hash, where)
const found = {}
for (const [part, hash] of own) if (by.has(hash)) found[part] = by.get(hash)
// The large shadow map is laid out in squares, each of which is a file. A few have small places that
// were drawn anew since: those are named, in steps of 64 dots.
const shade = join(pictures, 'tools/shade')
const squares = {}
for (const part of parts) {
  const { args, kind } = objects[part.id]
  if (kind !== 'texture' || args[0].format !== 'depth16unorm' || part.mip) continue
  const { files } = JSON.parse(readFileSync(join(shade, 'made.json')))
  const depths = new Uint16Array(bytesOf(part).buffer)
  const [wide] = part.size
  const size = 1024
  if (files.length !== (wide * part.size[1]) / size / size) continue
  const mends = []
  files.forEach((name, i) => {
    const own = unpackDepth(gunzipSync(readFileSync(join(shade, name))), size)
    const [x, y] = [(i * size) % wide, Math.floor((i * size) / wide) * size]
    const off = new Set()
    for (let v = 0; v < size; v++)
      for (let u = 0; u < size; u++)
        if (own[v * size + u] !== depths[(y + v) * wide + x + u]) off.add((v >> 6) * 16 + (u >> 6))
    for (const k of off) mends.push([x + (k % 16) * 64, y + (k >> 4) * 64])
  })
  squares[part.id] = { files: files.map((name) => 'tools/shade/' + name), size, wide, mends }
  console.log(`${files.length} squares of shade are files, ${mends.length} places of 64 dots differ`)
}
writeFileSync(to, JSON.stringify({ ...found, squares }))
console.log(`${Object.keys(found).length} of ${own.size} pictures are files of the site`)
process.exit()
