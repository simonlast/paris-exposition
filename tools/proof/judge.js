// Runs in an empty page. Compares pictures made by both versions with the slow
// reference, and cuts out the places where they differ most.
import { seen, difference, patches, mean, lightness, flicker } from './measure.js'

async function load(url) {
  const image = await createImageBitmap(await (await fetch(url)).blob(), {
    colorSpaceConversion: 'none',
  })
  const { width: w, height: h } = image
  const c = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })
  c.drawImage(image, 0, 0)
  image.close()
  return { data: c.getImageData(0, 0, w, h).data, w, h, canvas: c.canvas }
}
const encode = async (canvas) => {
  const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer())
  let s = ''
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return btoa(s)
}
const worst = (list) => ({ worst: list[0].value, at: [list[0].x, list[0].y] })

// `density`: pixels in a degree of sight. `reference` has one address per version,
// because two commits can hold different things.
window.still = async ({ pictures, references, density }) => {
  const out = {},
    maps = {}
  for (const side of ['old', 'new']) {
    const p = await load(pictures[side]),
      r = await load(references[side])
    if (p.w !== r.w || p.h !== r.h) throw Error('Pictures of different sizes')
    const map = difference(seen(p.data, p.w, p.h, density), seen(r.data, r.w, r.h, density))
    out[side] = { mean: mean(map), ...worst(patches(map, p.w, p.h)) }
    maps[side] = { ...p, map }
  }
  const a = maps.old,
    b = maps.new
  const between = difference(seen(a.data, a.w, a.h, density), seen(b.data, a.w, a.h, density))
  out.between = { mean: mean(between), ...worst(patches(between, a.w, a.h, 96)) }
  return out
}

// All frames of a movement: how restless each version is beyond the reference.
window.clip = async ({ pictures, references }) => {
  const out = {}
  for (const side of ['old', 'new']) {
    let before,
      trueBefore,
      sum,
      jump = { value: 0 }
    const { length } = pictures[side]
    let w, h
    for (let i = 0; i < length; i++) {
      const p = await load(pictures[side][i]),
        r = await load(references[side][i])
      ;({ w, h } = p)
      const now = lightness(p.data, w, h),
        trueNow = lightness(r.data, w, h)
      if (before) {
        const map = flicker(now, before, trueNow, trueBefore)
        const [top] = patches(map, w, h)
        if (top.value > jump.value) jump = { ...top, frame: i }
        sum ??= new Float32Array(map.length)
        for (let k = 0; k < map.length; k++) sum[k] += map[k] / (length - 1)
      }
      before = now
      trueBefore = trueNow
    }
    out[side] = {
      mean: mean(sum),
      ...worst(patches(sum, w, h)),
      jump: jump.value,
      jumpAt: [jump.x, jump.y, jump.frame],
    }
  }
  return out
}

// The same place cut from several pictures and enlarged without smoothing.
window.cut = async ({ urls, x, y, size, zoom }) => {
  const gap = 12,
    side = size * zoom
  const c = new OffscreenCanvas(urls.length * (side + gap) - gap, side).getContext('2d')
  c.imageSmoothingEnabled = false
  for (const [i, url] of urls.entries()) {
    const { canvas } = await load(url)
    c.drawImage(canvas, x, y, size, size, i * (side + gap), 0, side, side)
  }
  return encode(c.canvas)
}
