// Generate samples from the physical survey grid and the same cameras used
// by the application. Columns advance along the sloping spine of the rib.
import * as T from 'three'
import { lens } from '../../tests/galleryRoof.mjs'
import { bridgePoint, railOffset, surveyPitch } from '../../src/archive/surveys/bridgeSurvey.ts'
import { archSoffit, ribDepth } from '../../src/places/bridge/bridgeProfile.ts'
const keys = ['751', 'A73764X']
const grid = {}
for (const key of keys) {
  const camera = lens(key)
  const step = 180
  const strip = []
  for (let j = 0; j < 10 * step; j++) {
    const b = (4.5 + (j + 0.5) / step) * surveyPitch
    const p = bridgePoint((-20.135 * railOffset) / 19.78, b)
    const h = archSoffit(b) + ribDepth(b) / 2
    const clip = new T.Vector4(p.x, h, p.z, 1)
      .applyMatrix4(camera.matrixWorldInverse)
      .applyMatrix4(camera.projectionMatrix)
    strip.push([clip.x, clip.y, clip.w])
  }
  const up = new T.Vector4(0, 1, 0, 0)
    .applyMatrix4(camera.matrixWorldInverse)
    .applyMatrix4(camera.projectionMatrix)
  grid[key] = { strip, up: [up.x, up.y, up.w], step }
}
console.log(JSON.stringify(grid))
