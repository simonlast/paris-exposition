// Runs in the page for tools/restless.mjs. Draws a few frames of a movement as the site
// draws them, and follows every point of the scene through them.
import { start as locator } from './locatePage.js'

const block = 40
export async function start(canvas) {
  canvas.style.width = innerWidth + 'px'
  canvas.style.height = innerHeight + 'px'
  const locate = await locator(canvas)
  const gl = canvas.getContext('webgl2')
  // Brightness, bottom row first.
  const grab = () => {
    const { width: w, height: h } = canvas
    const data = new Uint8Array(4 * w * h),
      grey = new Uint8Array(w * h)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
    for (let i = 0; i < grey.length; i++)
      grey[i] = 0.21 * data[4 * i] + 0.72 * data[4 * i + 1] + 0.07 * data[4 * i + 2]
    return grey
  }
  // The darkest or brightest of the nine pixels around each.
  const around = (from, w, h, pick) => {
    const row = new Uint8Array(from),
      out = new Uint8Array(from)
    for (let i = 1; i < from.length - 1; i++) row[i] = pick(from[i - 1], from[i], from[i + 1])
    for (let i = w; i < from.length - w; i++) out[i] = pick(row[i - w], row[i], row[i + w])
    return out
  }
  const picture = () => {
    const c = document.createElement('canvas')
    c.width = canvas.width
    c.height = canvas.height
    c.getContext('2d').drawImage(canvas, 0, 0)
    return c
  }
  return (steps) => {
    const settle = steps.length - 7
    for (const v of steps.slice(0, settle)) locate.draw(v, 0)
    const { width: w, height: h } = canvas
    const eye = locate.eye()
    const seen = steps.slice(settle).map((v) => {
      locate.draw(v, 0)
      const grey = grab()
      return {
        still: picture(),
        low: around(grey, w, h, Math.min),
        high: around(grey, w, h, Math.max),
        position: eye.position.clone(),
        turn: eye.quaternion.clone(),
        lens: eye.projectionMatrix.clone(),
      }
    })
    const moving = grab()
    for (let k = 0; k < 24; k++) locate.draw(steps.at(-1), 0)
    const still = grab(),
      rest = picture()
    let fine = 0,
      full = 0,
      trail = 0
    const low = around(around(still, w, h, Math.min), w, h, Math.min),
      high = around(around(still, w, h, Math.max), w, h, Math.max)
    for (let i = w; i < still.length - w; i++) {
      const edge = (g) => Math.abs(4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w])
      fine += edge(moving)
      full += edge(still)
      if (moving[i] > high[i] + 12 || moving[i] < low[i] - 12) trail++
    }
    // Where everything is, once all frames are drawn, so that this disturbs none of them.
    for (const f of seen) {
      eye.position.copy(f.position)
      eye.quaternion.copy(f.turn)
      eye.projectionMatrix.copy(f.lens)
      eye.projectionMatrixInverse.copy(f.lens).invert()
      eye.updateMatrixWorld()
      f.points = locate.points()
      f.to = f.lens.clone().multiply(eye.matrixWorldInverse).elements.slice()
    }
    const middle = seen[3].points
    const heat = new Uint8Array(w * h)
    const stand = seen[3].position
    let count = 0,
      close = 0
    for (let i = 0; i < heat.length; i++) {
      if (!middle[4 * i + 3]) continue
      const x = middle[4 * i],
        y = middle[4 * i + 1],
        z = middle[4 * i + 2]
      if (Math.hypot(x - stand.x, y - stand.y, z - stand.z) < 1.5) close++
      let lower,
        upper,
        up = 0,
        down = 0
      for (const f of seen) {
        const m = f.to
        const d = m[3] * x + m[7] * y + m[11] * z + m[15]
        const u = Math.floor((((m[0] * x + m[4] * y + m[8] * z + m[12]) / d) * 0.5 + 0.5) * w),
          v = Math.floor((((m[1] * x + m[5] * y + m[9] * z + m[13]) / d) * 0.5 + 0.5) * h)
        if (u < 1 || v < 1 || u >= w - 1 || v >= h - 1) continue
        const j = v * w + u,
          p = f.points
        // Something passes in front.
        if (p[4 * j + 3]) {
          const e = f.position
          const here = Math.hypot(p[4 * j] - e.x, p[4 * j + 1] - e.y, p[4 * j + 2] - e.z)
          const own = Math.hypot(x - e.x, y - e.y, z - e.z)
          if (here < own * 0.98 - 0.05) continue
        }
        if (lower !== undefined) {
          if (f.low[j] > upper) up += f.low[j] - upper
          if (f.high[j] < lower) down += lower - f.high[j]
        }
        lower = f.low[j]
        upper = f.high[j]
      }
      const back = Math.min(up, down)
      if (back > 5) {
        heat[i] = Math.min(255, back)
        count++
      }
    }
    const cols = Math.ceil(w / block),
      patches = new Float32Array(cols * Math.ceil(h / block))
    for (let i = 0; i < heat.length; i++)
      if (heat[i])
        patches[Math.floor(Math.floor(i / w) / block) * cols + Math.floor((i % w) / block)] += heat[i]
    const colours = seen[3].still.getContext('2d').getImageData(0, 0, w, h).data
    const worst = Array.from(patches, (sum, i) => ({ score: sum / block ** 2, i }))
      .sort((p, q) => q.score - p.score)
      .slice(0, 8)
      .filter((s) => s.score > 0.3)
      .map(({ score, i }) => {
        const u = (i % cols) * block,
          v = Math.floor(i / cols) * block
        let at = 0,
          red = 0,
          green = 0
        for (let y = v; y < Math.min(h, v + block); y++)
          for (let x = u; x < Math.min(w, u + block); x++) {
            const k = y * w + x
            if (heat[k] > heat[at]) at = k
            if (!heat[k]) continue
            const c = 4 * ((h - 1 - y) * w + x)
            red += colours[c]
            green += colours[c + 1]
          }
        return {
          score: +score.toFixed(1),
          plant: green > red * 1.04,
          pixel: [at % w, h - 1 - Math.floor(at / w)],
          point: [0, 1, 2].map((k) => +middle[4 * at + k].toFixed(1)),
        }
      })
    const marked = document.createElement('canvas')
    marked.width = w
    marked.height = h
    const red = new ImageData(w, h)
    for (let i = 0; i < heat.length; i++) {
      const k = 4 * ((h - 1 - Math.floor(i / w)) * w + (i % w))
      const dim = 0.6 * (0.21 * colours[k] + 0.72 * colours[k + 1] + 0.07 * colours[k + 2])
      red.data.set(heat[i] ? [255, 40, 20, 255] : [dim, dim, dim, 255], k)
    }
    marked.getContext('2d').putImageData(red, 0, 0)
    const pictures = {
      '': seen[3].still.toDataURL('image/jpeg', 0.85),
      '-red': marked.toDataURL('image/jpeg', 0.85),
    }
    // The three worst patches, following the spot, enlarged three times.
    if (worst.length) {
      const size = 90
      const strip = document.createElement('canvas')
      strip.width = 7 * size * 3
      strip.height = Math.min(3, worst.length) * size * 3
      const pen = strip.getContext('2d')
      pen.imageSmoothingEnabled = false
      worst.slice(0, 3).forEach(({ point: [x, y, z] }, row) =>
        seen.forEach(({ still, to: m }, k) => {
          const d = m[3] * x + m[7] * y + m[11] * z + m[15]
          const u = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / d) * 0.5 + 0.5,
            v = 0.5 - ((m[1] * x + m[5] * y + m[9] * z + m[13]) / d) * 0.5
          pen.drawImage(
            still,
            Math.round(u * w - size / 2),
            Math.round(v * h - size / 2),
            size,
            size,
            k * size * 3,
            row * size * 3,
            size * 3 - 2,
            size * 3 - 2,
          )
        }),
      )
      pictures['-strip'] = strip.toDataURL('image/jpeg', 0.85)
    }
    pictures['-last'] = seen[6].still.toDataURL('image/jpeg', 0.92)
    pictures['-rest'] = rest.toDataURL('image/jpeg', 0.92)
    return {
      restless: (100 * count) / heat.length,
      close: +((100 * close) / heat.length).toFixed(1),
      sharp: fine / full,
      trail: (100 * trail) / still.length,
      worst,
      pictures,
    }
  }
}
