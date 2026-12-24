// Checks every baked file, the sources, the statues and the guides, as many at once as
// there are processors. Each one's output is shown whole when it ends. The list is in assets.mjs.
//   npm run check:assets
//   npm run check:own    without the files that every join makes again
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import { assets } from './assets.mjs'

const own = process.argv.includes('--own')
const checks = assets.filter((a) => !own || !a.fair).map((a) => 'node ' + a.check)
if (own) checks.unshift('node tools/shapesTouched.mjs')
const failed = []
const run = (check) =>
  new Promise((done) => {
    const from = Date.now()
    const job = spawn(check, { shell: true })
    const said = []
    job.stdout.on('data', (d) => said.push(d))
    job.stderr.on('data', (d) => said.push(d))
    job.on('close', (code) => {
      if (code !== 0) failed.push(check)
      console.log(`${code === 0 ? '✓' : '✗'} ${check} · ${Math.round((Date.now() - from) / 1000)} s`)
      process.stdout.write(Buffer.concat(said))
      done()
    })
  })
const worker = async () => {
  while (checks.length) await run(checks.shift())
}
await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, worker))
if (failed.length) {
  console.error('Failed: ' + failed.join(', '))
  process.exit(1)
}
