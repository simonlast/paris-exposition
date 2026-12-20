// This function also runs verbatim in Chrome. frames contain luma arrays, one pair
// of column-major NDC-to-neighbour transforms per interior phase, and two returns.
export function residuals(frames, warps, returns, rect, viewport, tiles) {
  const [W, H] = viewport
  const [left, top, w, h, pad] = rect
  const stride = w + 2 * pad
  if (w % 4 || h % 4 || !pad) throw Error('Use padded 4px tiles')
  if (tiles && tiles.length !== (w * h) / 16) throw Error('Wrong tile mask size')
  const pixels = tiles ? tiles.filter(Boolean).length * 16 : w * h
  if (!pixels) throw Error('Empty motion sample')
  const hist = new Uint32Array(256),
    tileHist = new Uint32Array(256)
  const peaks = new Float32Array(w * h)
  const middle = frames[(frames.length - 1) / 2]
  let sum = 0,
    hot = 0,
    coherent = 0,
    tileMean = 0,
    spatial = 0,
    backMax = 0,
    backPixels = 0,
    travel = 0
  function sample(data, m, u, v) {
    const inv = 1 / (m[3] * u + m[7] * v + m[15])
    const x = ((1 + (m[0] * u + m[4] * v + m[12]) * inv) * W) / 2 - 0.5 - left + pad
    const y = ((1 - (m[1] * u + m[5] * v + m[13]) * inv) * H) / 2 - 0.5 - top + pad
    const ix = Math.floor(x),
      iy = Math.floor(y)
    if (!(ix >= 0 && iy >= 0 && ix + 1 < stride && iy + 1 < h + pad * 2))
      throw Error('Warp outside capture')
    const i = iy * stride + ix,
      dx = x - ix,
      dy = y - iy
    return (
      (data[i] * (1 - dx) + data[i + 1] * dx) * (1 - dy) +
      (data[i + stride] * (1 - dx) + data[i + stride + 1] * dx) * dy
    )
  }
  for (let f = 1; f < frames.length - 1; f++) {
    const [before, after] = warps[f - 1]
    for (let row = 0; row < h; row += 4)
      for (let col = 0; col < w; col += 4) {
        if (tiles && !tiles[(row * w) / 16 + col / 4]) continue
        let tile = 0
        for (let j = row; j < row + 4; j++)
          for (let i = col; i < col + 4; i++) {
            const k = (j + pad) * stride + i + pad
            const u = (2 * (left + i + 0.5)) / W - 1,
              v = 1 - (2 * (top + j + 0.5)) / H
            const expected =
              (sample(frames[f - 1], before, u, v) + sample(frames[f + 1], after, u, v)) * 0.5
            const diff = frames[f][k] - expected,
              a = Math.abs(diff)
            hist[Math.round(a)]++
            tile += diff
            peaks[j * w + i] = Math.max(peaks[j * w + i], a)
            sum += a
            if (a > 12) hot++
            if (f === 1) {
              spatial +=
                (Math.abs(middle[k + 1] - middle[k]) + Math.abs(middle[k + stride] - middle[k])) / 2
              travel += Math.abs(frames[0][k] - frames.at(-1)[k])
              const back = Math.max(...returns.map((data) => Math.abs(data[k] - middle[k])))
              if (back > 1) backPixels++
              backMax = Math.max(backMax, back)
            }
          }
        tile = Math.abs(tile) / 16
        tileHist[Math.round(tile)]++
        tileMean += tile
        if (tile > 4) coherent++
      }
  }
  function pct(hist, n, p) {
    let count = 0
    for (let i = 0; i < hist.length; i++) if ((count += hist[i]) >= n * p) return i
    throw Error('Invalid samples')
  }
  const n = pixels * (frames.length - 2),
    round = (x) => +x.toFixed(4)
  return {
    peaks,
    stats: {
      mean: round(sum / n),
      p95: pct(hist, n, 0.95),
      p99: pct(hist, n, 0.99),
      over12Pct: round((100 * hot) / n),
      tileMean: round((tileMean * 16) / n),
      tileP99: pct(tileHist, n / 16, 0.99),
      tileOver4Pct: round((1600 * coherent) / n),
      detail: round(spatial / pixels),
      travel: round(travel / pixels),
      backMax: round(backMax),
      backPixels,
    },
  }
}

// Resolve the off-axis high-resolution render as the linear HDR target is
// resolved before display in contact.ts. Invert the display curve first.
export function integrated(rgba, w, h, scale) {
  const print = (c) => 0.46 * Math.min(c, 1) + (0.54 * c * (c + 0.072)) / (c * (c + 0.09) + 0.182)
  const lut = Float64Array.from({ length: 256 }, (_, i) => {
    const u = i / 255,
      value = u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4
    let l = 0,
      r = 4
    for (let j = 0; j < 18; j++) {
      const m = (l + r) / 2
      if (print(m) < value) l = m
      else r = m
    }
    return (l + r) / 2
  })
  const out = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < 3; c++) {
        let sum = 0
        for (let j = y * scale; j < (y + 1) * scale; j++)
          for (let i = x * scale; i < (x + 1) * scale; i++) sum += lut[rgba[4 * (i + j * w * scale) + c]]
        const q = print(sum / (scale * scale))
        out[4 * (x + w * y) + c] = 255 * (q <= 0.0031308 ? 12.92 * q : 1.055 * q ** (1 / 2.4) - 0.055)
      }
      out[4 * (x + w * y) + 3] = 255
    }
  return out
}

// The projection of measured gradients on reference gradients is 1 for
// preserved contrast, 0 for uniform fill, negative for opposite edges.
export function fidelity(raw, truth, w, h) {
  const luma = (img, i) => 0.2126 * img[i * 4] + 0.7152 * img[i * 4 + 1] + 0.0722 * img[i * 4 + 2]
  let bias = 0,
    mae = 0,
    cross = 0,
    ref = 0,
    detail = 0
  for (let i = 0; i < w * h; i++) {
    const a = luma(raw, i),
      b = luma(truth, i)
    bias += a - b
    mae += Math.abs(a - b)
    for (const k of [1, w]) {
      if (i + k >= w * h || (k === 1 && (i + 1) % w === 0)) continue
      const da = a - luma(raw, i + k),
        db = b - luma(truth, i + k)
      cross += da * db
      ref += db * db
      detail += da * da
    }
  }
  if (!ref || !detail) throw Error('Empty reference or net crop')
  const round = (x) => +x.toFixed(4)
  return {
    bias: round(bias / (w * h)),
    mae: round(mae / (w * h)),
    contrast: round(cross / ref),
    correlation: round(cross / Math.sqrt(detail * ref)),
  }
}
