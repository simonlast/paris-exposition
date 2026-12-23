// Every check that draws the scene, one after another, on a machine with a graphics
// card. A release waits for it. The last lines belong in the release's log.
//   npm ci && npm run build && npm run check:drawn
import { execFileSync, spawnSync } from 'node:child_process'
import { cpus } from 'node:os'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const changed = git('status', '--porcelain')
if (changed) throw Error('Commit first, so that the result belongs to a commit:\n' + changed)
const checks = [
  'check:walk',
  'test:iron-dev',
  'test:iron-built',
  'test:lost-worker',
  'test:stale origin/main',
]
const lines = []
let failed = false
for (const check of checks) {
  const from = Date.now()
  const [name, ...rest] = check.split(' ')
  const { status } = spawnSync('npm', ['run', name, '--', ...rest], {
    stdio: 'inherit',
    env: { CARD: '1', ...process.env },
  })
  failed ||= status !== 0
  lines.push(`${status === 0 ? '✓' : '✗'} ${check} · ${Math.round((Date.now() - from) / 1000)} s`)
}
console.log(
  `\nDrawn checks of ${git('rev-parse', 'HEAD')} on ${cpus()[0].model}, ${new Date().toISOString()}`,
)
console.log(lines.join('\n'))
process.exit(failed ? 1 : 0)
