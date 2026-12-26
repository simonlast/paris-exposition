// Hold the scan fixed. Map every gained or lost oriented contour to the
// original negative, including the origin of a registered detail crop.
import { outlines } from '../src/archive/scoring/edges.ts'
export function recallDelta(scan, before, after, width, height, rect) {
  const [x, y, w, h] = rect
  const hits = new Uint8Array(scan.length)
  const radius = width / 128
  const a = outlines(scan, before, width, height, radius, (i, _weight, hit) => {
    hits[i] = +hit
  })
  const cols = 8,
    rows = Math.max(1, Math.round((height * cols) / width))
  const bins = Array.from({ length: rows * cols }, () => ({ gained: 0, lost: 0 }))
  let total = 0
  const b = outlines(scan, after, width, height, radius, (i, weight, hit) => {
    total += weight
    if (hits[i] === +hit) return
    const col = Math.floor(((i % width) * cols) / width)
    const row = Math.floor((Math.floor(i / width) * rows) / height)
    bins[row * cols + col][hit ? 'gained' : 'lost'] += weight
  })
  const cells = bins
    .map(({ gained, lost }, i) => ({
      x: Math.round(x + (((i % cols) + 0.5) * w) / cols),
      y: Math.round(y + ((Math.floor(i / cols) + 0.5) * h) / rows),
      gained: (100 * gained) / total,
      lost: (100 * lost) / total,
      delta: (100 * (gained - lost)) / total,
    }))
    .filter((c) => c.gained + c.lost > 0)
  return {
    before: a.recall * 100,
    after: b.recall * 100,
    cellWidth: w / cols,
    cellHeight: h / rows,
    cells,
  }
}
