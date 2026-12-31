// Whether a new version may go live: at least one thing gets better, and nothing gets worse than chance explains.
//   node tools/gate/verdict.mjs runs.json
// The file: { "runs": [{ "side": "live" | "new", "place": "court", "values": { "card": 14.2 }, "faults": { "dark": 0 } }],
//   "gains": ["Lettering sharper: blind judge 5 of 6"], "looked": { "shapes": "Moser, pool, court enlarged: as fine as live" } }
// `gains` are what no number tells: a mended fault, new detail that a blind judge prefers.
// `looked` says what a look at the pictures found where a number alone can't tell, such as fewer triangles.
// What is known of live comes from live.json: how far its runs lie apart, and which faults it has now and then.
import { readFileSync } from 'node:fs'
import { t99 } from '../proof/measure.js'

const gate = JSON.parse(readFileSync(new URL('gate.json', import.meta.url), 'utf8'))
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length

/** How far apart the means of so many runs come by chance alone, once in a hundred comparisons. */
const t99At = ({ free }) => t99[free - 1] ?? 2.6
const byChance = (known, a, b) => t99At(known) * known.is * Math.sqrt(1 / a + 1 / b)
/** With so many runs of each no more are asked for. What is still hidden by chance then is told as that. */
const enough = 4

export function judge(
  { runs, spread = {}, seldom = {}, gains = [], looked = {} },
  { numbers, faults } = gate,
) {
  const rows = []
  const places = [...new Set(runs.map((r) => r.place))]
  for (const place of places)
    for (const [name, is] of Object.entries(numbers)) {
      const of = (side) =>
        runs
          .filter((r) => r.place === place && r.side === side)
          .map((r) => r.values?.[name])
          .filter((v) => v !== undefined)
      const [live, now] = [of('live'), of('new')]
      if (!live.length && !now.length) continue
      const row = { name, place }
      // Something that was measured on one side only is no reason to be calm.
      if (!live.length || !now.length || ![...live, ...now].every(Number.isFinite)) {
        rows.push({ ...row, verdict: 'unknown', why: 'not measured on both' })
        continue
      }
      Object.assign(row, { live: mean(live), new: mean(now) })
      const least = is.by ?? is.share * Math.abs(row.live)
      const known = spread[`${name}@${place}`]
      const chance = known === undefined ? Infinity : byChance(known, live.length, now.length)
      const worse = (is.better === 'lower' ? 1 : -1) * (row.new - row.live)
      row.chance = chance
      if (Math.abs(worse) > Math.max(least, chance)) {
        row.verdict = worse > 0 ? 'worse' : 'better'
        // No gain and no loss in itself.
        if (is.looked && worse < 0) row.verdict = 'same'
        else if (is.looked && looked[name]) Object.assign(row, { verdict: 'same', why: looked[name] })
        else if (is.looked)
          Object.assign(row, { verdict: 'unknown', why: 'look at the pictures, enlarged' })
      } else if (known === undefined && Math.abs(worse) > least)
        Object.assign(row, { verdict: 'unknown', why: 'spread not known yet' })
      // A step back that chance seldom makes: worth running again. One forward need not be proved to go live.
      else if (
        known !== undefined &&
        worse > Math.max(least, (2 * chance) / t99At(known)) &&
        Math.min(live.length, now.length) < enough
      )
        Object.assign(row, { verdict: 'unknown', why: 'more runs needed' })
      else {
        row.verdict = 'same'
        if (worse > least) row.why = 'no more than chance can do'
      }
      rows.push(row)
    }
  for (const [name, says] of Object.entries(faults)) {
    const seen = runs.filter((r) => r.faults?.[name] !== undefined)
    if (!seen.some((r) => r.side === 'new'))
      rows.push({ name, place: 'all', verdict: 'unknown', why: 'not looked for: ' + says })
    // Each place by itself, or a fault that live has here would hide a new one there.
    for (const place of new Set(seen.map((r) => r.place))) {
      const of = (side) => seen.filter((r) => r.place === place && r.side === side)
      const often = (list) => list.filter((r) => r.faults[name] > 0).length
      const [live, now] = [of('live'), of('new')]
      if (!often(now)) continue
      const known = seldom[`${name}@${place}`] ?? { of: 0, times: 0 }
      const [times, all] = [known.times + often(live), known.of + live.length]
      const row = { name, place, why: says }
      if (!times) rows.push({ ...row, verdict: 'worse' })
      // Live has it too. It stays on the list of faults, and holds nothing else back unless it comes more often.
      else if (atLeast(often(now), now.length, (times + 1) / (all + 2)) < 0.01)
        rows.push({ ...row, verdict: 'worse', why: 'more often than on live: ' + says })
      else rows.push({ ...row, verdict: 'known', why: `on live in ${times} of ${all}: ` + says })
    }
  }
  const of = (verdict) => rows.filter((r) => r.verdict === verdict)
  const better = [...of('better').map((r) => `${r.name} at ${r.place}`), ...gains]
  return {
    rows,
    better,
    worse: of('worse'),
    unknown: of('unknown'),
    // First whatever is worse, then whatever nobody knows, and only then what got better.
    answer: of('worse').length
      ? 'no'
      : of('unknown').length
        ? 'not yet'
        : better.length
          ? 'yes'
          : 'no gain',
  }
}

/** How likely it is to see something in so many of `n` runs, or more, if it comes in one with chance `p`. */
function atLeast(times, n, p) {
  let sum = 0
  for (let k = times, c; k <= n; k++) {
    c = 1
    for (let i = 0; i < k; i++) c *= (n - i) / (i + 1)
    sum += c * p ** k * (1 - p) ** (n - k)
  }
  return sum
}

/** What live has now and then, from its own runs: { "dark@court": { times: 2, of: 4 } }. */
export function seldomOf(runs) {
  const found = {}
  for (const { place, faults = {} } of runs)
    for (const [name, count] of Object.entries(faults)) {
      const is = (found[`${name}@${place}`] ??= { times: 0, of: 0 })
      is.of++
      is.times += count > 0
    }
  return Object.fromEntries(Object.entries(found).filter(([, { times }]) => times))
}

/** How far one run lies from the next, from runs of one and the same build: { "card@court": { is: 0.4, free: 3 } }. */
export function spreadOf(runs) {
  const lists = {}
  for (const { side, place, values = {} } of runs)
    for (const [name, v] of Object.entries(values))
      if (Number.isFinite(v)) ((lists[`${name}@${place}`] ??= {})[side] ??= []).push(v)
  const found = {}
  for (const [key, sides] of Object.entries(lists)) {
    // Each build is held against its own mean.
    const groups = Object.values(sides).filter((l) => l.length > 1)
    const free = groups.reduce((n, l) => n + l.length - 1, 0)
    // Fewer say too little about chance.
    if (free < 3) continue
    const sum = groups.reduce((n, l) => n + l.reduce((s, v) => s + (v - mean(l)) ** 2, 0), 0)
    found[key] = { is: Math.sqrt(sum / free), free }
  }
  return found
}

const short = (n) => (n === undefined ? '' : Number(n.toPrecision(3)).toString())
export function told(result) {
  const line = ({ name, place, live, new: now, verdict, why }) => {
    const unit = gate.numbers[name]?.unit ?? ''
    const values = live === undefined ? '' : ` ${short(live)} live, ${short(now)} new ${unit}`
    return `${verdict.padEnd(8)}${name} at ${place}${values}${why ? ` (${why})` : ''}`
  }
  const count = result.rows.filter((r) => r.verdict === 'same' && !r.why).length
  return [
    `Answer: ${result.answer}`,
    ...result.rows.filter((r) => r.verdict !== 'same' || r.why).map(line),
    ...result.better.filter((b) => !b.includes(' at ')).map((b) => 'better  ' + b),
    `${count} others the same`,
  ].join('\n')
}

if (process.argv[1]?.endsWith('/tools/gate/verdict.mjs')) {
  const [live, given] = [new URL('live.json', import.meta.url), process.argv[2]].map((path) =>
    JSON.parse(readFileSync(path, 'utf8')),
  )
  const result = judge({ ...given, spread: live.spread, seldom: live.seldom })
  console.log(told(result))
  process.exitCode = result.answer === 'yes' ? 0 : 1
}
