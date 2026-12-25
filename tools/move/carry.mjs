// Carries a branch across the large move of files. Run it on the branch, with nothing
// uncommitted, once the move is on main:
//   git fetch origin && git show origin/main:tools/move/carry.mjs > /tmp/carry.mjs && node /tmp/carry.mjs
// It joins main as it was before the move, moves this branch in the same way, and joins the
// two. Files that only this branch has go where the rules of map.mjs put them. Nothing is
// pushed, and `git reset --hard ORIG_HEAD` takes it back.
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 }).trim()
const fail = (text) => {
  console.error(text)
  process.exit(1)
}
process.chdir(git('rev-parse', '--show-toplevel'))
if (git('status', '--porcelain')) fail('Commit your work first.')
// The commit of the move says so in its message.
const moved =
  process.argv[2] ?? git('log', '-1', '--format=%H', '--grep=^Moves-files: all$', 'origin/main')
if (!moved) fail('main has not been moved yet.')
const start = git('rev-parse', 'HEAD')
if (spawnSync('git', ['merge-base', '--is-ancestor', moved, 'HEAD']).status === 0)
  fail('This branch has the move already.')

const before = git('rev-parse', moved + '^')
if (
  spawnSync('git', ['-c', 'merge.directoryRenames=true', 'merge', '--no-edit', before], {
    stdio: 'inherit',
  }).status
)
  fail(
    'Main as it was before the move clashes with this branch. Resolve it, commit, and run this again.',
  )

const folder = mkdtempSync(join(tmpdir(), 'carry-'))
const rules = join(folder, 'rules')
mkdirSync(rules)
for (const file of ['map.mjs', 'move.mjs'])
  writeFileSync(join(rules, file), git('show', `${moved}:tools/move/${file}`) + '\n')
/** A commit with the files of another, moved by the rules and by nothing else. */
function carried(commit, parent) {
  const tree = join(folder, commit)
  git('worktree', 'add', '-q', '--detach', tree, commit)
  try {
    symlinkSync(join(process.cwd(), 'node_modules'), join(tree, 'node_modules'))
    execFileSync('node', [join(rules, 'move.mjs')], { cwd: tree, stdio: 'inherit' })
    const inside = (...args) =>
      execFileSync('git', args, { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 }).trim()
    rmSync(join(tree, 'node_modules'))
    inside('add', '-A')
    const files = inside('write-tree')
    return git('commit-tree', files, ...(parent ? ['-p', parent] : []), '-m', 'Moved')
  } finally {
    git('worktree', 'remove', '--force', tree)
  }
}
// Both sides moved alike, so what is left between them is only what each changed.
const base = carried(before)
const ours = carried(git('rev-parse', 'HEAD'), base)
const result = spawnSync('git', ['merge-tree', '--write-tree', '--merge-base', base, moved, ours], {
  encoding: 'utf8',
})
const [files, ...said] = result.stdout.trim().split('\n')
rmSync(folder, { recursive: true, force: true })
const joined = git(
  'commit-tree',
  files,
  '-p',
  'HEAD',
  '-p',
  moved,
  '-m',
  'Carry the branch across the move',
)
git('reset', '--hard', '-q', joined)
git('update-ref', 'ORIG_HEAD', start)
if (result.status) {
  console.error(said.filter((line) => line.startsWith('CONFLICT')).join('\n'))
  fail('Look for <<<<<<< in these files, mend and commit them.')
}
console.log(`Carried. ${git('diff', '--shortstat', moved, 'HEAD')} against the moved main.`)
