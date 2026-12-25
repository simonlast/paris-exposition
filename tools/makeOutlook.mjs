// Takes the view all round from the entrance and from places further along the way, in which visitors
// look about and take their first steps while the fair is still being built behind it
// (src/outlook.ts). Run it on a Mac after the build whose view it shows, and
// commit tools/outlook. In software (HERE=1) it takes most of an hour: only for trying things out.
//   MARQUETRY=1 npm run build && node tools/makeOutlook.mjs [--places=9]
import { mkdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import sharp from 'sharp'
import { root } from './library.mjs'
import { entrance } from '../src/flight.ts'
import { seenFrom } from './outlookEyes.mjs'
import { keepOutlook } from './packOutlook.mjs'
import { visit } from './visit.mjs'

const number = (name, value) =>
  Number(process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value)
// One walks 1.45 m a second, and the scene is there some 8 seconds after one can begin, 14 on a
// Mac that never drew it. Nothing at
// the gate stands nearer than some 12 m, so that places 3 m from each other are enough.
const count = number('places', 9),
  apart = number('apart', 3),
  side = number('side', 2304)
const more = 1.1
const mac = process.platform === 'darwin'
if (!mac && !process.env.HERE) throw Error('Only a Mac draws this in good time')
process.env.MARQUETRY = '1'
process.env.LIBRARY ??= 'near'
const wide = 2 * Math.round((side * more) / 2)
// Between the places, where the pictures have to be told apart from the real thing.
const checks = [
  { ahead: 1.5, right: 0, yaw: 0, pitch: 3 },
  { ahead: 4.4, right: 0.8, yaw: 40, pitch: 3 },
  { ahead: 7.5, right: -0.8, yaw: -55, pitch: 3 },
  { ahead: 10.5, right: 0, yaw: 180, pitch: 3 },
  { ahead: 13.6, right: 0.4, yaw: 0, pitch: 3 },
]
const came = new Map()
const post = createServer(async (asked, answer) => {
  const parts = []
  for await (const part of asked) parts.push(part)
  came.set(asked.url.slice(1), Buffer.concat(parts))
  answer.end()
})
await new Promise((done) => post.listen(0, 'localhost', done))
const to = `http://localhost:${post.address().port}/`
const { places, real } = await visit({
  module: '/tools/outlookPage.js',
  call: 'allRound',
  before: `const none = () => {}
window.renderProbe = { begin: none, end: none, frame: none, present: none, unseen: true }
window.wanted = ${JSON.stringify({ count, apart, to, checks: checks.filter(({ ahead }) => ahead < (count - 1) * apart) })}
${mac ? '' : readFileSync(join(root, 'tools/soft.js'), 'utf8')}`,
  word: 'outlook',
  say: console.log,
  width: wide,
  height: wide,
})
const edge = (wide - side) / 2
const cut = (name) =>
  sharp(came.get(name))
    .removeAlpha()
    .extract({ left: edge, top: edge, width: side, height: side })
    .png()
    .toBuffer()
const shots = []
for (const k of places.keys())
  shots.push(
    await Promise.all(
      [0, 1, 2, 3, 4, 5].map(async (i) => ({
        sight: await cut(`sight-${k}-${i}`),
        far: await cut(`far-${k}-${i}`),
      })),
    ),
  )
await keepOutlook(places, shots, side)
// Left what a visitor sees who walks in the pictures, right the scene itself.
const size = 900
const beside = join(root, '.test/outlook')
mkdirSync(beside, { recursive: true })
for (const [i, mine] of (await seenFrom(real, size, entrance.yaw)).entries()) {
  const true_ = await sharp(came.get(`real-${i}`))
    .removeAlpha()
    .resize(size, size)
    .toBuffer()
  const [a, b] = await Promise.all([mine, true_].map((one) => sharp(one).removeAlpha().raw().toBuffer()))
  let off = 0
  for (let k = 0; k < a.length; k += 3)
    if (Math.max(...[0, 1, 2].map((c) => Math.abs(a[k + c] - b[k + c]))) > 40) off++
  await sharp({ create: { width: 2 * size, height: size, channels: 3, background: '#000' } })
    .composite([
      { input: mine, left: 0, top: 0 },
      { input: true_, left: size, top: 0 },
    ])
    .jpeg({ quality: 90 })
    .toFile(join(beside, `walk-${i}.jpg`))
  console.log(
    `${JSON.stringify(checks[i])}: ${((300 * off) / a.length).toFixed(1)} % of the dots differ`,
  )
}
process.exit()
