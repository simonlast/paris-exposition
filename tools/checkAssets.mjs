// Every check of baked files, sources, statues and the log, as many at once as there
// are processors. Each one's output is shown whole when it ends.
//   npm run check:assets
//   npm run check:own    without the files that every join makes again
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'

// The slowest first, so that none is left over at the end.
const checks = [
  'node tools/groundZones.mjs --check',
  'node tools/architectureForms.mjs --check',
  'node tools/boatDecks.mjs --check',
  'node tools/daylight.mjs --check',
  'npm run shelter -- --check',
  'npm run check:sources',
  'npm run check:crafts',
  'npm run check:statues',
  'npm run check:log',
  'npm run check:record',
  'npm run check:notes',
  'node tools/fascia.mjs --check',
  'node tools/amours.mjs --check',
  'node tools/landingSky.mjs --check',
  'node tools/aisleSky.mjs --check',
  'node tools/plants/grow.mjs --check',
  'node tools/postSky.mjs --check',
  'node tools/balusterSky.mjs --check',
  'node tools/vault.mjs --check',
  'node tools/iron.mjs --check',
  'node tools/keyAccess.mjs --check',
  'node tools/keyViews.mjs --check',
  'node tools/roomLight.mjs --check',
]
// Made from the whole fair, so a branch alone can't have them right for long.
const joined = /groundZones|architectureForms|boatDecks|shelter|check:record/
if (process.argv.includes('--own'))
  checks.splice(
    0,
    checks.length,
    'node tools/shapesTouched.mjs',
    ...checks.filter((check) => !joined.test(check)),
  )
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
