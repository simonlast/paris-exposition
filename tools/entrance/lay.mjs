// Lays the files of a ready-made entrance out for tools/publish/shapes.sh to send, and tells the
// checkout which they are. Commit tools/entrance/made.json then.
//   node tools/entrance/lay.mjs <folder of the files> <checkout of the site> [folder=<checkout>/dist-shapes]
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { laid } from './laid.mjs'
import { madeAt, markOf } from './made.mjs'

const [, , from, checkout, to = join(checkout, 'dist-shapes')] = process.argv
const { files, MB } = laid(from, checkout, to)
writeFileSync(join(checkout, madeAt), JSON.stringify({ of: markOf(checkout), files }) + '\n')
console.log(`${files.length} files, ${MB.toFixed(1)} MB in ${to}, the list is ${files.at(-1)}`)
