// Makes the files of all places (src/marquetry/drawn.ts) and lays them out in dist-shapes, for
// tools/publish/shapes.sh to send. Once: tools/places/sent.json says which are there, and a build
// leaves those out. Needed again for places whose shapes or list have changed. After a build:
//
//   SHAPES=https://... npm run build && SHAPES=https://... node tools/sendPlaces.mjs
import { existsSync, linkSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { apart, nameAway } from './home.mjs'
import { placeFiles } from './places.mjs'

const folder = join(import.meta.dirname, '../node_modules/.cache/library')
const list = join(import.meta.dirname, 'places/sent.json')
const files = readdirSync(folder)
  .filter((file) => file.endsWith('.bin'))
  .sort()
  .map((file) => join(folder, file))
const before = existsSync(list) ? JSON.parse(readFileSync(list)) : {}
const made = await placeFiles(readFileSync(files[0]), join(folder, 'places'), files, Object.keys(before))
mkdirSync(apart, { recursive: true })
const now = {}
for (const { steps, name } of made) {
  if (!steps) {
    now[name] = before[name]
    continue
  }
  now[basename(steps, '.bin')] = nameAway(steps)
  const to = join(apart, nameAway(steps))
  if (!existsSync(to)) linkSync(steps, to)
}
writeFileSync(list, JSON.stringify(now, null, 1) + '\n')
console.log(
  `${made.filter(({ steps }) => steps).length} made of ${made.length}. Send them, then commit ${list}.`,
)
