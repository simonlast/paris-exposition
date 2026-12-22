/**
 * Lays out an old and a new render for a judge who must not know which is which.
 *
 *   node tools/blind.mjs <photo> <old> <new> <folder>
 *
 * With the two folders that tools/closeups.mjs made for a photograph, every close-up becomes
 * one sheet: the photograph, then A, then B. Views from walking distance hold A, then B.
 *
 *   node tools/blind.mjs <old folder> <new folder> <folder>
 *
 * Otherwise the folder gets photo, A and B. The answer goes beside the folder, in <folder>.key.json.
 */
import { execFileSync } from 'node:child_process'
import { randomInt } from 'node:crypto'
import { copyFileSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'

const given = process.argv.slice(2)
const sets = given.length === 3 && statSync(given[0]).isDirectory()
if (!sets && given.length !== 4) {
  console.error(
    'node tools/blind.mjs <photo> <old> <new> <folder>, or <old folder> <new folder> <folder>',
  )
  process.exit(1)
}
const [photo, before, after, folder] = sets ? [undefined, ...given] : given
const out = resolve(folder)
mkdirSync(out, { recursive: true })
const swap = randomInt(2) === 1
if (sets) {
  const tool = new URL('closeups.py', import.meta.url).pathname
  execFileSync('python3', [tool, 'blind', before, after, out, swap ? '1' : '0'], { stdio: 'inherit' })
} else {
  const [a, b] = swap ? [after, before] : [before, after]
  copyFileSync(photo, join(out, `photo${extname(photo)}`))
  copyFileSync(a, join(out, `A${extname(a)}`))
  copyFileSync(b, join(out, `B${extname(b)}`))
}
writeFileSync(
  `${out}.key.json`,
  JSON.stringify(swap ? { A: 'new', B: 'old' } : { A: 'old', B: 'new' }) + '\n',
)
console.log(`${out}: show the judge this folder only. The answer is in ${out}.key.json`)
