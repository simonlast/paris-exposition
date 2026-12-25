// The page's side of tools/makeOutlook.mjs: the fair in six pictures, each a right angle wide, from the
// entrance and from every few metres further on, and how far away everything is in them. A little
// more is drawn than is kept, since what a picture knows of its neighbourhood, such as the shade in
// corners, ends at its edge.
import { entrance } from '/src/flight.ts'
import { eyeLevel } from '/src/model.ts'
import { stills } from '/tools/newWayPage.js'

export const more = 1.1
const rad = Math.PI / 180
/** So many metres ahead of the entrance and to its right. */
const on = (ahead, right = 0) => ({
  ...entrance,
  pitch: 0,
  x: entrance.x + Math.sin(entrance.yaw * rad) * ahead + Math.cos(entrance.yaw * rad) * right,
  z: entrance.z - Math.cos(entrance.yaw * rad) * ahead + Math.sin(entrance.yaw * rad) * right,
})
const placeOf = (view) => [view.x, eyeLevel(view), view.z]

async function asText(picture) {
  const bytes = new Uint8Array(await (await picture.convertToBlob({ type: 'image/png' })).arrayBuffer())
  let text = ''
  for (let k = 0; k < bytes.length; k += 32768)
    text += String.fromCharCode(...bytes.subarray(k, k + 32768))
  return btoa(text)
}
/** `count` places, `apart` metres from each other, as the tool wants. `checks` are views between them. */
export async function allRound() {
  const { count, apart, checks } = window.wanted
  const canvas = document.querySelector('#view')
  const side = canvas.clientWidth
  const draw = await stills(canvas, entrance)
  // As many dots as the canvas has, and not as few as a walk is drawn with.
  window.renderProbe.walkPixels = side * side
  const fov = (2 * Math.atan(more) * 180) / Math.PI
  const places = []
  for (let k = 0; k < count; k++) {
    const here = on(k * apart)
    const views = [0, 90, 180, 270].map((turn) => ({ yaw: entrance.yaw + turn, pitch: 0 }))
    views.push({ yaw: entrance.yaw, pitch: 90 }, { yaw: entrance.yaw, pitch: -90 })
    const faces = []
    for (const turned of views) {
      const view = { ...here, ...turned }
      const sight = await asText(await draw(view, undefined, undefined, fov))
      window.renderProbe.far = true
      const far = await asText(await draw(view, undefined, undefined, fov))
      window.renderProbe.far = false
      faces.push({ sight, far })
    }
    places.push({ at: placeOf(here), faces })
    console.info(`outlook: place ${k + 1} of ${count}, ${canvas.width} dots wide`)
  }
  const real = []
  for (const { ahead, right, yaw, pitch } of checks) {
    const view = { ...on(ahead, right), yaw: entrance.yaw + yaw, pitch }
    real.push({
      eye: placeOf(view),
      yaw: view.yaw,
      pitch,
      sight: await asText(await draw(view, undefined, undefined, 60)),
    })
  }
  return { places, real }
}
