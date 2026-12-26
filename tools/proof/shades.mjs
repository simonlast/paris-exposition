// How often each dot is finished, on any published version and without a build. The picture that
// names the triangle of every sample also names its group (one finish with its pictures), so both
// can be counted: what the card does now, a finish per triangle in blocks of two by two dots, and
// what it would do if the triangles of one group shared a finish within a dot.
//   node tools/proof/shades.mjs [--url=https://…] [--at='moser:183.6,-182.9,1.62,268,-6;…']
//     [--rest=20] [--ratio=2] [--size=1512x982]
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { installShades } from './shades.js'

const option = (name, value) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value
const site = option('url', 'https://simonlast.org/paris-exposition/')
const places = option(
  'at',
  'moser:183.6,-182.9,1.62,268,-6;bridge:0,14,1.72,0,4;entrance:0,-190,1.62,180,3',
)
  .split(';')
  .map((text) => text.split(':'))
const [width, height] = option('size', '1512x982').split('x').map(Number)

const local = '/opt/pw-browsers/chromium'
const software = existsSync(local)
const proxy = software && !site.includes('localhost') && process.env.HTTPS_PROXY
const browser = await chromium.launch({
  ...(software ? { executablePath: local } : { channel: 'chromium' }),
  ...(proxy ? { proxy: { server: proxy } } : {}),
  args: [
    '--enable-unsafe-webgpu',
    '--ignore-gpu-blocklist',
    ...(software
      ? [
          '--use-angle=swiftshader',
          '--enable-unsafe-swiftshader',
          '--use-webgpu-adapter=swiftshader',
          '--enable-features=Vulkan',
          '--use-vulkan=swiftshader',
          '--disable-gpu-watchdog',
        ]
      : ['--use-angle=metal']),
  ],
})
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: +option('ratio', 2),
})
const began = Date.now()
const say = (...text) => console.log(((Date.now() - began) / 60000).toFixed(1).padStart(5), ...text)
for (const [place, at] of places) {
  const page = await context.newPage()
  page.setDefaultTimeout(3e6)
  page.on('pageerror', (e) => say('fault:', e.message.slice(0, 200)))
  page.on('console', (m) => m.type() === 'error' && say('fault:', m.text().slice(0, 200)))
  await page.addInitScript(installShades)
  await page.goto(`${site}#0,${at},0`, { waitUntil: 'commit' })
  await page.waitForSelector('#poster.ready, #poster.gone')
  say(place, 'ready')
  if (await page.locator('#poster:not(.gone)').count()) await page.click('#poster')
  await page.waitForTimeout(1000 * +option('rest', 20))
  const count = () => page.evaluate(() => window.proofShades())
  // In software the shapes and finishes come minutes later. Full means the same number twice.
  let told = await count(),
    before = 0
  for (let n = 0; n < +option('tries', 40); n++) {
    const full = told.sums.reduce((sum, x, i) => (i % 6 === 4 ? sum + x : sum), 0) / told.dots
    say(`${(100 * full).toFixed(1)} % of the dots show something`)
    if (full > 0.2 && Math.abs(full - before) < 0.001) break
    before = full
    await page.waitForTimeout(1000 * +option('rest', 20))
    told = await count()
  }
  const { sums, dots } = told
  const finishOf = new Map(told.finishOf)
  const often = new Map()
  for (const own of finishOf.values())
    for (const name of own) often.set(name, (often.get(name) ?? 0) + 1)
  // The names that fewest others share tell what it is.
  const tell = (group) =>
    (finishOf.get(group) ?? [])
      .toSorted((a, b) => often.get(a) - often.get(b))
      .slice(0, 5)
      .join(' ')
  const rows = Array.from({ length: 4096 }, (_, g) => [g, ...sums.slice(6 * g, 6 * g + 6)])
  const all = [1, 2, 3, 4].map((k) => rows.reduce((sum, row) => sum + row[k], 0) / dots)
  say(
    place,
    `${dots} dots. Finishes a dot: ${all[0].toFixed(2)}, in blocks of two by two ${(4 * all[1]).toFixed(2)}.`,
    `One for each group: ${all[2].toFixed(2)}, in blocks ${(4 * all[3]).toFixed(2)}.`,
  )
  rows.sort((a, b) => b[2] - a[2])
  console.log('        group, % of dots, finishes a dot in blocks: by triangle, by group')
  for (const row of rows.slice(0, 40))
    if (row[2])
      console.log(
        String(row[0]).padStart(13),
        ((100 * row[5]) / dots).toFixed(1).padStart(6),
        ((4 * row[2]) / dots).toFixed(3).padStart(8),
        ((4 * row[4]) / dots).toFixed(3).padStart(8),
        row[0] === 4095 ? 'meshes drawn by themselves' : tell(row[0]),
      )
  await page.screenshot({ path: `.test/shades-${place}.png` })
  await page.close()
}
await browser.close()
