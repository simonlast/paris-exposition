// The page's side of tools/makeOutlook.mjs: the fair from the entrance in six pictures, each a
// right angle wide. A little more is drawn than is kept, since what a picture knows of its
// neighbourhood, such as the shade in corners, ends at its edge.
import { entrance } from '/src/flight.ts'
import { stills } from '/tools/newWayPage.js'

export const more = 1.1
export async function allRound() {
  const canvas = document.querySelector('#view')
  const side = canvas.clientWidth
  const draw = await stills(canvas, entrance)
  // As many dots as the canvas has, and not as few as a walk is drawn with.
  window.renderProbe.walkPixels = side * side
  const fov = (2 * Math.atan(more) * 180) / Math.PI
  const views = [0, 90, 180, 270].map((turn) => ({ yaw: entrance.yaw + turn, pitch: 0 }))
  views.push({ yaw: entrance.yaw, pitch: 90 }, { yaw: entrance.yaw, pitch: -90 })
  const pictures = []
  for (const [i, turned] of views.entries()) {
    const picture = await draw({ ...entrance, ...turned }, undefined, undefined, fov)
    const blob = await picture.convertToBlob({ type: 'image/png' })
    const bytes = new Uint8Array(await blob.arrayBuffer())
    let text = ''
    for (let k = 0; k < bytes.length; k += 32768)
      text += String.fromCharCode(...bytes.subarray(k, k + 32768))
    pictures.push(btoa(text))
    console.info(`outlook: ${i + 1} of 6, ${picture.width} dots wide`)
  }
  return pictures
}
