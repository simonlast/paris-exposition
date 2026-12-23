// Join finished branches with main and make the result ready to publish.
//   npm run join -- [branch or commit ...]
// Run it on your own branch with nothing uncommitted. It merges main and then
// each branch, runs the checks side by side, and makes again only the baked
// files that no longer fit. Bounced light is the exception: it takes minutes and
// has no check, so add --light when buildings or trees moved. It needs Python with
// numpy and embreex.
import { execFileSync, spawn } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const args = process.argv.slice(2)
const light = args.includes('--light')
const branches = args.filter((a) => a !== '--light')
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1 << 28 }).trim()
const lines = (text) => text.split('\n').filter(Boolean)
// Tools write these, so either side will do: the checks below make them again.
const baked =
  /^(public\/data\/sources\.json|critique\/(climb|grow)\.md|src\/(lawns|solids)\.json|src\/(ground\/(zones\.png|kerbs\.json)|[\w-]+\.(bin|png)))$/

// Merge a catalogue entry by entry. Null when both sides changed the same one.
function entries(path) {
  const side = (n) => {
    try {
      return JSON.parse(git('show', `:${n}:${path}`))
    } catch {
      return {}
    }
  }
  const [base, ours, theirs] = [1, 2, 3].map(side)
  if ([base, ours, theirs].some(Array.isArray)) return null
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
  const out = { ...ours }
  for (const id of new Set([...Object.keys(base), ...Object.keys(theirs)])) {
    if (same(theirs[id], base[id]) || same(theirs[id], ours[id])) continue
    if (!same(ours[id], base[id])) return null
    if (theirs[id] === undefined) delete out[id]
    else out[id] = theirs[id]
  }
  return JSON.stringify(out, null, 1) + '\n'
}
function merge(ref) {
  try {
    git('merge', '--no-edit', ref)
  } catch {
    const left = []
    for (const path of lines(git('diff', '--name-only', '--diff-filter=U'))) {
      if (baked.test(path)) git('checkout', '--ours', '--', path)
      else {
        const joined = /^research\/sources\/[\w-]+\.json$/.test(path) && entries(path)
        if (!joined) {
          left.push(path)
          continue
        }
        writeFileSync(path, joined)
      }
      git('add', '--', path)
    }
    if (left.length || !lines(git('status', '--porcelain')).length) {
      console.error(`${ref} clashes in:\n  ${left.join('\n  ')}`)
      console.error('Resolve these, commit, and run this again with the branches that are left.')
      process.exit(1)
    }
    git('commit', '--no-edit', '-q')
  }
  console.log('joined', ref)
}

const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'))
function run(command) {
  return new Promise((done) => {
    let text = ''
    const task = spawn('bash', ['-c', command])
    for (const stream of [task.stdout, task.stderr]) stream.on('data', (d) => (text += d))
    task.on('close', (code) => done({ ok: code === 0, text }))
  })
}
const failed = []
const problem = (text) =>
  lines(text)
    .filter((l) => /^not ok|^\s+not ok|Error|FAIL|error TS|to fix/.test(l))
    .slice(0, 12)
    .join('\n') || lines(text).slice(-8).join('\n')
async function step(name, command, bake) {
  const began = Date.now()
  let result = await run(command)
  let note = ''
  if (!result.ok && bake) {
    await run(bake)
    result = await run(command)
    note = ', made again'
  }
  console.log(
    `${result.ok ? 'ok  ' : 'FAIL'} ${name}${note} (${Math.round((Date.now() - began) / 1000)} s)`,
  )
  if (!result.ok) failed.push(name + '\n' + problem(result.text))
}
// "npm run x" steps stand for the command behind them.
const plain = (c) => {
  const [, name, rest] = c.match(/^npm run ([\w:-]+)(?: -- (.*))?$/) ?? []
  return name ? plain(scripts[name] + (rest ? ' ' + rest : '')) : c
}

if (git('status', '--porcelain')) throw Error('Commit your work first')
git('fetch', '-q', 'origin')
merge('origin/main')
for (const b of branches) {
  let ref = b
  try {
    git('rev-parse', '--verify', '-q', 'origin/' + b)
    ref = 'origin/' + b
  } catch {}
  merge(ref)
}
if (light) {
  for (const command of ['node tools/bounce.mjs', 'python3 tools/bounce.py 160']) {
    const { ok, text } = await run(command)
    if (!ok) throw Error(command + '\n' + problem(text))
    console.log('ok  ', command)
  }
}
const checks = scripts['check:assets'].split(' && ').map(plain)
const bakeOf = (c) => (c.endsWith(' --check') ? c.slice(0, -8) : undefined)
// The others read these two.
const first = checks.filter((c) => /sources|groundZones/.test(c))
await Promise.all(first.map((c) => step(c, c, bakeOf(c))))
const queue = [
  ['types', 'npx tsc --noEmit'],
  ['unit tests', 'npm test'],
  ...checks.filter((c) => !first.includes(c)).map((c) => [c, c, bakeOf(c)]),
]
await Promise.all(
  [0, 1, 2].map(async () => {
    while (queue.length) await step(...queue.shift())
  }),
)
// Also maps the lawns again, from the same scene.
await step('geometry', 'npm run test:geometry -- --write')
await step('walking on lawns', 'node --test tests/lawns.test.mjs')
if (git('status', '--porcelain')) {
  console.log(git('status', '--short'))
  git('add', '-A')
  git('commit', '-qm', 'Make the baked files again for the joined scene')
}
if (failed.length) {
  console.error('\n' + failed.join('\n\n'))
  process.exit(1)
}
console.log('Ready. Push, open a pull request, and merge it when its checks pass.')
