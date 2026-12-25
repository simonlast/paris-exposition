import type { Point } from './projection.ts'

export type Landmark = { id: string; label: string; point: Point }
function median(values: number[]) {
  const sorted = values.slice().sort((a, b) => a - b)
  const i = sorted.length >> 1
  return (sorted[i] + sorted[sorted.length - 1 - i]) / 2
}

// Retain absolute registration. Also report a translation-only diagnostic
// to distinguish a misplaced casting from incorrect relative joint positions.
export function pose(reference: Landmark[], model: Record<string, Point>, threshold: number) {
  if (!reference.length || !(threshold > 0)) throw Error('Missing reference or tolerance')
  const errors = reference.map(({ id, label, point }) => {
    if (!model[id]?.every(Number.isFinite)) throw Error('Missing model landmark ' + id)
    const dx = model[id][0] - point[0],
      dy = model[id][1] - point[1]
    return { id, label, point, model: model[id], dx, dy, error: Math.hypot(dx, dy) }
  })
  const dx = median(errors.map((p) => p.dx)),
    dy = median(errors.map((p) => p.dy))
  const rows = errors.map((p) => ({ ...p, relative: Math.hypot(p.dx - dx, p.dy - dy) }))
  return {
    rows,
    dx,
    dy,
    threshold,
    hits: rows.filter((p) => p.error <= threshold).length,
    shiftedHits: rows.filter((p) => p.relative <= threshold).length,
    median: median(rows.map((p) => p.error)),
    relative: median(rows.map((p) => p.relative)),
  }
}

// Ignore the crop boundary. Each edge pixel may match any boundary
// pixel of the other mask within a disk. Precision penalizes invented
// contours. Recall penalizes missing contours, including internal gaps.
export function compareMasks(
  ref: Uint8Array,
  model: Uint8Array,
  w: number,
  h: number,
  tolerance: number,
) {
  if (ref.length !== w * h || model.length !== w * h || !Number.isInteger(tolerance) || tolerance < 0)
    throw Error('Invalid comparison dimensions')
  let intersection = 0,
    union = 0
  for (let i = 0; i < w * h; i++) {
    if (ref[i] && model[i]) intersection++
    if (ref[i] || model[i]) union++
  }
  if (!union) throw Error('No visible pixels')
  function edge(mask: Uint8Array) {
    const out = new Uint8Array(w * h)
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x
        if (mask[i] && !(mask[i - 1] && mask[i + 1] && mask[i - w] && mask[i + w])) out[i] = 1
      }
    return out
  }
  const a = edge(ref),
    b = edge(model)
  function coverage(source: Uint8Array, target: Uint8Array) {
    let hit = 0,
      n = 0
    for (let i = 0; i < source.length; i++)
      if (source[i]) {
        n++
        const x = i % w,
          y = Math.floor(i / w)
        search: for (
          let row = Math.max(0, y - tolerance);
          row <= Math.min(h - 1, y + tolerance);
          row++
        ) {
          const d = Math.floor(Math.sqrt(tolerance ** 2 - (row - y) ** 2))
          for (let col = Math.max(0, x - d); col <= Math.min(w - 1, x + d); col++) {
            if (target[row * w + col]) {
              hit++
              break search
            }
          }
        }
      }
    return n ? hit / n : 0
  }
  const recall = coverage(a, b),
    precision = coverage(b, a)
  return {
    iou: intersection / union,
    precision,
    recall,
    f1: precision + recall ? (2 * precision * recall) / (precision + recall) : 0,
    refEdge: a,
    modelEdge: b,
  }
}
