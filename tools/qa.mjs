// Exercise the same routes on a checkout or its Pages deployment. Run one
// browser at a time so GPU timing probes never compete for the device.
import { execFileSync } from 'node:child_process'
const args = process.argv.slice(2)
const live = args.includes('--live')
if (args.length !== Number(live)) throw Error('Use npm run qa or npm run qa -- --live')
const run = (script, ...args) => execFileSync('npm', ['run', script, ...args], { stdio: 'inherit' })
if (live) {
  const rev = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], { encoding: 'utf8' }).trim()
  process.env.SITE_URL = 'https://simonlast.org/paris-exposition/?v=' + rev
  process.env.VITE_BUILD = rev
  run('test:e2e')
} else {
  delete process.env.SITE_URL
  run('check')
}
for (const script of ['test:targets', 'test:orbs', 'test:shadow', 'test:reflections', 'test:weather'])
  run(script)
run('compare', ...(live ? [] : ['--', '--details']))
run('survey')
execFileSync(process.execPath, ['tests/performance.mjs'], { stdio: 'inherit' })
run('test:river')
