// Draws trial cameras for a photograph that is not located yet, with the scene
// position behind every pixel. See docs/critique/README.md, "Locating a photograph".
//
//   node tools/locate.mjs <folder> [--once] [--gpu] [--new]
//
// Watches <folder> for <name>.json files that hold one camera: id, x, z, yaw,
// pitch, fov, shift, eye, aspect, and long for a picture other than 1200 pixels. For each it writes <name>.jpg and <name>.xyz
// (three 32-bit floats a pixel, top row first) and <name>.size.json. Loading the
// scene takes a minute or two, each camera a few seconds. --gpu draws with a Mac's graphics card,
// as the site does; in software that takes far longer and has to be asked for with --new.
// A file named stop ends it, and with --once it ends when every camera is drawn.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { asTheSite } from './newWay.mjs'
import { openStage } from './stage.mjs'

const folder = process.argv[2]
if (!folder) {
  console.error('node tools/locate.mjs <folder>')
  process.exit(1)
}
const long = 1200
mkdirSync(folder, { recursive: true })
const { page, close } = await openStage({
  width: long + 100,
  height: long + 100,
  gpu: process.argv.includes('--gpu'),
  asSite: true,
})
// A shader that does not compile hides what it draws without any other sign.
page.on('console', (m) => m.type() === 'error' && console.error(m.text().slice(0, 2000)))
const start = (first) =>
  page.evaluate(async (first) => {
    const { start } = await import('/tools/locatePage.js')
    window.locate = await start(window.view, first)
  }, first)
// Marquetry opens with the view that is drawn first.
let started = asTheSite ? undefined : start()
await started
console.log('ready')

const done = new Map()
while (!existsSync(join(folder, 'stop'))) {
  for (const file of readdirSync(folder)) {
    if (!file.endsWith('.json') || file.endsWith('.size.json')) continue
    const path = join(folder, file),
      time = statSync(path).mtimeMs
    if (done.get(file) === time) continue
    const name = path.slice(0, -5)
    done.set(file, time)
    try {
      const view = { y: 1.72, pitch: 0, shift: 0, eye: 1.55, fov: 38, ...JSON.parse(readFileSync(path)) }
      await (started ??= start(view))
      const r = await page.evaluate(([v, l]) => window.locate(v, l), [view, view.long ?? long])
      writeFileSync(name + '.jpg', Buffer.from(r.picture.split(',')[1], 'base64'))
      console.log(file)
      if (!r.points) continue
      writeFileSync(name + '.xyz', Buffer.from(r.points, 'base64'))
      writeFileSync(name + '.size.json', JSON.stringify({ w: r.w, h: r.h, ground: r.ground }))
    } catch (e) {
      console.error(file, e.message)
    }
  }
  if (process.argv.includes('--once')) break
  await wait(500)
}
await close()
