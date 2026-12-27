// Keeps the record of every photo comparison: its owner, a small picture from
// each release that changed it, the verdicts, Simon's comments and what is next.
//
//   node tools/matchScore.mjs --size=1400 --out=.test/record
//   npm run bake -- record release-9 --from=.test/record   adds a release
//   npm run bake -- record                                    rewrites the pages
//   node tools/record.mjs --check                              checks them
//
// Edit docs/critique/views.json and docs/critique/grow.json, never the pages. See docs/critique/README.md.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { comparisonViews } from '../src/archive/matches.ts'
import { nextStep } from './notes.mjs'

const root = new URL('../', import.meta.url).pathname
const at = (path) => join(root, path)
const load = (path) => JSON.parse(readFileSync(at(path), 'utf8'))
const args = process.argv.slice(2)
const check = args.includes('--check')
const release = args.find((a) => !a.startsWith('--'))
const from = args.find((a) => a.startsWith('--from='))?.slice(7)
const views = load('docs/critique/views.json')
const grow = load('docs/critique/grow.json')
const sources = new Map(load('public/data/sources.json').map((s) => [s.id, s]))
const names = new Map(comparisonViews.map((m) => [m.id, m.name]))
const faults = []
// Where a photograph has a note, its first remaining difference is the next step.
for (const [id, v] of Object.entries(views)) v.todo = nextStep(id) ?? v.next
const picture = (id, r) => `docs/critique/pictures/${id}/${r}.webp`

if (release) {
  if (!/^release-\d+$/.test(release) || !from) {
    console.error('npm run bake -- record release-9 --from=<folder of matchScore pictures>')
    process.exit(1)
  }
  const scores = JSON.parse(readFileSync(join(from, 'scores.json'), 'utf8'))
  const jobs = []
  for (const id of names.keys()) {
    const drawn = join(from, `${id}.jpg`)
    if (!existsSync(drawn)) continue
    views[id] ??= { owner: '', matters: 3, next: '', simon: [], verdicts: [], pictures: [] }
    const last = views[id].pictures.filter((p) => p.release !== release).at(-1)
    mkdirSync(at(`docs/critique/pictures/${id}`), { recursive: true })
    jobs.push({ id, drawn, last: last && at(picture(id, last.release)), out: at(picture(id, release)) })
  }
  // Only the views that this release changed get a new picture.
  const changed = JSON.parse(
    execFileSync('python3', [at('tools/recordPictures.py')], { input: JSON.stringify(jobs) }),
  )
  for (const id of changed) {
    const kept = views[id].pictures.filter((p) => p.release !== release)
    views[id].pictures = [...kept, { release, score: scores[id]?.score ?? null }]
  }
  writeFileSync(
    at('docs/critique/views.json'),
    JSON.stringify(views, (key, value) => (key === 'todo' ? undefined : value), 1) + '\n',
  )
  // When it was recorded, for the notes that nobody has read again since.
  const times = load('docs/critique/releases.json')
  times[release] ??= new Date().toISOString().slice(0, 16) + 'Z'
  writeFileSync(at('docs/critique/releases.json'), JSON.stringify(times, null, 1) + '\n')
  console.log(`${changed.length} of ${jobs.length} views changed in ${release}`)
}

// The parts that docs/critique/rules.md grades.
const parts = ['layout', 'shape', 'art', 'materials', 'planting', 'light', 'beauty']

// What is left to gain: how much a view matters, times how far off it still is.
const off = (v) => v.verdicts.at(-1)?.off ?? null
const gain = (v) => (off(v) === null ? -1 : v.matters * off(v))
const score = (v) => v.pictures.at(-1)?.score ?? null
const ranked = Object.entries(views)
  .filter(([id]) => names.has(id))
  .sort(
    ([a, v], [b, w]) => gain(w) - gain(v) || (score(v) ?? 99) - (score(w) ?? 99) || a.localeCompare(b),
  )

for (const [id, v] of Object.entries(views)) {
  const need = (ok, text) => ok || faults.push(`${id}: ${text}`)
  need(names.has(id), 'has a record but is no longer a comparison')
  need(v.owner, 'has no owner')
  need(v.matters >= 1 && v.matters <= 5, '"matters" goes from 1 to 5')
  for (const p of v.pictures)
    need(existsSync(at(picture(id, p.release))), `its ${p.release} picture is missing`)
  for (const j of v.verdicts)
    need(
      j.release && j.by && j.off >= 0 && j.off <= 4 && j.finds?.length,
      'a verdict needs release, by, off and finds',
    )
  for (const j of v.verdicts)
    need(
      (j.close ?? []).every(
        (c) => c.name && [c.real, c.true ?? true].every((x) => typeof x === 'boolean'),
      ),
      'a close-up needs a name, "real" and, beside a photograph, "true"',
    )
  for (const j of v.verdicts)
    need(
      Object.entries(j.parts ?? {}).every(([part, n]) => parts.includes(part) && n >= 0 && n <= 4),
      `grade these parts from 0 to 4: ${parts.join(', ')}`,
    )
}
for (const g of grow.photos) {
  const need = (ok, text) => ok || faults.push(`${g.id}: ${text}`)
  need(sources.has(g.id), 'is not in the source catalogue')
  need(!names.has(g.id), 'is located now, so take it off docs/critique/grow.json')
}

const cell = (text) =>
  String(text ?? '')
    .replaceAll('|', '\\|')
    .replaceAll('\n', ' ')
const photo = (id, width, up) => {
  const s = sources.get(id)
  return s?.thumb ? `<img src="${up}public/${s.thumb}" width="${width}" alt="Photograph ${id}">` : ''
}
const drawn = (id, p, width, up) =>
  p ? `<img src="${up}${picture(id, p.release)}" width="${width}" alt="Scene, ${p.release}">` : ''
const note = '<!-- Written by npm run bake -- record. Edit the JSON beside it instead. -->'
const slug = (owner) => owner.toLowerCase().replaceAll(/[^a-z]+/g, '-')

const pages = {}
const owners = [...new Set(ranked.map(([, v]) => v.owner))].filter(Boolean).sort()
const waiting = [...names.keys()].filter((id) => !views[id])
pages['docs/critique/climb.md'] = [
  '# Climb: the located photographs',
  note,
  `${names.size} photographs are located. Those with the most left to gain come first: how much a view matters (1 to 5), times how far off it is (0 passes for the photograph, 4 is barely the same place). [How a round works](README.md).`,
  waiting.length ? `Not recorded yet: ${waiting.join(', ')}.` : '',
  `By owner: ${owners.map((o) => `[${o}](views/${slug(o)}.md)`).join(' · ')}`,
  [
    '| | Photograph | Scene now | View | Owner | Matters × off | Largest difference |',
    '|---:|---|---|---|---|---:|---|',
    ...ranked.map(([id, v], i) => {
      const now = v.pictures.at(-1)
      const link = `[${cell(names.get(id))}](views/${slug(v.owner)}.md#${id.toLowerCase()})<br>${id}`
      return `| ${i + 1} | ${photo(id, 170, '../')} | ${drawn(id, now, 170, '../')} | ${link} | ${v.owner} | ${v.matters} × ${off(v) ?? '?'} | ${cell(v.todo || v.verdicts.at(-1)?.finds[0])} |`
    }),
  ].join('\n'),
]
for (const owner of owners) {
  const body = ranked
    .filter(([, v]) => v.owner === owner)
    .flatMap(([id, v]) => [
      `## ${id}`,
      `**${names.get(id)}** · matters ${v.matters} of 5`,
      [
        `| Photograph | ${v.pictures.map((p) => p.release.replace('-', ' ')).join(' | ')} |`,
        `|---|${v.pictures.map(() => '---').join('|')}|`,
        `| ${photo(id, 300, '../../')} | ${v.pictures.map((p) => drawn(id, p, 300, '../../')).join(' | ')} |`,
        `| Outline score | ${v.pictures.map((p) => p.score ?? '').join(' | ')} |`,
      ].join('\n'),
      v.simon.map((s) => `- **Simon, ${s.release.replace('-', ' ')}:** ${s.text}`).join('\n'),
      v.verdicts
        .map((j) => {
          const kept =
            j.kept === undefined ? '' : j.kept ? ', new version kept' : ', new version dropped'
          const title = `**${j.release.replace('-', ' ')}, ${j.by}: ${j.off} of 4 off${kept}**`
          const graded = Object.entries(j.parts ?? {}).map(([part, n]) => `${part} ${n}`)
          // A find that docs/critique/rules.md no longer counts stays readable, with the reason.
          const finds = j.finds.map((f, i) => {
            const why = j.aside?.[i + 1]
            return `${i + 1}. ${f}${why ? ` *Does not count: ${why}*` : ''}`
          })
          // Up close: would it pass for a photograph, and is it the same thing?
          const close = (j.close ?? []).map(
            (c) =>
              `| ${cell(c.name)} | ${c.real ? 'pass' : 'fail'} | ${c.true === undefined ? '' : c.true ? 'pass' : 'fail'} | ${cell(c.worst)} |`,
          )
          if (close.length)
            close.unshift('| Up close | Real | Accurate | Worst detail |', '|---|---|---|---|')
          return [title, graded.join(' · '), finds.join('\n'), close.join('\n')]
            .filter(Boolean)
            .join('\n\n')
        })
        .join('\n\n'),
      v.todo ? `**Next:** ${v.todo}` : '',
    ])
  pages[`docs/critique/views/${slug(owner)}.md`] = [`# ${owner}`, note, '[All views](../climb.md)', ...body]
}
const held = grow.held
pages['docs/critique/grow.md'] = [
  '# Grow: photographs to locate',
  note,
  `We hold ${held.pictures} pictures that may be shown. ${names.size} are located. ${held.outdoor} of the rest look outdoors at something we could place, and the best ${grow.photos.length} are ranked here. New places and directions come first. [How to locate one](README.md#locating-a-photograph).`,
  held.note ?? '',
  [
    '| | Photograph | Shows | First guess at the camera | Why it helps | Owner |',
    '|---:|---|---|---|---|---|',
    ...grow.photos.map((g, i) => {
      const s = sources.get(g.id)
      return `| ${i + 1} | ${photo(g.id, 170, '../')}<br>[${g.id}](${s?.link}) | ${cell(s?.title)}<br>${cell(s?.date)} | ${cell(g.guess)} | ${cell(g.why)} | ${g.owner} |`
    }),
  ].join('\n'),
  grow.skipped?.length
    ? `## Left out\n\n${grow.skipped.map((g) => `- ${g.id}: ${g.why}`).join('\n')}`
    : '',
]

mkdirSync(at('docs/critique/views'), { recursive: true })
for (const [path, blocks] of Object.entries(pages)) {
  const text = blocks.filter(Boolean).join('\n\n') + '\n'
  if (!check) writeFileSync(at(path), text)
  else if (!existsSync(at(path)) || readFileSync(at(path), 'utf8') !== text)
    faults.push(`${path} is out of date. Run npm run bake -- record`)
}
if (faults.length) {
  console.error(faults.join('\n'))
  process.exit(1)
}
console.log(
  `${ranked.length} of ${names.size} comparisons recorded, ${grow.photos.length} photographs to locate`,
)
if (release) execFileSync('node', [at('tools/notes.mjs'), 'due'], { stdio: 'inherit' })
