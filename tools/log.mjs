// Fails when a branch changes the scene without a note in log/. One note can
// cover a whole release. See log/README.md. Also follows every link between the
// guides, because a page that cannot be found is not read.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile, readdir } from 'node:fs/promises'

const root = new URL('../', import.meta.url)
const git = (...args) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
const attempt = (...args) => {
  try {
    return git(...args)
  } catch {
    return ''
  }
}
const faults = []

for (const file of await readdir(new URL('log/', root))) {
  if (file === 'README.md') continue
  const text = await readFile(new URL(`log/${file}`, root), 'utf8')
  if (!/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.md$/.test(file))
    faults.push(`log/${file}: name it date-what-changed.md`)
  if (!text.startsWith('# ')) faults.push(`log/${file}: start with a title`)
  if (!/^## (Worked|Did not work)$/m.test(text))
    faults.push(`log/${file}: needs "Worked" or "Did not work"`)
}

const folder = async (path) =>
  (await readdir(new URL(path, root))).filter((f) => f.endsWith('.md')).map((f) => path + f)
const guides = ['CLAUDE.md', 'README.md']
for (const path of ['docs/', 'docs/places/', 'crafts/', 'critique/', 'log/'])
  guides.push(...(await folder(path)))
for (const guide of guides) {
  const text = await readFile(new URL(guide, root), 'utf8')
  for (const [, link] of text.matchAll(/\]\(([^)#\s]+)[^)]*\)/g))
    if (!/^[a-z]+:/.test(link) && !existsSync(new URL(link, new URL(guide, root))))
      faults.push(`${guide}: links to ${link}, which does not exist`)
}

// Hosted checks fetch one commit, so there may be no common ancestor to use.
if (process.env.GITHUB_ACTIONS && process.env.GITHUB_EVENT_NAME === 'pull_request')
  attempt('fetch', '--depth=1', 'origin', '+refs/heads/main:refs/remotes/origin/main')
const main = attempt('rev-parse', '--verify', 'origin/main')
if (main) {
  const base = attempt('merge-base', main, 'HEAD') || main
  const changed = attempt('diff', '--name-only', '--diff-filter=AMR', base, 'HEAD').split('\n')
  const scene = changed.filter((f) => /^(src|public)\//.test(f))
  const noted = changed.some((f) => /^log\/\d/.test(f))
  if (scene.length && !noted)
    faults.push(`${scene.length} scene files changed and log/ has no note about it. See log/README.md`)
}

if (faults.length) {
  console.error(faults.join('\n'))
  process.exit(1)
}
console.log('The work log is up to date, and the links between the guides work')
