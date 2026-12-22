// Keep the source catalogue whole. `npm run sources` sorts it and makes
// thumbnails. `npm run check:sources` reports what is missing and fails.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { catalogue, files, licences, subjects, thumb } from '../src/sources/catalogue.ts'
import { comparisonViews } from '../src/matches.ts'

const check = process.argv.includes('--check')
const root = new URL('../', import.meta.url)
const at = (path) => new URL(path, root)
const read = (path) => JSON.parse(readFileSync(at(path), 'utf8'))
const all = catalogue(read('public/data/images.json'))
const known = subjects()
const byId = new Map(all.map((s) => [s.id, s]))

if (!check) {
  for (const [name, file] of Object.entries(files)) {
    const sorted = Object.fromEntries(
      Object.entries(file).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })),
    )
    writeFileSync(at(`research/sources/${name}.json`), JSON.stringify(sorted, null, 1) + '\n')
  }
  const wanted = all.filter((s) => thumb(s) && !existsSync(at('public/' + thumb(s))))
  if (wanted.length)
    execFileSync('python3', ['tools/sourceThumbs.py'], {
      cwd: root,
      input: JSON.stringify(wanted.map(({ id, image, large }) => ({ id, image, large }))),
      stdio: ['pipe', 'inherit', 'inherit'],
    })
  console.log(wanted.length, 'thumbnails made')
}

const faults = [],
  waiting = []
const types = ['photograph', 'film', 'plan', 'plate', 'article', 'scan', 'material', 'drawing']
for (const s of all) {
  if (!s.title && !s.link) {
    // A record can arrive from another branch before its photograph does.
    waiting.push(s.id)
    continue
  }
  const need = (ok, text) => ok || faults.push(s.id + ' · ' + text)
  need(types.includes(s.type), 'unknown type ' + s.type)
  need(s.title, 'no title')
  need(/^https?:\/\//.test(s.link ?? ''), 'no link')
  need(licences[s.licence], 'no listed licence (' + s.licence + ')')
  need(s.supports.length, 'does not say what it supports')
  for (const id of s.supports) need(id === '*' || known.has(id), 'unknown subject ' + id)
  if (!licences[s.licence]?.show) need(!s.image && !s.large, 'may only be linked, but names a picture')
  if (s.image) need(existsSync(at('public/' + s.image)), 'missing public/' + s.image)
  const small = thumb(s)
  if (small) need(existsSync(at('public/' + small)), 'no thumbnail. Run npm run sources')
}
for (const [id, s] of known)
  if (s.place && !known.has(s.place)) faults.push('Subject ' + id + ' · unknown place ' + s.place)
for (const m of comparisonViews)
  if (!byId.has(m.id)) faults.push('Comparison ' + m.id + ' · not in the catalogue')

// Every picture the site serves needs an owner. These are the exceptions.
const made = {
  // Drawn by the scene itself, or computed from its own geometry.
  computed: /(-probe|-sky|court|dining-field)\.(webp|png)$|^public\/ground\/wear\.jpg$/,
  // Kept only so that older releases still open.
  retired: /^public\/bridge\/(salons|merchandise|frieze|setts-\w+|paving-\w+)\.jpg$/,
}
const claimed = new Set(
  all.flatMap((s) => [
    ...(s.image ? ['public/' + s.image] : []),
    ...(s.files ?? []).map((f) => (f.startsWith('src/') ? f : 'public/' + f)),
  ]),
)
for (const f of claimed) if (!existsSync(at(f))) faults.push('Listed file missing · ' + f)
const walk = (dir) =>
  readdirSync(at(dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(dir + e.name + '/') : [dir + e.name],
  )
const pictures = [...walk('public/'), ...readdirSync(at('src/')).map((f) => 'src/' + f)].filter((f) =>
  /\.(jpe?g|png|webp|gif|ktx2)$/.test(f),
)
for (const f of pictures) {
  if (claimed.has(f) || Object.values(made).some((r) => r.test(f))) continue
  // A photograph's thumbnail, preview, crop and full scan share its name.
  const held = f.match(/^public\/photos\/(?:thumbs\/|full\/|plates\/|controls\/)?([^/]+?)(?:-preview)?\.\w+$/)
  if (held && byId.has(held[1])) continue
  faults.push('No source listed for ' + f)
}
const count = (f) => all.filter(f).length
console.log(
  `${all.length} sources: ${count((s) => s.colour)} colour photographs, ${count((s) => s.type === 'plate')} plates, ` +
    `${count((s) => s.type === 'material')} surface scans. ${count((s) => !licences[s.licence]?.show)} are linked only.`,
)
if (waiting.length) console.log('Waiting for their records:', waiting.join(', '))
if (faults.length) {
  console.error(faults.slice(0, 60).join('\n') + '\n' + faults.length + ' to fix')
  process.exitCode = 1
}
