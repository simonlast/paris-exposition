// Walks a fixed way in small steps and keeps every picture, so that tools/jumps.py can list the surfaces
// whose brightness jumps from one step to the next. See docs/critique/restless.md.
//   node tools/jumps.mjs <folder> <way> … [--steps=40] [--stride=0.05] [--size=1000x740] [--query=]
// A way is a name below, the id of a comparison photo (from its place straight ahead), or x,z,yaw.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { comparisonViews } from '../src/archive/matches.ts'
import { eyeLevel } from '../src/world/model.ts'
import { openStage } from './stage.mjs'

const args = process.argv.slice(2)
const option = (name, or) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const [folder, ...ways] = args.filter((a) => !a.startsWith('--'))
if (!folder || !ways.length) {
  console.error('node tools/jumps.mjs <folder> <way> …')
  process.exit(1)
}
const many = Number(option('steps', 40)),
  stride = Number(option('stride', 0.05))
const [width, height] = option('size', '1000x740').split('x').map(Number)
const named = {
  bridge: [0, -40, 180],
  river: [-432.1, -38.55, 66.1],
  moser: [183.6, -182.9, 268],
  entrance: [0.4, -220, 180],
  lalique: [-1.15, 462, 180],
}
const wayOf = (name) => {
  const photo = comparisonViews.find(({ id }) => id === name)
  const [x, z, yaw] =
    named[name] ?? (photo ? [photo.x, photo.z, photo.yaw] : name.split(',').map(Number))
  const a = (yaw * Math.PI) / 180
  return Array.from({ length: many }, (_, k) => {
    const at = { x: x + k * stride * Math.sin(a), z: z - k * stride * Math.cos(a), y: 1.62 }
    return { ...at, y: eyeLevel(at), yaw, pitch: 0 }
  })
}
mkdirSync(folder, { recursive: true })
const { page, close } = await openStage({ width, height, query: option('query', '') })
page.on('pageerror', (e) => console.error(e.message))
await page.exposeFunction('keep', (name, kind, k, text) =>
  writeFileSync(
    join(folder, `${name}-${kind}-${String(k).padStart(3, '0')}.bin`),
    Buffer.from(text, 'base64'),
  ),
)
await page.evaluate(
  async ({ width, height }) => {
    window.view.style.width = width + 'px'
    window.view.style.height = height + 'px'
    const { start } = await import('/tools/jumpsPage.js')
    window.walks = await start(window.view)
  },
  { width, height },
)
for (const name of ways) {
  const from = Date.now()
  const steps = wayOf(name)
  const told = await page.evaluate((way) => window.walks(way, window.keep), { steps, still: 10, name })
  writeFileSync(join(folder, name + '.json'), JSON.stringify({ ...told, steps }))
  console.log(name, told.w, told.h, Math.round((Date.now() - from) / 1000) + ' s')
}
await close()
process.exit()
