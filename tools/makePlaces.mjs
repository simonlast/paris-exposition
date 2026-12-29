// Finds out what the view needs at the place of each photograph and at each stop, so that a page
// opened there has it read while it builds the fair (src/marquetry/places.ts). Run it on a Mac after
// the build whose shapes it is about, and commit tools/places. An older list does no harm: what it
// has too much is read for nothing, and what it lacks is asked for as without it.
//   MARQUETRY=1 npm run build && node tools/makePlaces.mjs [--only=3] [--most=20]
// HERE=1 makes a list without a card. That is for trying things out, as nothing hides anything there.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { openLibrary } from '../src/marquetry/library.ts'
import { comparisonViews, departure } from '../src/archive/matches.ts'
import { stops } from '../src/world/model.ts'
import { nearest } from '../src/marquetry/places.ts'
import { folder, root } from './library.mjs'
import { keepPlaces } from './places.mjs'
import { visit } from './visit.mjs'

const mac = process.platform === 'darwin'
if (!mac && !process.env.HERE) throw Error('Only a Mac knows what hides what')
process.env.MARQUETRY = '1'
process.env.SMALL_PICTURES = '1'
const number = (name, value) =>
  Number(process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? value)
const views = [
  // Where openings away from the gate are timed.
  { x: 0, y: 1.62, z: 150, yaw: 180, pitch: 3 },
  ...stops.map(({ x, y, z, yaw, pitch }) => ({ x, y, z, yaw, pitch })),
  ...comparisonViews.map((one) => departure(one, 1.6).view),
]
// Many photographs were taken from nearly the same place.
const places = []
for (const view of views) {
  const near = nearest(places, view)
  const close = near && Math.hypot(near[0] - view.x, near[1] - view.y, near[2] - view.z) < 2
  if (!close || Math.abs(near[3] - view.yaw) > 8)
    places.push(Object.assign([view.x, view.y, view.z, view.yaw], { view }))
}
// Only these, beside what the list has: --spots='[[183.6,1.62,-182.9,268,-6]]'
const spots = process.argv.find((a) => a.startsWith('--spots='))?.slice(8)
if (spots)
  places.splice(
    0,
    Infinity,
    ...JSON.parse(spots).map(([x, y, z, yaw, pitch = 0]) =>
      Object.assign([x, y, z, yaw], { view: { x, y, z, yaw, pitch } }),
    ),
  )
places.length = Math.min(places.length, number('only', Infinity))
console.log(`${places.length} places for ${views.length} views`)
// Without a card nothing is drawn, and what only serves to draw is left out, as in makeFirst.mjs.
const pretending =
  () => `${readFileSync(join(root, 'tools/pretend.js'), 'utf8').split('// Nor does anyone')[0]}
    for (const name of ['writeTexture', 'copyExternalImageToTexture']) GPUQueue.prototype[name] = none
    const begin = GPUCommandEncoder.prototype.beginComputePass
    GPUCommandEncoder.prototype.beginComputePass = function (what) {
      const pass = begin.call(this, what)
      if (/corners|whole|what hides|mark|how many|gather/.test(what?.label))
        pass.dispatchWorkgroups = pass.dispatchWorkgroupsIndirect = none
      return pass
    }`
const found = await visit({
  module: '/tools/placesPage.js',
  call: 'goRound',
  before: `${mac ? '' : pretending()}
    window.wanted = ${JSON.stringify({ places: places.map(({ view }) => view), most: 1000 * number('most', 20) })}`,
  word: 'places',
  say: (text) => console.log(text),
  width: 1440,
  height: 900,
  fine: 2,
})
const [first] = readdirSync(folder)
  .filter((file) => file.endsWith('.bin'))
  .sort()
const library = await openLibrary(
  async () => new Uint8Array(gunzipSync(readFileSync(join(folder, first)))),
)
keepPlaces(
  library,
  places.map(({ view }, i) => ({ view, steps: found[i] })),
  !!spots,
)
process.exit()
