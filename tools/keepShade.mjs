// Keeps the large shadow map and the shaders that this machine has made (tools/makeShade.mjs)
// in the repository, for machines without a graphics card. Run it on a Mac, after a build.
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { cutFrom, drawnBefore, folder, shapesMark } from './library.mjs'

const from = join(folder, 'shade')
if (process.platform !== 'darwin') throw Error('Only a Mac draws every square right')
if (!existsSync(join(from, 'made.json'))) throw Error('First: MARQUETRY=1 npm run build')
// A build that failed leaves the map of another commit where it was.
if (JSON.parse(readFileSync(join(from, 'made.json'))).from !== shapesMark())
  throw Error('The map in the cache was drawn from other shapes: build this commit first')
rmSync(drawnBefore, { recursive: true, force: true })
cpSync(from, drawnBefore, { recursive: true })
const list = join(drawnBefore, 'made.json')
const made = JSON.parse(readFileSync(list))
delete made.from
writeFileSync(list, JSON.stringify({ ...made, cut: cutFrom() }))
// And what the first view needs (tools/makeFirst.mjs).
const steps = join(folder, 'first/steps.json')
if (existsSync(steps)) cpSync(steps, join(drawnBefore, 'first.json'))
console.log('tools/shade is new. Commit it.')
