// Moves files to where map.mjs says, and rewrites every path that names them: imports,
// new URL, links in guides, paths from the root in tools and notes. Nothing else changes.
//   node tools/move/move.mjs         on a clean checkout
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, normalize, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { to } from './map.mjs'

const files = execFileSync('git', ['ls-files'], { encoding: 'utf8', maxBuffer: 1 << 28 })
  .split('\n')
  .filter((f) => f && existsSync(f))
const has = new Set(files)
const moved = files.filter((f) => to(f) !== f)
const goals = new Set(files.map(to))
if (goals.size !== files.length) throw Error('Two files would go to one place')

const text = /\.(ts|mjs|js|css|html|py|sh|yml|md|json)$/
// The archive says what was true then. The shapes are known by every byte of these six.
const left =
  /^(docs\/history\/|tools\/move\/|tools\/shade\/|public\/|package-lock)|^src\/marquetry\/(shape|cut|measure|likeness|exposed|file)\.ts$/
const ends = ['', '.ts', '.js', '.mjs', '/index.ts']
const find = (path) => {
  for (const end of ends) if (has.has(path + end)) return [path + end, end]
}
// A path keeps its ending, or the lack of one.
const short = (path, end) =>
  end === '/index.ts' ? dirname(path) : end ? path.replace(/\.\w+$/, '') : path
const folders = new Set(files.flatMap((f) => (f.startsWith('src/') ? [dirname(f)] : [])))

// Files that get another name, as long as no other file has the old one.
const count = new Map()
for (const f of files) count.set(basename(f), (count.get(basename(f)) ?? 0) + 1)
const renamed = new Map(
  moved
    .filter((f) => f.endsWith('.ts') && basename(f) !== basename(to(f)) && count.get(basename(f)) === 1)
    .map((f) => [basename(f), to(f)]),
)
const records = /^research\/reviews\//

let rewritten = 0
for (const file of files) {
  if (!text.test(file) || left.test(file)) continue
  const before = readFileSync(file, 'utf8')
  // Only what names a moved file, or stands in one, can change.
  const from = dirname(file)
  const goal = dirname(to(file))
  let after = before
  if (!file.endsWith('.json'))
    after = after.replace(
      /(['"`(])((?:\.{1,2}\/|(?<=\]\()(?=[\w]))[^'"`)\s?#]*)/g,
      (all, open, path) => {
        const found = find(normalize(join(from, path)))
        if (!found || (to(found[0]) === found[0] && from === goal)) return all
        let there = short(relative(goal, to(found[0])), found[1])
        if (!there.startsWith('.') && path.startsWith('.')) there = './' + there
        return open + there
      },
    )
  after = after.replace(/(?<![\w./-])((?:\.{0,2}\/)*)(src\/[\w\-./]*\w)/g, (all, up, path) => {
    const found = find(path)
    if (found) return to(found[0]) === found[0] ? all : up + short(to(found[0]), found[1])
    return folders.has(path) ? up + dirname(to(path + '/any.ts')) : all
  })
  // Tools and tests that load a file by its name below src: mod('britishLantern').
  after = after.replace(/\b(mod|load|read)\('([\w\-./]+)'\)/g, (all, call, name) => {
    const found = find('src/' + name)
    if (!found || to(found[0]) === found[0]) return all
    return `${call}('${short(to(found[0]), found[1]).replace(/^src\//, '')}')`
  })
  // The same with an ending, in lists and calls: 'cours/materials.ts'.
  if (/^(tools|tests)\//.test(file) && /src\/['`$]|['"]src['"]/.test(before))
    after = after.replace(
      /(?<=read\()'([\w-]+\.\w+)'|'([\w-]+\/[\w\-./]+\.\w+)'/g,
      (all, call, name = call) => (has.has('src/' + name) ? `'${to('src/' + name).slice(4)}'` : all),
    )
  // Comments that say only "roof.ts".
  if (renamed.size && !records.test(file))
    after = after.replace(/(?<![\w./-])\w+\.ts\b/g, (name) => {
      const there = renamed.get(name)
      if (!there) return name
      return dirname(there) === goal ? basename(there) : there.replace(/^src\//, '')
    })
  if (after === before) continue
  writeFileSync(file, after)
  rewritten++
}
for (const file of moved) {
  mkdirSync(dirname(to(file)), { recursive: true })
  renameSync(file, to(file))
}
console.log(`${moved.length} files moved, ${rewritten} rewritten`)

// One look for all of src, while every file moves anyway. Not the library, whose bytes count.
const { format, resolveConfig } = await import(
  pathToFileURL(join(process.cwd(), 'node_modules/prettier/index.mjs')).href
)
const options = await resolveConfig(join(process.cwd(), 'src/app/main.ts'))
let shaped = 0
for (const file of files.map(to)) {
  if (!/^src\/.*\.ts$/.test(file) || file.startsWith('src/marquetry/')) continue
  const before = readFileSync(file, 'utf8')
  const after = await format(before, { ...options, filepath: file })
  if (after === before) continue
  writeFileSync(file, after)
  shaped++
}
console.log(`${shaped} files of src brought to one look`)
