// Registration aid for photographs of different exposure and process.
// Use undirected gradients. A bright letter may turn dark in another light.
// No translation, rescaling or warp is fitted to the simulated subject.
type Field = { indices: number[]; strength: Float32Array; nx: Float32Array; ny: Float32Array }
export function outlines(
  a: Uint8Array,
  b: Uint8Array,
  width: number,
  height: number,
  tolerance: number,
  onScanEdge?: (index: number, weight: number, matched: boolean) => void,
) {
  if (
    ![width, height, tolerance].every(Number.isSafeInteger) ||
    width < 32 ||
    height < 32 ||
    a.length !== width * height ||
    b.length !== a.length ||
    tolerance < 1 ||
    tolerance > Math.min(width, height) / 10
  )
    throw Error('Invalid outline dimensions')
  // Exclude the emulsion border, photographer's number and sleeve.
  const left = Math.ceil(0.08 * width),
    top = Math.ceil(0.08 * height)
  const span = width - 2 * left,
    rows = height - 2 * top
  function field(gray: Uint8Array): Field {
    const indices: number[] = []
    const strength = new Float32Array(gray.length),
      nx = new Float32Array(gray.length),
      ny = new Float32Array(gray.length)
    const g = new Float32Array(gray.length)
    for (let y = top - 1; y < height - top + 1; y++)
      for (let x = left - 1; x < width - left + 1; x++) {
        const p = y * width + x
        const u = p - width,
          d = p + width
        const dx =
          gray[u + 1] + 2 * gray[p + 1] + gray[d + 1] - gray[u - 1] - 2 * gray[p - 1] - gray[d - 1]
        const dy = gray[d + 1] + 2 * gray[d] + gray[d - 1] - gray[u + 1] - 2 * gray[u] - gray[u - 1]
        const m = Math.sqrt(dx * dx + dy * dy)
        if (m > 0) {
          g[p] = m / 4
          nx[p] = dx / m
          ny[p] = dy / m
        }
      }
    for (let y = top; y < height - top; y++)
      for (let x = left; x < width - left; x++) {
        const p = y * width + x
        if (g[p] < 12) continue
        const s = Math.round(nx[p]) + width * Math.round(ny[p])
        const k = Math.abs(s)
        if (g[p] > g[p - k] && g[p] >= g[p + k]) {
          indices.push(p)
          strength[p] = Math.sqrt(Math.min(g[p], 75))
        }
      }
    if (!indices.length) throw Error('No measurable contours')
    return { indices, nx, ny, strength }
  }
  const offsets: number[] = []
  for (let j = -tolerance; j <= tolerance; j++)
    for (let i = -tolerance; i <= tolerance; i++)
      if (i * i + j * j <= tolerance * tolerance) offsets.push(j * width + i)
  function match(source: Field, target: Field, dx: number, dy: number) {
    let weight = 0,
      agree = 0
    for (const p of source.indices) {
      const x = p % width,
        y = (p - x) / width
      const mid = (top + ((y - top + dy + rows) % rows)) * width + left + ((x - left + dx + span) % span)
      const w = source.strength[p]
      weight += w
      let matched = false
      for (const k of offsets) {
        const q = mid + k
        if (
          target.strength[q] &&
          Math.abs(source.nx[p] * target.nx[q] + source.ny[p] * target.ny[q]) >= 0.8660254
        ) {
          matched = true
          agree += w
          break
        }
      }
      if (onScanEdge && source === scan && !dx && !dy) onScanEdge(p, w, matched)
    }
    return agree / weight
  }
  const scan = field(a),
    render = field(b)
  function score(dx: number, dy: number) {
    const recall = match(scan, render, dx, dy)
    const precision = match(render, scan, -dx, -dy)
    return {
      recall,
      precision,
      f1: recall + precision ? (2 * recall * precision) / (recall + precision) : 0,
    }
  }
  const raw = score(0, 0)
  // Repetition can inflate both directions. Compare to four deliberately
  // misplaced controls with the same amount of detail in each image.
  const shifts = [
    [0.17, 0.13],
    [-0.17, -0.13],
    [0.13, -0.17],
    [-0.13, 0.17],
  ]
  const chance =
    shifts.reduce((sum, [dx, dy]) => sum + score(Math.round(span * dx), Math.round(rows * dy)).f1, 0) /
    shifts.length
  if (chance >= 0.999) throw Error('Indistinguishable from repeated controls')
  return {
    ...raw,
    chance,
    corrected: (raw.f1 - chance) / (1 - chance),
    scanEdges: scan.indices.length,
    renderEdges: render.indices.length,
  }
}
