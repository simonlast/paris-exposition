// Makes the ready-made entrance of a built site (src/loading/entrance), on a Mac, in some minutes:
// writes it down, finds the site's own files in it, packs it, draws it from all around to see what is
// needed, and packs only that. Tells how soon it stands on a first and on a later visit.
//   node tools/entrance/make.mjs <address of the site> <its checkout> <folder for the files>
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

const [address, checkout, to] = process.argv.slice(2)
const work = join(to, 'work')
mkdirSync(work, { recursive: true })
const run = (name, ...args) => {
  const from = performance.now()
  const path = new URL(name + '.mjs', import.meta.url).pathname
  execFileSync('node', [path, ...args], { stdio: 'inherit' })
  console.log(`-- ${name}: ${((performance.now() - from) / 1000).toFixed(0)} s`)
}
const [record, all, found, used] = ['record', 'all', 'found.json', 'used.bin'].map((n) => join(work, n))
run('write', address, record)
run('match', record, checkout, found)
run('pack', record, all, found)
run('around', all, checkout, used)
run('pack', record, to, found, `--used=${used}`)
run('check', record, to, checkout, `--used=${used}`)
run('time', to, checkout, '3', record)
