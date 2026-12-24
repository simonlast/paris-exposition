// What a run of the benchmark says, in a few numbers, and the page that shows them all.
import { median, slowest } from './measure.js'

const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length
// The typical ratio counts, so one slow place does not drown the others.
const typical = (l) => Math.exp(mean(l.map(Math.log)))
const round = (v, n = 1) => (v === undefined || Number.isNaN(v) ? undefined : Number(v.toFixed(n)))
const both = (f) => ({ now: f('old'), next: f('new') })

// The usual frame over the places of a run of `scale`, at n² times the triangles.
const grown = (scale, n, side) => {
  const good =
    scale?.steps.find((s) => s.n === n)?.visits.filter((v) => v.side === side && v.stills) ?? []
  if (!good.length) return undefined
  const names = Object.keys(good[0].stills)
  return round(typical(names.map((k) => median(good.map((v) => median(v.stills[k].all))))))
}
export function summary({ sha, now, next, gpu, looks, speed, scale, date }) {
  const seen = speed?.visits ?? []
  const of = (side, value) => median(seen.filter((v) => v.side === side).map(value))
  const names = [
    ...new Set([
      ...(looks?.stills ?? []).filter((s) => !s.moving).map((s) => s.name),
      ...Object.keys(seen[0]?.stills ?? {}),
    ]),
  ]
  const places = names.map((name) => {
    const look = looks?.stills.find((s) => s.name === name)
    return {
      name,
      ...both((side) => ({
        ms: seen.length ? round(of(side, (v) => median(v.stills[name].all))) : undefined,
        flow: seen.length ? round(of(side, (v) => v.stills[name].flow)) : undefined,
        own: round(
          seen.length ? of(side, (v) => median(v.stills[name].own)) : looks?.cost?.[name]?.[side]?.own,
        ),
        triangles: seen.length
          ? of(side, (v) => v.stills[name].triangles)
          : looks?.cost?.[name]?.[side]?.triangles,
        calls: seen.length ? of(side, (v) => v.stills[name].calls) : looks?.cost?.[name]?.[side]?.calls,
        whole: round(look?.[side].mean, 4),
        worst: round(look?.[side].worst, 4),
      })),
      // How far apart the two versions are where they differ most.
      apart: round(look?.between?.worst ?? look?.between?.value, 4),
    }
  })
  const flights = Object.keys(seen[0]?.flights ?? {}).map((name) => ({
    name,
    ...both((side) => ({
      ms: round(of(side, (v) => median(v.flights[name].all))),
      slow: round(of(side, (v) => slowest(v.flights[name].all))),
      longest: round(
        Math.max(...seen.filter((v) => v.side === side).flatMap((v) => v.flights[name].all)),
      ),
    })),
  }))
  const flicker = (looks?.clips ?? [])
    .filter((c) => c.name.endsWith('-slowly'))
    .map((c) => ({
      name: c.name.replace('-slowly', ''),
      ...both((side) => round(100 * c[side].worst, 2)),
    }))
  const first = looks?.opening
  const total = both((side) => {
    const key = side === 'old' ? 'now' : 'next'
    const numbers = (list, k) => list.map((p) => p[key][k]).filter((v) => v !== undefined)
    const some = (l, f) => (l.length ? f(l) : undefined)
    return {
      ms: some(numbers(places, 'ms'), (l) => round(typical(l))),
      flow: some(numbers(places, 'flow'), (l) => round(typical(l))),
      same: grown(scale, 1, side),
      more: grown(scale, 3, side),
      slow: some(numbers(flights, 'slow'), (l) => round(typical(l))),
      longest: some(numbers(flights, 'longest'), (l) => Math.max(...l)),
      triangles: some(numbers(places, 'triangles'), (l) => round(typical(l) / 1e6, 2)),
      own: some(numbers(places, 'own'), (l) => round(typical(l))),
      worst: some(numbers(places, 'worst'), (l) => round(mean(l), 4)),
      flicker: some(
        flicker.map((c) => c[key]),
        (l) => round(mean(l), 2),
      ),
      opens: round(seen.length ? of(side, (v) => v.first / 1000) : first?.[side]?.first / 1000),
      ready: round(seen.length ? of(side, (v) => v.settled / 1000) : first?.[side]?.settled / 1000),
      shapes: round(seen.length ? of(side, (v) => v.memory.buffers) : first?.[side]?.memory.buffers, 0),
      pictures: round(
        seen.length ? of(side, (v) => v.memory.textures) : first?.[side]?.memory.textures,
        0,
      ),
    }
  })
  const entry = { id: `${sha}${next}${gpu ? '' : ' quick'}`, date, sha, now, next, mac: gpu }
  Object.assign(entry, { visits: seen.length || undefined, total, places, flights, flicker })
  return { ...entry, text: table(entry) }
}

// Where a frame goes, from proof.mjs cost, as part of the attempt it measured.
// Runs before 22:00 UTC on 22 December 2026 told draws and triangles apart, wrongly.
const joined = ({ draws, triangles, ...rest }) =>
  draws === undefined ? rest : { ...rest, geometry: draws + triangles }
export function costs({ new: name, old, date, places }) {
  const [sha, query] = name.split('?')
  const next = query ? '?' + query : ''
  const [, was] = old.split('?')
  const keep = ({ parts, passes, off, own, draws, sent, triangles, calls, pipelines, visits }) => ({
    ...{ parts: joined(parts), passes, off, own, draws, sent, triangles, calls, pipelines, visits },
  })
  const entry = { id: sha + next, date, sha, now: was ? '?' + was : '', next, mac: true }
  const total = { now: {}, next: {} }
  return Object.assign(entry, {
    total,
    places: [],
    flights: [],
    flicker: [],
    costs: Object.entries(places)
      .filter(([, p]) => p.old && p.new)
      .map(([place, p]) => ({ name: place, ratio: p.ratio, now: keep(p.old), next: keep(p.new) })),
  })
}

export const measures = [
  ['ms', 'Usual frame', 'ms'],
  ['flow', 'Frames in a row', 'ms'],
  ['slow', 'Slow frames, moving', 'ms'],
  ['longest', 'Longest single frame', 'ms'],
  ['more', 'Frame at 9 times the detail', 'ms'],
  ['same', 'The same places as today', 'ms'],
  ['worst', 'Distance from full detail', ''],
  ['flicker', 'Flicker', '%'],
  ['triangles', 'Triangles', 'M'],
  ['own', 'Our own code', 'ms'],
  ['opens', 'First picture', 's'],
  ['ready', 'All detail in', 's'],
  ['shapes', 'Shapes in memory', 'MB'],
  ['pictures', 'Pictures in memory', 'MB'],
]
export function table(entry) {
  const show = (v, unit) => (v === undefined ? '' : `${v}${unit && ' ' + unit}`)
  return [
    `Benchmark ${entry.sha}${entry.next}, ${entry.mac ? entry.visits + ' visits on a Mac' : 'quick, without a Mac'}`,
    '',
    '| | Today | Marquetry |',
    '|---|---:|---:|',
    ...measures
      .filter(([k]) => entry.total.now[k] !== undefined)
      .map(
        ([k, name, u]) =>
          `| ${name} | ${show(entry.total.now[k], u)} | ${show(entry.total.next[k], u)} |`,
      ),
    '',
    '| Place | Today, ms | Marquetry, ms | Today, triangles | Marquetry, triangles | Today, from full detail | Marquetry, from full detail | Apart |',
    '|---|---:|---:|---:|---:|---:|---:|---:|',
    ...entry.places.map(({ name, now, next, apart }) =>
      [
        '',
        name,
        ...[now.ms ?? now.own, next.ms ?? next.own],
        ...[now, next].map((v) => (v.triangles / 1e6).toFixed(2) + ' M'),
        ...[now.worst, next.worst, apart].map((v) => v ?? ''),
        '',
      ]
        .join(' | ')
        .trim(),
    ),
  ].join('\n')
}
