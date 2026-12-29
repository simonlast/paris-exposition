// Finds which pictures of a record are, to the last number, pictures that the site has as files.
//   node tools/entrance/match.mjs <record folder> <folder of the site's pictures> <found.json>
import { createHash } from 'node:crypto'
import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { chromium } from 'playwright'

const [, , from, pictures, to] = process.argv
const { objects, parts } = JSON.parse(readFileSync(join(from, 'small.json')))
const all = readFileSync(join(from, 'small.gz'))
const across = { rgba8unorm: 4, 'rgba8unorm-srgb': 4, r8unorm: 1, rg8unorm: 2 }
const wanted = {}
const own = new Map()
for (const { id, mip, y, z, size, zip } of parts) {
  const { kind, args } = objects[id]
  if (kind !== 'texture' || mip || y) continue
  const [w, h] = size
  const many = across[args[0].format]
  if (!many || w !== args[0].size[0] || h !== args[0].size[1] || w * h < 1024) continue
  const bytes = gunzipSync(all.subarray(zip[0], zip[0] + zip[1]))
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
writeFileSync(to, JSON.stringify(found))
console.log(`${Object.keys(found).length} of ${own.size} pictures are files of the site`)
process.exit()
