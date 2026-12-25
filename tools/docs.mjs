// Follows every link between the guides, because a page that cannot be found is not read,
// and looks up every npm command they name.
import { existsSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const root = new URL('../', import.meta.url)
const { scripts } = JSON.parse(readFileSync(new URL('package.json', root), 'utf8'))
const guides = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '*.md'], {
  cwd: root,
  encoding: 'utf8',
})
  .split('\n')
  // The archive says what was true then. Reviews and notes have checks or lives of their own.
  .filter((f) => f && existsSync(new URL(f, root)) && !/^(docs\/history\/|research\/|notes\/A)/.test(f))
const faults = []
for (const guide of guides) {
  const text = readFileSync(new URL(guide, root), 'utf8')
  for (const [, link] of text.matchAll(/\]\(([^)#\s]+)[^)]*\)/g))
    if (!/^[a-z]+:/.test(link) && !existsSync(new URL(link, new URL(guide, root))))
      faults.push(`${guide}: links to ${link}, which does not exist`)
  for (const [, name] of text.matchAll(/npm run ([a-z][\w:-]*)/g))
    if (!scripts[name]) faults.push(`${guide}: names npm run ${name}, which does not exist`)
}
if (faults.length) {
  console.error(faults.join('\n'))
  process.exit(1)
}
console.log(`${guides.length} guides: every link and command exists`)
