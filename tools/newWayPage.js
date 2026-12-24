// The page's side of tools/newWay.mjs: opens the scene and draws still pictures, in either way.
import { world } from '../src/world.ts'

/**
 * `first` is the view that is drawn first, so that only the pictures it needs are sent whole.
 * Returns what draws a view and hands over its picture, once nothing in it is rough any more.
 */
export async function stills(canvas, first, camera) {
  const byCard = new URLSearchParams(location.search).has('core')
  if (byCard) {
    const none = () => {}
    // Software can't show what WebGPU draws on a canvas, so nothing is shown and it is read.
    window.renderProbe = { begin: none, end: none, frame: none, present: none, unseen: true }
  }
  const soft = window.soft
  if (soft) soft.blind = true
  const draw = await world(canvas, camera, undefined, byCard ? first : undefined)
  // Loading leaves 2.6 GB behind that is only cleared when it is asked for. Without this
  // the first picture runs out of memory on a machine with 16 GB.
  for (let i = 0; i < 3; i++) {
    globalThis.gc?.()
    await new Promise((done) => setTimeout(done, 700))
  }
  if (!byCard)
    return async (view, lens, tile) => {
      // The second frame has the reflections and shadows of this station.
      draw(view, 0, lens, tile)
      draw(view, 0, lens, tile)
      return canvas
    }
  const { over, joined } = window.renderProbe
  performance.setResourceTimingBufferSize(1e5)
  const files = () => performance.getEntriesByType('resource').length
  await draw.settled()
  soft?.hold(joined)
  // Each load waits in the memory of the browser until the card has taken it, so by and by.
  const turn = async (...of) => {
    draw(...of)
    await over.idle()
    for (let i = 0; i < 12; i++) {
      joined.store()?.load(64e6)
      await new Promise((done) => setTimeout(done, 25))
    }
  }
  return async (view, lens, tile) => {
    if (soft) soft.blind = true
    // A view with little room may never have all, but then it soon has what there is room for.
    for (let n = 0, same = 0, before = -1; n < 80 && same < 4; n++) {
      const there = files()
      await turn(view, 0, lens, tile)
      const { rough, seen } = joined.told()
      // A painting or a sign that came late is not on the picture yet.
      if (n > 3 && rough <= 0.002 * seen && files() === there) break
      same = n > 3 && Math.abs(rough - before) <= 0.05 * before ? same + 1 : 0
      before = rough
    }
    if (lens) await draw.shades()
    soft?.open()
    await turn(view, 0, lens, tile)
    await turn(view, 0, lens, tile)
    // Read in the same breath, as the card keeps no picture that it has shown.
    draw(view, 0, lens, tile)
    const { w, h, rows } = await over.read()
    const picture = new OffscreenCanvas(w, h),
      paint = picture.getContext('2d'),
      dots = paint.createImageData(w, h)
    for (let y = 0; y < h; y++)
      dots.data.set(rows.subarray(4 * w * (h - 1 - y), 4 * w * (h - y)), 4 * w * y)
    for (let i = 3; i < dots.data.length; i += 4) dots.data[i] = 255
    paint.putImageData(dots, 0, 0)
    return picture
  }
}

/** A picture as text that a tool can take out of the page. */
export async function asJpeg(picture, quality) {
  if (picture instanceof HTMLCanvasElement) return picture.toDataURL('image/jpeg', quality)
  const blob = await picture.convertToBlob({ type: 'image/jpeg', quality })
  return new Promise((done) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result)
    reader.readAsDataURL(blob)
  })
}
