// Draws the bare paint of the scene, without any light, from viewpoints spread
// over the fair, with the point behind each pixel. paint.py holds it against the
// paint that the light bake reads. About ten seconds a view.
//
//   CHROME=/opt/pw-browsers/chromium node tools/light/paint.mjs [--views=60]
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { openStage, tidy } from '../stage.mjs'

const wanted = Number(process.argv.find((a) => a.startsWith('--views='))?.slice(8) ?? 60)
const out = '.test/light/paint'
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
const { page, close } = await openStage({ width: 700, height: 700 })

// Where the photographers stood, and the views of the light checks. Take the
// one furthest from all before it, over and over.
const { comparisonViews } = await import('../../src/archive/matches.ts')
const spots = Object.entries(JSON.parse(readFileSync('tools/light/views.json', 'utf8'))).map(
  ([id, [x, z, y, yaw, pitch]]) => ({ id, x, z, y, yaw, pitch }),
)
for (const { id, x, z, y, yaw } of comparisonViews)
  if (y < 12) spots.push({ id, x, z, y, yaw, pitch: 0 })
const views = [spots.shift()]
const gap = (a) => Math.min(...views.map((b) => Math.hypot(a.x - b.x, a.z - b.z)))
while (views.length < wanted && spots.length) {
  const next = spots.reduce((a, b) => (gap(b) > gap(a) ? b : a))
  views.push(next)
  spots.splice(spots.indexOf(next), 1)
}

await page.evaluate(async () => {
  const { open } = await import('/tools/light/paintPage.js')
  window.paint = await open(window.view)
})
await tidy(page)
const eyes = {}
for (const { id, ...view } of views) {
  const { points, hue, eye } = await page.evaluate((v) => window.paint(v), view)
  writeFileSync(join(out, id + '.points'), Buffer.from(points, 'base64'))
  writeFileSync(join(out, id + '.hue'), Buffer.from(hue, 'base64'))
  eyes[id] = eye
  console.log(id)
}
writeFileSync(join(out, 'eyes.json'), JSON.stringify(eyes))
await close()
