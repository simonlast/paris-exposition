// What the time for the ways of drawing goes into: node times-told.mjs <file> [ready in ms]
import { readFileSync } from 'node:fs'
const all = JSON.parse(readFileSync(process.argv[2])), ready = +(process.argv[3] ?? Infinity)
const door = all.filter((w) => !w.once && w.to && w.from < ready).sort((a, b) => a.from - b.from)
const s = (ms) => (ms / 1000).toFixed(2) + ' s'
const sum = (a, f) => a.reduce((t, x) => t + f(x), 0)
const first = Math.min(...door.map((w) => w.from)), last = Math.max(...door.map((w) => w.to))
console.log(`${door.length} ways asked ahead, from ${s(first)} to ${s(last)}, ${(sum(door, (w) => w.vertex + w.fragment) / 1e6).toFixed(2)} million letters (a shared text counts each time)`)
console.log(`on average ${(sum(door, (w) => w.to - w.from) / (last - first)).toFixed(1)} under way at once`)
for (let t = first; t < last; t += 1000) {
  const n = sum(door, (w) => Math.max(0, Math.min(w.to, t + 1000) - Math.max(w.from, t))) / Math.min(1000, last - t)
  const done = door.filter((w) => w.to >= t && w.to < t + 1000)
  console.log(`  ${s(t)}: ${n.toFixed(1)} at once, ${done.length} ready, ${(sum(done, (w) => w.vertex + w.fragment) / 1e3).toFixed(0)} thousand letters`)
}
const kinds = Object.groupBy(door, (w) => `${w.format} x${w.samples} ${w.fragment > 60000 ? 'large' : 'small'}`)
for (const [k, a] of Object.entries(kinds)) console.log(`${k}: ${a.length}, ${s(sum(a, (w) => w.to - w.from) / a.length)} each`)
