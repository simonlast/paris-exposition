// Where a sign stands and which camera took the plate, for straighten.py.
//   node tools/signs/frame.mjs A45551 louvre-name 0 out.json
import { writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const [photo, key, nth = '0', out = 'frame.json'] = process.argv.slice(2)
const server = await createServer({
  server: { host: '127.0.0.1', port: 4310, hmr: false, watch: null },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage()
await page.route('**/blank', (r) =>
  r.fulfill({ contentType: 'text/html', body: '<canvas id=c></canvas>' }),
)
await page.goto(server.resolvedUrls.local[0] + 'blank')
const found = await page.evaluate(
  async ({ photo, key, nth }) => {
    const { world } = await import('/src/app/world.ts')
    await world(document.querySelector('#c'))
    const { comparisonViews } = await import('/src/archive/matches.ts')
    const { signs } = await import('/src/kit/signs/relief.ts')
    const { groundHeight } = await import('/src/world/model.ts')
    const m = comparisonViews.find((v) => v.id === photo)
    const sign = signs.filter((s) => s.key === key)[nth]
    if (!m || !sign) return { error: 'signs: ' + [...new Set(signs.map((s) => s.key))].join(' ') }
    return { m: { ...m, ground: groundHeight(m.x, m.z) }, frame: sign.frame.elements }
  },
  { photo, key, nth: Number(nth) },
)
await browser.close()
await server.close()
if (found.error) throw Error(found.error)
writeFileSync(out, JSON.stringify(found))
console.log(out)
