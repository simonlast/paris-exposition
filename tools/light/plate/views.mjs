<<<<<<< d4f0805cd3f498602dd95b8fd92ec005154c887e
// Prints the camera and the sun of photographs for trace.py: node tools/light/plate/views.mjs <id> …
import { comparisonViews } from '../../../src/archive/matches.ts'
import { groundHeight } from '../../../src/world/model.ts'
import { parisLight } from '../../../src/light/parisLight.ts'
import { weatherOf } from '../../../src/light/weather.ts'
=======
// Prints the camera and the sun of photographs for photo.py: node tools/light/plate/views.mjs <id> …
import { comparisonViews } from '../../../src/matches.ts'
import { groundHeight } from '../../../src/model.ts'
import { parisLight } from '../../../src/parisLight.ts'
import { weatherOf } from '../../../src/weather.ts'
>>>>>>> 35d9292475f46a676b97881ae976a15cf71b0de6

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
