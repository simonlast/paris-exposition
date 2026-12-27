// A lasting note on every photograph: why our scene looks as it does beside it.
//
//   npm run notes                        builds the files that the site shows
//   npm run notes -- seen A45501S A47208 marks notes as read again and still true
//   npm run notes -- due                 lists notes to read again, by owner
//   node tools/notes.mjs --check                  checks them
//
// Write notes/<photo id>.md. The rules are in notes/README.md. Scores are never
// written there: they come from the judges' records in docs/critique/.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { catalogue } from '../src/archive/sources/catalogue.ts'
import { comparisonViews } from '../src/archive/matches.ts'

const root = fileURLToPath(new URL('../', import.meta.url))
const at = (path) => join(root, path)
const load = (path) => JSON.parse(readFileSync(at(path), 'utf8'))
const built = 'public/data/notes/'

// The parts of a note, in the order in which a visitor reads them.
export const titles = [
  'The scene now',
  'Why it looks this way',
  'Left out or changed',
  'Inferred',
  'What still differs',
  'Must not be lost',
]
const linked = /\[\[([^\]]+)\]\]/g
const list = (text) => /^- /.test(text)

// One note, from its own words alone.
export function parse(text) {
  const [, head, body] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/) ?? [, '', text]
  const facts = {}
  for (const line of head.split('\n').filter(Boolean)) {
    const [, key, value] = line.match(/^(\w+): *(.*)$/) ?? [, line, '']
    facts[key] = value
  }
  const [title, ...rest] = body.trim().split(/^## /m)
  const parts = rest.map((part) => {
    const cut = part.indexOf('\n')
    const text = part.slice(cut + 1).trim()
    // Lines wrap in the file and run on for the reader. Items stay apart.
    const plain = text
      .split(/\n{2,}|\n(?=- )/)
      .map((p) => p.replaceAll(/\s*\n\s*/g, ' ').replace(/^- /, '• '))
    return { title: part.slice(0, cut).trim(), text: plain.join(list(text) ? '\n' : '\n\n') }
  })
  const past = parts.find((p) => p.title === 'History')
  const history = (past?.text ?? '')
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [, release, text] = line.match(/^• ([\d.]+): (.+)$/) ?? []
      return { release, text }
    })
  return {
    heading: title.replace(/^# /, '').trim(),
    facts,
    history,
    sections: parts.filter((p) => p !== past),
  }
}

// Sentences that name a photograph, for the note of the one they name.
export function mentions(note) {
  const found = new Map()
  for (const { text } of note.sections)
    for (const sentence of text.split(/(?<=[.!?])\s+|\n+/)) {
      for (const [, id] of sentence.matchAll(linked)) {
        const all = found.get(id) ?? []
        const words = sentence.replace(/^• /, '')
        if (!all.includes(words)) all.push(words)
        found.set(id, all)
      }
    }
  return found
}

const half = (x) => Math.round(x * 2) / 2
const five = [
  ['light', 'Light'],
  ['exposure', 'Exposure'],
  ['surfaces', 'Surfaces'],
  ['shape', 'Shape and foliage'],
  ['air', 'Air and imperfection'],
]
const number = (release) => Number(release.replace('release-', ''))
const isRelease = (release) => /^release-[\d.]+$/.test(release)
// The judges give the gap that is left. A visitor reads how much is reached, out of ten.
export function scored(id, view, realism = {}) {
  // A first look was quick and mild. It is no yardstick for the later judgings.
  const verdicts = (view?.verdicts ?? []).filter((v) => v.by !== 'first look')
  const match = (v) => half(10 * (1 - v.off / 4))
  const rows = []
  if (verdicts.length)
    rows.push({ name: 'Match', now: match(verdicts.at(-1)), best: Math.max(...verdicts.map(match)) })
  const judged = Object.keys(realism)
    .filter((r) => isRelease(r) && realism[r].photo?.[id])
    .sort((a, b) => number(a) - number(b))
    .map((r) => realism[r].photo[id])
  if (judged.length)
    for (const [key, name] of five) {
      const all = judged.map((j) => half(10 * (1 - j[key] / 5)))
      rows.push({ name, now: all.at(-1), best: Math.max(...all) })
    }
  const byRelease = new Map(
    verdicts
      .filter((v) => isRelease(v.release))
      .map((v) => [v.release.replace('release-', ''), match(v)]),
  )
  return { rows, byRelease }
}

// A picture that a release changed asks for a look at its note, unless someone
// has read the note since the release before.
export function due(seen, pictures, releases) {
  const last = pictures?.at(-1)?.release
  if (!last || !releases[last]) return false
  const before = Object.keys(releases).filter((r) => number(r) < number(last))
  const since = before.length ? releases[before.sort((a, b) => number(a) - number(b)).at(-1)] : ''
  return Date.parse(seen) < Date.parse(since)
}

const day = (seen) => /^\d{4}-\d\d-\d\dT\d\d:\d\dZ$/.test(seen ?? '')
const compass = [
  'north',
  'north-east',
  'east',
  'south-east',
  'south',
  'south-west',
  'west',
  'north-west',
]

function run(args) {
  const files = existsSync(at('notes'))
    ? readdirSync(at('notes')).filter((f) => f.endsWith('.md') && f !== 'README.md')
    : []
  const [mode, ...ids] = args.filter((a) => !a.startsWith('--'))
  if (mode === 'seen') {
    const now = new Date().toISOString().slice(0, 16) + 'Z'
    for (const id of ids) {
      const path = at(`notes/${id}.md`)
      const text = readFileSync(path, 'utf8')
      if (!/^seen: .*$/m.test(text)) throw new Error(`${id}: the note has no "seen" line`)
      writeFileSync(path, text.replace(/^seen: .*$/m, 'seen: ' + now))
    }
  }
  const views = load('docs/critique/views.json')
  const releases = load('docs/critique/releases.json')
  const realism = existsSync(at('docs/critique/five.json')) ? load('docs/critique/five.json') : {}
  const sources = new Map(catalogue(load('public/data/images.json')).map((s) => [s.id, s]))
  const cameras = new Map(comparisonViews.map((m) => [m.id, m]))
  const notes = new Map(
    files.map((f) => [f.slice(0, -3), parse(readFileSync(at('notes/' + f), 'utf8'))]),
  )
  const waiting = [...notes].filter(([id, n]) => due(n.facts.seen, views[id]?.pictures, releases))
  const byOwner = Object.groupBy(waiting, ([id]) => views[id].owner)
  const remind = () => {
    for (const [owner, all] of Object.entries(byOwner))
      console.log(`${owner}: ${all.map(([id]) => id).join(', ')}`)
  }
  if (mode === 'due') {
    remind()
    console.log(`${waiting.length} of ${notes.size} notes to read again`)
    return
  }

  const faults = []
  const back = new Map()
  for (const [id, note] of notes)
    for (const [to, texts] of mentions(note)) {
      if (!sources.has(to)) faults.push(`${id}: names ${to}, which is not in the source catalogue`)
      if (to === id) faults.push(`${id}: links to itself`)
      back.set(to, [...(back.get(to) ?? []), { id, text: texts.join(' ') }])
    }
  const pages = new Map()
  for (const [id, note] of notes) {
    const need = (ok, text) => ok || faults.push(`${id}: ${text}`)
    const { facts, sections } = note
    need(sources.has(id), 'is not in the source catalogue')
    need(day(facts.seen), 'needs "seen: 2026-12-22T22:30Z". Run npm run notes -- seen ' + id)
    need(sections.length, 'is empty')
    for (const s of sections) {
      need(titles.includes(s.title), `has a part "${s.title}". Use ${titles.join(', ')} or History`)
      need(s.text, `"${s.title}" is empty. Leave the part out`)
      need(
        !/\b(cmsg_|Claude|thread|prompt|agent)\b/i.test(s.text),
        `"${s.title}" speaks of our own work`,
      )
    }
    const order = sections.map((s) => titles.indexOf(s.title))
    need(
      order.every((n, i) => !i || n > order[i - 1]),
      `keeps its parts in this order: ${titles.join(', ')}`,
    )
    for (const h of note.history) need(h.release, 'a line of History starts with the release, "- 27: …"')

    const { rows, byRelease } = scored(id, views[id], realism)
    const match = rows[0]?.name === 'Match' ? rows[0] : undefined
    if (facts.expect) {
      const goal = Number(facts.expect)
      need(goal > 0 && goal <= 10, '"expect" is a score out of ten')
      need(facts.why, 'says what it expects but not "why"')
      if (match) Object.assign(match, { expected: goal, why: facts.why })
      else rows.unshift({ name: 'Match', expected: goal, why: facts.why })
    }
    // Two judges can differ by half a step, which is 1.5 out of ten once rounded.
    if (match && match.best - match.now > 1.5)
      need(
        facts.lower,
        `scores ${match.now}, below its best of ${match.best}. Say why in "lower", or go back`,
      )
    if (facts.lower && match) match.why = [facts.lower, match.why].filter(Boolean).join(' ')

    const s = sources.get(id),
      m = cameras.get(id)
    const about = []
    if (s)
      about.push(
        `${s.title}. ${[s.maker, s.date].filter(Boolean).join(', ')}. [${s.archive || 'Source'}](${s.link}).`,
      )
    if (m)
      about.push(
        m.flight
          ? `Taken from the air, looking ${compass[Math.round(m.yaw / 45 + 8) % 8]}.`
          : `The camera stood ${m.eye.toFixed(1)} m above the ground and looked ${compass[Math.round(m.yaw / 45 + 8) % 8]}.`,
      )
    const history = note.history.map((h) => ({
      release: h.release,
      ...(byRelease.has(h.release) ? { score: byRelease.get(h.release) } : {}),
      text: h.text,
    }))
    pages.set(id, {
      sections: [
        ...sections,
        ...(about.length ? [{ title: 'The photograph', text: about.join('\n\n') }] : []),
      ],
      ...(back.has(id) ? { mentionedBy: back.get(id) } : {}),
      ...(rows.length ? { scores: rows } : {}),
      ...(history.length ? { history } : {}),
    })
  }

  const check = args.includes('--check')
  mkdirSync(at(built), { recursive: true })
  for (const f of readdirSync(at(built)))
    if (!pages.has(f.slice(0, -5)))
      check ? faults.push(`${built}${f} has no note. Run npm run notes`) : rmSync(at(built + f))
  for (const [id, page] of pages) {
    const path = at(`${built}${id}.json`),
      text = JSON.stringify(page) + '\n'
    if (!check) writeFileSync(path, text)
    else if (!existsSync(path) || readFileSync(path, 'utf8') !== text)
      faults.push(`${id}: the built note is out of date. Run npm run notes`)
  }
  if (!check) stamp()
  else
    for (const { id, notes: mark } of load('public/data/sources.json'))
      if (mark !== noteMark(id))
        faults.push(`${id}: its mark in sources.json is out of date. Run npm run notes`)
  if (faults.length) {
    console.error(faults.join('\n'))
    process.exitCode = 1
  }
  const bare = comparisonViews.filter((m) => !notes.has(m.id)).length
  console.log(
    `${notes.size} notes, ${bare} comparisons still without one, ${waiting.length} to read again`,
  )
  if (waiting.length) remind()
}

// The largest difference that a note still names.
export function nextStep(id) {
  const path = at(`notes/${id}.md`)
  if (!existsSync(path)) return undefined
  const part = parse(readFileSync(path, 'utf8')).sections.find((s) => s.title === 'What still differs')
  return part?.text.split('\n')[0].replace(/^• /, '').replaceAll(linked, '$1')
}

// Ten digits that change with the file, so that nobody is shown an old note.
export function noteMark(id) {
  const path = at(`${built}${id}.json`)
  if (!existsSync(path)) return undefined
  return createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 10)
}
function stamp() {
  const path = at('public/data/sources.json')
  const rows = JSON.parse(readFileSync(path, 'utf8')).map((s) => ({ ...s, notes: noteMark(s.id) }))
  writeFileSync(path, '[\n' + rows.map((r) => JSON.stringify(r)).join(',\n') + '\n]\n')
}

if (process.argv[1] === fileURLToPath(import.meta.url)) run(process.argv.slice(2))
