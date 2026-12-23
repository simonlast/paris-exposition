// Keeps the large shadow map and the shaders that this machine has made (tools/makeShade.mjs)
// in the repository, for machines without a graphics card. Run it on a Mac, after a build.
import { cpSync, existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { drawnBefore, folder } from './library.mjs'

const from = join(folder, 'shade')
if (process.platform !== 'darwin') throw Error('Only a Mac draws every square right')
if (!existsSync(join(from, 'made.json'))) throw Error('First: MARQUETRY=1 npm run build')
rmSync(drawnBefore, { recursive: true, force: true })
cpSync(from, drawnBefore, { recursive: true })
console.log('tools/shade is new. Commit it.')
