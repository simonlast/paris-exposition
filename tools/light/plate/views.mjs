// Prints the camera and the sun of photographs for photo.py: node tools/light/plate/views.mjs <id> …
import { comparisonViews } from '../../../src/archive/matches.ts'
import { groundHeight } from '../../../src/world/model.ts'
import { parisLight } from '../../../src/light/parisLight.ts'
import { weatherOf } from '../../../src/light/weather.ts'

const views = {}
for (const id of process.argv.slice(2)) {
  const v = comparisonViews.find((m) => m.id === id)
  if (!v) throw new Error(id + ' is not a comparison')
  const { sun } = parisLight(id)
  views[id] = {
    at: [v.x, v.eye + groundHeight(v.x, v.z), v.z],
    turn: [v.yaw, v.pitch ?? 0, v.roll ?? 0],
    sun: sun.toArray(),
    cloud: weatherOf(id).cloud,
  }
}
console.log(JSON.stringify(views))
