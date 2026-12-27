// The page's side of tools/makeOutlook.mjs: the fair in six pictures, each a right angle wide, from the
// entrance and from every few metres further on, and how far away everything is in them. A little
// more is drawn than is kept, since what a picture knows of its neighbourhood, such as the shade in
// corners, ends at its edge.
import { entrance } from '/src/app/flight.ts'
import { eyeLevel } from '/src/world/model.ts'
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

/**
 * `count` places, `apart` metres from each other, as the tool wants. `checks` are views between them.
 * Each picture goes to the tool by itself, as all in one answer are more than a browser hands over.
 */
export async function allRound() {
  const { count, apart, checks } = window.wanted
  const hand = async (picture, name) => {
    const blob = await picture.convertToBlob({ type: 'image/png' })
    const bytes = new Uint8Array(await blob.arrayBuffer())
    let text = ''
    for (let k = 0; k < bytes.length; k += 32768)
      text += String.fromCharCode(...bytes.subarray(k, k + 32768))
    await window.keepPicture(name, btoa(text))
  }
  const canvas = document.querySelector('#view')
  const side = canvas.clientWidth
  const draw = await stills(canvas, entrance)
  // As many dots as the canvas has, and not as few as a walk is drawn with.
  window.renderProbe.walkPixels = side * side
  const fov = (2 * Math.atan(more) * 180) / Math.PI
  /** How far the eye opens there. */
  const irisOf = async (view, fov) => {
    window.renderProbe.tells = 'light'
    const { data } = (await draw(view, undefined, undefined, fov))
      .getContext('2d')
      .getImageData(0, 0, 1, 1)
    window.renderProbe.tells = undefined
    return 2 ** ((data[0] / 255 - 0.5) * 8)
  }
  // The eye opens and closes with what it sees, and the sun dazzles. Pictures that meet at an edge
  // must not differ in that, so all are taken alike, and `opens` tells how it is as one turns.
  const iris = await irisOf(entrance, 60)
  const places = []
  for (let k = 0; k < count; k++) {
    const here = on(k * apart)
    const views = [0, 90, 180, 270].map((turn) => ({ yaw: entrance.yaw + turn, pitch: 0 }))
    views.push({ yaw: entrance.yaw, pitch: 90 }, { yaw: entrance.yaw, pitch: -90 })
    const opens = []
    for (let turn = 0; turn < 360; turn += 45) {
      const seen = await irisOf({ ...here, yaw: entrance.yaw + turn, pitch: entrance.pitch }, 60)
      opens.push(+(seen / iris).toFixed(3))
    }
    window.renderProbe.light = { iris, glare: 0 }
    for (const [i, turned] of views.entries()) {
      const view = { ...here, ...turned }
      await hand(await draw(view, undefined, undefined, fov), `sight-${k}-${i}`)
      window.renderProbe.tells = 'metres'
      await hand(await draw(view, undefined, undefined, fov), `far-${k}-${i}`)
      window.renderProbe.tells = undefined
    }
    window.renderProbe.light = undefined
    places.push({ at: placeOf(here), opens })
    console.info(
      `outlook: place ${k + 1} of ${count}, ${canvas.width} dots wide, eye ${opens.join(' ')}`,
    )
  }
  const real = []
  for (const [i, { ahead, right, yaw, pitch }] of checks.entries()) {
    const view = { ...on(ahead, right), yaw: entrance.yaw + yaw, pitch }
    await hand(await draw(view, undefined, undefined, 60), `real-${i}`)
    real.push({ eye: placeOf(view), yaw: view.yaw, pitch })
  }
  return { places, real }
}
