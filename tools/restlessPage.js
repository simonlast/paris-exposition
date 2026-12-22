// Runs in the page for tools/restless.mjs. Draws a few frames of a short movement
// and marks every pixel that does something no moving, solid thing would do.
import { start as locator } from './locatePage.js'

export async function start(canvas) {
  const locate = await locator(canvas)
  const grab = (view) => {
    locate.draw(view, 0)
    const gl = canvas.getContext('webgl2')
    const { width: w, height: h } = canvas
    const data = new Uint8Array(4 * w * h),
      grey = new Float32Array(w * h)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
    // Top row first.
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = 4 * ((h - 1 - y) * w + x)
        grey[y * w + x] = 0.21 * data[i] + 0.72 * data[i + 1] + 0.07 * data[i + 2]
      }
    return grey
  }
  // The darkest or brightest value within r pixels.
  const reach = (from, w, h, r, pick) => {
    const row = new Float32Array(w * h),
      out = new Float32Array(w * h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let v = from[y * w + x]
        for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) v = pick(v, from[y * w + k])
        row[y * w + x] = v
      }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let v = row[y * w + x]
        for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) v = pick(v, row[k * w + x])
        out[y * w + x] = v
      }
    return out
  }
  return ({ view, steps, hairs }) => {
    canvas.style.width = '960px'
    canvas.style.height = '600px'
    // The first frame at a new place still settles its shadows.
    locate.draw(steps[0], 0)
    let plain
    const walk = steps.map((view, k) => {
      const grey = grab(view)
      if (k === 2) plain = canvas.toDataURL('image/jpeg', 0.85)
      return grey
    })
    const { width: w, height: h } = canvas
    const b = walk[2]
    const [a, c] = hairs.map(grab)
    const points = locate.points()
    // How far a step moves each pixel. Edges close to the eye travel farther than the
    // search below reaches, so there only the crawl counts.
    const travel = new Float32Array(w * h)
    const step = Math.hypot(steps[3].x - steps[2].x, steps[3].z - steps[2].z)
    if (steps[3].yaw === steps[2].yaw)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const p = 4 * ((h - 1 - y) * w + x)
          if (points[p + 3])
            travel[y * w + x] =
              (step * h) / Math.hypot(points[p] - view.x, points[p + 1] - view.y, points[p + 2] - view.z)
        }
    const far = reach(travel, w, h, 6, Math.max)
    // Flash: brighter or darker than anything near that spot a step before and after.
    const heat = new Float32Array(w * h)
    const low = walk.map((g) => reach(g, w, h, 2, Math.min))
    const high = walk.map((g) => reach(g, w, h, 2, Math.max))
    let flash = 0
    for (let k = 1; k < walk.length - 1; k++)
      for (let i = 0; i < heat.length; i++) {
        if (far[i] > 2) continue
        const v = walk[k][i]
        const over = v - Math.max(high[k - 1][i], high[k + 1][i]),
          under = Math.min(low[k - 1][i], low[k + 1][i]) - v
        const d = Math.max(over, under)
        if (d > 12) {
          flash++
          heat[i] += d
        }
      }
    flash /= (walk.length - 2) * heat.length
    // Crawl: a tenth of a pixel of movement changes the pixel and changes it back.
    let crawl = 0
    for (let i = 0; i < heat.length; i++) {
      const d = Math.abs(a[i] - 2 * b[i] + c[i])
      if (d > 30) {
        crawl++
        heat[i] += d
      }
    }
    crawl /= heat.length
    // The hottest squares, with the point of the scene behind each.
    const size = 40,
      cols = w / size,
      squares = new Float32Array(cols * (h / size))
    for (let i = 0; i < heat.length; i++)
      squares[Math.floor(Math.floor(i / w) / size) * cols + Math.floor((i % w) / size)] += heat[i]
    const worst = Array.from(squares, (sum, i) => ({ sum: Math.round(sum), i }))
      .sort((p, q) => q.sum - p.sum)
      .slice(0, 6)
      .filter((s) => s.sum > 400)
      .map(({ sum, i }) => {
        const u = (i % cols) * size,
          v = Math.floor(i / cols) * size
        let top = 0,
          at = 0
        for (let y = v; y < v + size; y++)
          for (let x = u; x < u + size; x++)
            if (heat[y * w + x] > top) {
              top = heat[y * w + x]
              at = y * w + x
            }
        const p = 4 * ((h - 1 - Math.floor(at / w)) * w + (at % w))
        return {
          sum,
          pixel: [at % w, Math.floor(at / w)],
          point: points[p + 3] ? [0, 1, 2].map((k) => +points[p + k].toFixed(1)) : null,
        }
      })
    // The middle frame, darkened, with every restless pixel in red.
    const copy = document.createElement('canvas')
    copy.width = w
    copy.height = h
    const picture = new ImageData(w, h)
    for (let i = 0; i < heat.length; i++) {
      picture.data.fill(b[i] * 0.6, 4 * i, 4 * i + 3)
      picture.data[4 * i + 3] = 255
      if (heat[i]) picture.data.set([255, 40, 20], 4 * i)
    }
    copy.getContext('2d').putImageData(picture, 0, 0)
    return {
      flash: 100 * flash,
      crawl: 100 * crawl,
      worst,
      plain,
      marked: copy.toDataURL('image/jpeg', 0.85),
    }
  }
}
