// The page's side of tools/newWay.mjs: opens the scene and draws still pictures, in either way.
import { world } from '../src/app/world.ts'

/**
 * `first` is the view that is drawn first, so that only the pictures it needs are sent whole.
 * Returns what draws a view and hands over its picture, once nothing in it is rough any more.
 */
export async function stills(canvas, first, camera) {
  const byCard = new URLSearchParams(location.search).has('core')
  const soft = window.soft
  if (soft) soft.blind = true
  const draw = await world(canvas, camera, undefined, byCard ? first : undefined)
  // Loading leaves 2.6 GB behind that is only cleared when it is asked for. Without this
  // the first picture runs out of memory on a machine with 16 GB.
  for (let i = 0; i < 3; i++) {
    globalThis.gc?.()
    await new Promise((done) => setTimeout(done, 700))
  }
  if (!byCard) {
    draw.mirrorsAtOnce()
    const still = async (view, lens, tile, fov) => {
      // Light in the air comes over the net. Without waiting only its coarsest cells are on the picture.
      do {
        draw.traced?.follow([view.x, view.y, view.z], true)
        await new Promise((done) => setTimeout(done, 25))
      } while (draw.traced?.waits())
      // The second frame has the reflections and shadows of this station.
      draw(view, 0, lens, tile, fov)
      draw(view, 0, lens, tile, fov)
      return canvas
    }
    return Object.assign(still, { tune: draw.tune })
  }
  const { over, joined } = window.renderProbe
  over.readable()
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
  return async (view, lens, tile, fov) => {
    if (soft) soft.blind = true
    // A view with little room may never have all, but then it soon has what there is room for.
    for (let n = 0, same = 0, before = -1; n < 80 && same < 4; n++) {
      const there = files()
      await turn(view, 0, lens, tile, fov)
      const { rough, seen } = joined.told()
      // A painting or a sign that came late is not on the picture yet.
      if (n > 3 && rough <= 0.002 * seen && files() === there && !draw.traced?.waits()) break
      same = n > 3 && Math.abs(rough - before) <= 0.05 * before ? same + 1 : 0
      before = rough
    }
    // Traced light comes over the net and may take longer than all shapes.
    for (const from = performance.now(); draw.traced?.waits() && performance.now() - from < 240e3;)
      await turn(view, 0, lens, tile, fov)
    if (lens) await draw.shades()
    // The shadows of a walk are drawn anew only every so many frames, once what came late is there.
    for (let i = 0; i < (view.rest ?? 0); i++) {
      draw(view, 0, lens, tile, fov)
      await new Promise((done) => setTimeout(done, 25))
    }
    soft?.open()
    await turn(view, 0, lens, tile, fov)
    await turn(view, 0, lens, tile, fov)
    // Read in the same breath, as the card keeps no picture that it has shown.
    draw(view, 0, lens, tile, fov)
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
  // By what it can do, as a kept canvas belongs to another window (stage.mjs).
  if (picture.toDataURL) return picture.toDataURL('image/jpeg', quality)
  const blob = await picture.convertToBlob({ type: 'image/jpeg', quality })
  return new Promise((done) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result)
    reader.readAsDataURL(blob)
  })
}
