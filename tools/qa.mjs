// Exercise the same routes on a checkout or its Pages deployment. Run one
// browser at a time so GPU timing probes never compete for the device.
import { execFileSync } from 'node:child_process'
import { publishedSite, revision } from './site.mjs'
const args = process.argv.slice(2)
const live = args.includes('--live')
if (args.length !== Number(live)) throw Error('Use npm run qa or npm run qa -- --live')
const run = (script, ...args) => execFileSync('npm', ['run', script, ...args], { stdio: 'inherit' })
if (live) {
  process.env.SITE_URL = publishedSite
  process.env.VITE_BUILD = revision
  run('test:e2e')
} else {
  delete process.env.SITE_URL
  run('check')
  run('test:visibility')
  run('test:contact')
  run('test:showcase')
  run('test:glass-motion')
  run('test:court-motion')
  run('test:rail')
  run('test:treads')
}
for (const script of [
  'test:targets',
  'test:scorecard',
  'test:comparisons',
  'test:orbs',
  'test:shadow',
  'test:reflections',
  'test:weather',
])
  run(script)
run('compare', ...(live ? [] : ['--', '--details']))
run('survey')
// Collect all measurements even if one exceeds its budget.
for (const [command, ...args] of [
  [process.execPath, 'tests/performance.mjs', '--whole'],
  [process.execPath, 'tests/performance.mjs'],
  ['npm', 'run', 'test:river', '--', '--whole'],
  ['npm', 'run', 'test:river'],
  ['npm', 'run', 'test:motion'],
]) {
  try {
    execFileSync(command, args, { stdio: 'inherit' })
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
