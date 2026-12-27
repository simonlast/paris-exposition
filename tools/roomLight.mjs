// Are the rooms of the stored bounced light as bright as they should be?
//   node tools/roomLight.mjs --check         the rooms were prepared for storing
//   node tools/roomLight.mjs --since=HEAD    and are about as bright as last stored there
// tools/bounce.py runs the second after every bake.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'

const files = ['src/baked/bounceGrid.json', 'src/baked/bounce.bin']
const commit = process.argv.find((a) => a.startsWith('--since='))?.slice(8)

function survey([layout, volume]) {
  const grid = JSON.parse(layout)
  const bytes = gunzipSync(volume)
  const [nx, ny, main] = grid.counts
  const layer = nx * ny
  const total = bytes.length / 10
  let first = main + 2 * grid.wings
  const slices = first + grid.rooms.reduce((sum, room) => sum + room.slices, 0)
  if (total !== slices * layer) throw Error('src/baked/bounce.bin does not fit src/baked/bounceGrid.json')
  return new Map(
    grid.rooms.map((room) => {
      const [a, b] = [first * layer, (first + room.slices) * layer]
      first += room.slices
      let light = 0
      let loose = 0
      for (let i = a; i < b; i++) {
        // Four planes of bounce and sky, three of its direction, three of the sky's.
        for (let k = 0; k < 3; k++) light += (bytes[k * total + i] / 255) ** 2
        // In a room the skylight is stored with the bounce, so its own planes are empty.
        if (bytes[3 * total + i] !== 0) loose++
      }
      const mean = (light * grid.bounceScale) / room.lift / (b - a) / 3
      return [room.name, { mean, loose: loose / (b - a) }]
    }),
  )
}

const now = survey(files.map((file) => readFileSync(file)))
const git = (...args) => execFileSync('git', args, { maxBuffer: 2 ** 28 })
let before
if (commit) {
  // A branch may have added a room since, so take the layout the volume was baked with.
  const baked = git('log', '-1', '--format=%H', commit, '--', files[1]).toString().trim()
  before = survey(files.map((file) => git('show', `${baked}:${file}`)))
}
const faults = []
for (const [name, { mean, loose }] of now) {
  if (loose)
    faults.push(`${name}: its faint light was stored without settle() of tools/bounce.py, far too dark`)
  const old = before?.get(name)
  const change = old && mean / old.mean - 1
  if (old) console.log(`${name}: mean light ${old.mean.toPrecision(3)}, now ${mean.toPrecision(3)}`)
  if (Math.abs(change) > 1 / 3)
    faults.push(
      `${name}: mean light changed by ${Math.round(change * 100)}%. Look at the room. If it is meant, commit src/baked/bounce.bin.`,
    )
}
if (faults.length) {
  console.error(faults.join('\n'))
  process.exit(1)
}
console.log(`The bounced light of ${now.size} rooms is as it should be`)
