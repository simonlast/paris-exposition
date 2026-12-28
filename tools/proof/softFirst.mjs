// Which large surface pictures could come after the door without anybody seeing it? Opens the fair at the
// gate as a first visitor, once as it is and then with some pictures as soft as their small versions
// (256 dots), and counts where the first view differs.
//   copy into tools/proof, then: node tools/proof/softFirst.mjs --url=http://127.0.0.1:PORT/ [--only=bark]
// The mini's own server, as the real address has other names for the files. About 25 s a visit, 11 visits.
// Pictures and table: .test/soft-first/. The two visits as it is tell how much moves by itself.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'
const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value
const site = option('url'), only = option('only'), rest = +option('rest', 5000)
const groups = {
  asItIs: [],
  again: [],
  bark: ['bark.webp', 'bark-slope.webp'],
  turf: ['turf.webp'],
  farCity: ['outskirts.webp'],
  kerbs: ['kerbs.webp'],
  stucco: ['stucco-Diffuse.jpg', 'stucco-nor_gl.jpg'],
  wear: ['wear.jpg', 'SurfaceImperfections001.jpg'],
  shops: ['rosewood.webp', 'badges.webp', 'acropoleGoods.webp', 'cecil.webp', 'soffitPaint.webp', 'lifts.webp'],
}
groups.all = Object.values(groups).flat()
const out = '.test/soft-first'
mkdirSync(out, { recursive: true })
const local = '/opt/pw-browsers/chromium'
const soft = async (bytes) => {
  const { width, height, format } = await sharp(bytes).metadata()
  const times = Math.ceil(Math.log2(Math.max(width, height) / 256))
  if (times < 1) return bytes
  const small = await sharp(bytes).resize(width >> times, height >> times, { fit: 'fill' }).png().toBuffer()
  const large = sharp(small).resize(width, height, { fit: 'fill', kernel: 'linear' })
  return (format === 'jpeg' ? large.jpeg({ quality: 97 }) : large.webp({ quality: 97 })).toBuffer()
}
const shots = {}
async function visit(name, files) {
  const browser = await chromium.launch({
    ...(existsSync(local) ? { executablePath: local } : { channel: 'chromium' }),
    args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist'],
  })
  const page = await browser.newPage({ viewport: { width: 1512, height: 982 }, deviceScaleFactor: 2 })
  page.setDefaultTimeout(120000)
  page.on('pageerror', (e) => console.error(e.message))
  const swapped = new Set()
  if (files.length)
    await page.route(
      (url) => files.some((f) => {
        const [, stem, end] = /^(.*)\.(\w+)$/.exec(f)
        return new RegExp(`/${stem}(-[\\w-]{8})?\\.${end}$`).test(url.pathname)
      }),
      async (route) => {
        const answer = await route.fetch()
        swapped.add(new URL(route.request().url()).pathname.split('/').pop())
        await route.fulfill({ response: answer, body: await soft(await answer.body()) })
      },
    )
  await page.goto(site, { waitUntil: 'commit' })
  await page.waitForSelector('#poster.ready')
  await page.click('#poster')
  await page.waitForSelector('#outlook', { state: 'detached' })
  await page.waitForTimeout(rest)
  shots[name] = await page.screenshot()
  writeFileSync(`${out}/${name}.png`, shots[name])
  await browser.close()
  return swapped.size
}
const raw = (png) => sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true })
const names = Object.keys(groups).filter((n) => !only || ['asItIs', 'again', ...only.split(',')].includes(n))
let base, own
for (const name of names) {
  const swapped = await visit(name, groups[name])
  const { data, info } = await raw(shots[name])
  if (!base) { base = data; continue }
  const off = new Uint8Array(info.width * info.height)
  for (let i = 0; i < off.length; i++)
    for (let c = 0; c < 3; c++) off[i] = Math.max(off[i], Math.abs(data[3 * i + c] - base[3 * i + c]))
  own ??= off
  // What moves by itself is left out, with the dots around it.
  const moves = await sharp(Buffer.from(own.map((v) => (v > 3 ? 255 : 0))), {
    raw: { width: info.width, height: info.height, channels: 1 },
  }).blur(4).toColourspace('b-w').raw().toBuffer()
  const count = [4, 8, 16, 32].map((than) => off.reduce((n, v, i) => n + (v >= than && (name === 'again' || moves[i] < 3)), 0))
  await sharp(Buffer.from(off.map((v, i) => (name !== 'again' && moves[i] >= 3 ? 0 : Math.min(255, v * 8)))), {
    raw: { width: info.width, height: info.height, channels: 1 },
  }).png().toFile(`${out}/${name}-off.png`)
  console.log(`${name}: ${swapped} of ${groups[name].length} files soft; dots off by 4, 8, 16, 32 of 255 and more: ${count.join(', ')} of ${off.length}`)
}
