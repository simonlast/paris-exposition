// Keep the source catalogue whole. `npm run bake -- sources` sorts it and makes
// thumbnails. `node tools/sources.mjs --check` reports what is missing and fails.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { catalogue, files, licences, subjects, thumb } from '../src/archive/sources/catalogue.ts'
import { comparisonViews, photoPath, thumbPath } from '../src/archive/matches.ts'
import { places as plots } from '../src/world/model.ts'
import { noteMark } from './notes.mjs'

const check = process.argv.includes('--check')
// The archive's own name already stands beside its terms.
const label = (licence) => licences[licence]?.label ?? licence
const root = new URL('../', import.meta.url)
const at = (path) => new URL(path, root)
const read = (path) => JSON.parse(readFileSync(at(path), 'utf8'))
const all = catalogue(read('public/data/images.json'))
const known = subjects()
const places = new Set(plots.map((p) => p.ref))
const byId = new Map(all.map((s) => [s.id, s]))

// What the archive shows: one flat list, strongest photographs first.
const listing = 'public/data/sources.json'
const line = (s, place, w, h) =>
  JSON.stringify({
    id: s.id,
    title: s.title,
    maker: s.maker ?? '',
    date: s.date ?? '',
    archive: s.archive ?? '',
    link: s.link,
    licence: label(s.licence),
    colour: !!s.colour,
    place,
    type: s.type,
    w,
    h,
    thumb: thumb(s) ?? null,
    image: thumb(s) ? (s.image ?? s.large) : null,
    supports: s.supports,
    shows: s.shows ?? '',
    // The version of its note in public/data/notes, where it has one.
    notes: noteMark(s.id),
  })
function build(looks) {
  const seen = new Map()
  const compared = new Set(comparisonViews.map((m) => m.id))
  const rows = all
    .filter((s) => s.title && s.link)
    .map((s) => {
      const [w, h, look] = looks[s.id] ?? [null, null, 0]
      return { s, w, h, look: look + (compared.has(s.id) ? 0.25 : 0) }
    })
    .sort((a, b) => b.look - a.look || a.s.id.localeCompare(b.s.id))
  for (const r of rows) {
    // Léon and Dumas often exposed two plates. Keep the pair well apart.
    const n = seen.get(r.s.title) ?? 0
    seen.set(r.s.title, n + 1)
    r.score =
      r.look - 0.45 * Math.min(n, 3) - (r.s.state === 'demolition' ? 2 : r.s.state === 'later' ? 3 : 0)
    if (!thumb(r.s)) r.score -= 10
    if (r.s.type === 'material') r.score -= 10
    else if (r.s.type !== 'photograph') r.score -= 0.6
  }
  rows.sort((a, b) => b.score - a.score || a.s.id.localeCompare(b.s.id))
  const place = (s) => {
    for (const id of s.supports) {
      const k = known.get(id)
      if (k && (k.place || places.has(id))) return k.place ?? id
    }
    return null
  }
  return '[\n' + rows.map((r) => line(r.s, place(r.s), r.w, r.h)).join(',\n') + '\n]\n'
}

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
      input: JSON.stringify(
        wanted.map(({ id, image, large, colour }) => ({ id, image, large, plate: !!colour })),
      ),
      stdio: ['pipe', 'inherit', 'inherit'],
    })
  console.log(wanted.length, 'thumbnails made')
  writeFileSync(
    at(listing),
    build(JSON.parse(execFileSync('python3', ['tools/sourceLooks.py'], { cwd: root }))),
  )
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
  if (/^https?:\/\/[^/]+\/?$/.test(s.link ?? '')) need(false, 'links to a home page, not to the item')
  need(licences[s.licence], 'no listed licence (' + s.licence + ')')
  need(s.supports.length, 'does not say what it supports')
  for (const id of s.supports) need(id === '*' || known.has(id), 'unknown subject ' + id)
  if (!licences[s.licence]?.show) need(!s.image && !s.large, 'may only be linked, but names a picture')
  if (s.image) need(existsSync(at('public/' + s.image)), 'missing public/' + s.image)
  const small = thumb(s)
  if (small) need(existsSync(at('public/' + small)), 'no thumbnail. Run npm run bake -- sources')
}
// One photograph listed under two names would appear twice in the archive.
// Several pictures can come from one PDF.
const first = new Map()
for (const s of all) {
  if (s.type !== 'photograph' || !s.link || /\.pdf/.test(s.link)) continue
  if (first.has(s.link)) faults.push(s.id + ' · already listed as ' + first.get(s.link))
  else first.set(s.link, s.id)
}
for (const [id, s] of known)
  if (s.place && !known.has(s.place)) faults.push('Subject ' + id + ' · unknown place ' + s.place)
// A copy that was cut short shows nothing, or half a picture.
const whole = (path) => {
  if (!existsSync(at(path))) return false
  const b = readFileSync(at(path))
  return path.endsWith('.webp')
    ? b.toString('latin1', 0, 4) === 'RIFF' &&
        b.toString('latin1', 8, 12) === 'WEBP' &&
        b.readUInt32LE(4) + 8 <= b.length
    : b.readUInt16BE(0) === 0xffd8 && b.subarray(-4096).includes(Buffer.from([0xff, 0xd9]))
}
for (const s of all)
  if (s.title && thumb(s) && !whole('public/' + thumb(s)))
    faults.push(s.id + ' · broken thumbnail. Delete it and run npm run bake -- sources')
// The orbs and the archive show the thumbnail, the open comparison the photograph.
for (const m of comparisonViews)
  for (const path of [thumbPath(m), photoPath(m)])
    if (!whole('public' + path.slice(1)))
      faults.push(`Comparison ${m.id} · no picture at public${path.slice(1)}`)
for (const m of comparisonViews)
  if (!byId.has(m.id)) faults.push('Comparison ' + m.id + ' · not in the catalogue')

// Every picture the site serves needs an owner. These are the exceptions.
const made = {
  // Drawn by the scene itself, computed from its own geometry, or drawn for the tab.
  computed:
    /(-probe|-sky|court|dining-field|vitrail-(?:\w+-light|lining|ceiling|floor|plain|\w+-lean))\.(webp|png)$|^src\/(ground\/zones\.png|places\/galerie\/fascia(-relief)?\.webp)$|^public\/(icons\/\d+\.png|ground\/wear\.jpg|light\/(plates\/)?[\w-]+\.(webp|png))$/,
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
const pictures = [...walk('public/'), ...walk('src/')].filter((f) =>
  /\.(jpe?g|png|webp|gif|ktx2)$/.test(f),
)
for (const f of pictures) {
  if (claimed.has(f) || Object.values(made).some((r) => r.test(f))) continue
  // A photograph's thumbnail, preview, crop and full scan share its name.
  const held = f.match(
    /^public\/photos\/(?:thumbs\/|full\/|plates\/|controls\/)?([^/]+?)(?:-preview)?\.\w+$/,
  )
  if (held && byId.has(held[1])) continue
  faults.push('No source listed for ' + f)
}
const listed = new Map((existsSync(at(listing)) ? read(listing) : []).map((r) => [r.id, r]))
const plain = (s, licence = s.licence) => [s.title, s.link, licence, s.supports.join()].join('|')
for (const s of all)
  if (s.title && (!listed.has(s.id) || plain(listed.get(s.id)) !== plain(s, label(s.licence))))
    faults.push(s.id + ' · the built list is out of date. Run npm run bake -- sources')
for (const id of listed.keys()) if (!byId.has(id)) faults.push(id + ' · still in the built list')
const count = (f) => all.filter((s) => s.title && f(s)).length
console.log(
  `${count(() => true)} sources: ${count((s) => s.colour)} colour photographs, ${count((s) => s.type === 'plate')} plates, ` +
    `${count((s) => s.type === 'material')} surface scans. ${count((s) => !licences[s.licence]?.show)} are linked only.`,
)
if (waiting.length) console.log('Waiting for their records:', waiting.join(', '))
if (faults.length) {
  console.error(faults.slice(0, 60).join('\n') + '\n' + faults.length + ' to fix')
  process.exitCode = 1
}
