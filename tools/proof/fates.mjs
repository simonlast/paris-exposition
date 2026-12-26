// What becomes of every triangle that is drawn bare to find out what shows, on any published version
// and without a build. For each group (one program with its pictures): how many are left empty to
// fill a pair, drawn in to nothing by the shader, beside the picture, turned away, between the
// points of the picture, and how large the others are. How many of each show. And of the blocks of
// 16 that are chosen as one, how many hold nothing that shows.
//   node tools/proof/fates.mjs [--url=https://…] [--at='moser:183.6,-182.9,1.62,268,-6;…']
//     [--rest=20] [--ratio=2] [--size=1512x982]
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { installFates } from './fates.js'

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
  await page.addInitScript(installFates)
  await page.goto(`${site}#0,${at},0`, { waitUntil: 'commit' })
  await page.waitForSelector('#poster.ready, #poster.gone')
  say(place, 'ready')
  if (await page.locator('#poster:not(.gone)').count()) await page.click('#poster')
  await page.waitForTimeout(1000 * +option('rest', 20))
  // In software the shapes and finishes come minutes later. Full means the same number twice.
  const sum = (list) => list.reduce((all, x) => all + x, 0)
  let told,
    before = 0
  for (let n = 0; n < +option('tries', 40); n++) {
    told = await page.evaluate(() => window.proofFates())
    const many = sum(told?.rows.map(({ all }) => sum(all)) ?? [])
    say(`${many} triangles`)
    if (many > 1e4 && Math.abs(many / before - 1) < 0.002) break
    before = many
    await page.waitForTimeout(1000 * +option('rest', 20))
  }
  if (!told) continue
  const { rows, left, size } = told
  if (left.length) say('could not be asked:', left.join(', '))
  // The names that fewest others share tell what it is.
  const often = new Map()
  for (const { names } of rows) for (const name of names) often.set(name, (often.get(name) ?? 0) + 1)
  // What stands in the list for each kind, see fateOf.
  const kinds = [1, 9, 2, 3, 4, 5, 6, 7, 8]
  const k = (n) => (n / 1000).toFixed(n < 1e4 ? 1 : 0).padStart(7)
  say(place, size.join(' by '), 'in thousands; the second line of each: how many of those show')
  console.log(
    'group go    all  empty nothing beside turned between  <1dot  <4dot <16dot  larger',
    '| blocks unseen without any left',
  )
  const line = (name, { all, seen, blocks, unseen, empty }, what = '') => {
    console.log(
      name,
      k(sum(all)),
      ...kinds.map((i) => k(all[i])),
      '|',
      ...[blocks, unseen, empty].map(k),
      what,
    )
    console.log('       ', k(sum(seen)), ...kinds.map((i) => k(seen[i])))
  }
  const total = { all: Array(10).fill(0), seen: Array(10).fill(0), blocks: 0, unseen: 0, empty: 0 }
  for (const row of rows) {
    for (const of of ['all', 'seen']) row[of].forEach((n, i) => (total[of][i] += n))
    for (const of of ['blocks', 'unseen', 'empty']) total[of] += row[of]
  }
  line('   all ', total)
  for (const row of rows.toSorted((a, b) => sum(b.all) - sum(a.all)).slice(0, 14))
    if (row.blocks)
      line(
        `${row.group}`.padStart(5) + ` ${row.go}`,
        row,
        `${row.cull} ${row.names
          .toSorted((a, b) => often.get(a) - often.get(b))
          .slice(0, 4)
          .join(' ')}`,
      )
  console.log(
    'group go pieces, those of which nothing shows, and the blocks in them | blocks whose box is',
    `hidden, by looks across and room in metres: ${told.tests.map((test) => test.join('/')).join(', ')}`,
  )
  for (const row of rows.toSorted((a, b) => b.blocks - a.blocks).slice(0, 5))
    console.log(
      `${row.group}`.padStart(5) + ` ${row.go}`,
      ...[row.pieces, row.away, row.blocksAway].map(k),
      '|',
      ...row.hidden.map(k),
      '| of those that show',
      ...row.wrong.map(k),
    )
  await page.close()
}
await browser.close()
