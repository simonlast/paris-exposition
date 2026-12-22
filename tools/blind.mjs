/**
 * Lays out an old and a new render for a judge who must not know which is which.
 *
 *   node tools/blind.mjs <photo> <old> <new> <folder>
 *
 * The folder gets photo, A and B. The answer goes beside the folder, in <folder>.key.json.
 */
import { randomInt } from 'node:crypto'
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'

const [photo, before, after, folder] = process.argv.slice(2)
if (!folder) {
  console.error('node tools/blind.mjs <photo> <old> <new> <folder>')
  process.exit(1)
}
const out = resolve(folder)
mkdirSync(out, { recursive: true })
const swap = randomInt(2) === 1
const [a, b] = swap ? [after, before] : [before, after]
copyFileSync(photo, join(out, `photo${extname(photo)}`))
copyFileSync(a, join(out, `A${extname(a)}`))
copyFileSync(b, join(out, `B${extname(b)}`))
writeFileSync(
  `${out}.key.json`,
  JSON.stringify(swap ? { A: 'new', B: 'old' } : { A: 'old', B: 'new' }) + '\n',
)
console.log(`${out}: show the judge this folder only. The answer is in ${out}.key.json`)
