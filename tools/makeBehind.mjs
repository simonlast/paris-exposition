// Writes tools/behind.json: the programs that the page need not wait for before one can walk (see
// door.mjs). A Mac has to count first what each program puts on the screen:
//
//   node tools/makeBehind.mjs shows.json [the file of shaders that was counted]
//
// shows.json is a list with an entry for each way of drawing in that file, by its `number` there:
// whether it showed while one stands at the gate (`standing`), after a turn (`turn`), on the first
// steps (`walk`) or in any picture at the gate, also before one could walk (`gate`), and how many
// milliseconds the card took to make it (`ms`). Count with the shaders of the release itself. Any
// that changed since has no mark, so the door waits for it.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { reader } from '../src/marquetry/kept.ts'
import { behindOf } from './door.mjs'
import { drawnBefore } from './library.mjs'

const [shows, file] = process.argv.slice(2)
if (!shows) throw Error('Say where the count is: node tools/makeBehind.mjs shows.json')
const from = file ?? join(drawnBefore, JSON.parse(readFileSync(join(drawnBefore, 'made.json'))).shaders)
const kept = JSON.parse(readFileSync(from))
const count = JSON.parse(readFileSync(shows))
const { marks, ms, soon } = behindOf(kept.ahead, reader(kept), count)
writeFileSync(join(drawnBefore, '../behind.json'), JSON.stringify(marks, null, 2) + '\n')
const seconds = (n) => (n / 1000).toFixed(1)
const all = count.reduce((sum, way) => sum + way.ms, 0)
console.log(
  `${marks.length} of ${count.length} ways of drawing may come behind the door, ` +
    `${seconds(ms)} of ${seconds(all)} s of work. ${soon} of them show once one moves.`,
)
