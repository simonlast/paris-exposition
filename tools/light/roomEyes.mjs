// Turns round once in every place indoors and notes how far the eye would open for each picture alone.
//
//     node tools/light/roomEyes.mjs        reads .test/eyes/plan.json, writes turns.json beside it
//
// What it notes comes from the rule for what is in the frame, without that of the room (tools/light/roomEyes.py).
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { openStage, tidy } from '../stage.mjs'

const home = '.test/eyes/'
const { views } = JSON.parse(readFileSync(home + 'plan.json', 'utf8'))
const turns = existsSync(home + 'turns.json')
  ? JSON.parse(readFileSync(home + 'turns.json', 'utf8'))
  : {}
// The whole picture becomes the one number, in stops from -4 to 12.
const bare = {
  name: 'the eye alone',
  enforce: 'pre',
  transform(code, id) {
    if (!/renderer\/contact\.ts/.test(id)) return
    const place = 'wanted=exp2(mix(log2(wanted),log2(settled.x),settled.y));'
    if (!code.includes(place))
      throw new Error('contact.ts lets the place set the eye in another way now')
    code = code.replace(place, '')
    const from = code.indexOf('gl_FragColor=vec4(plate,1.);')
    const to = code.indexOf('#include <colorspace_fragment>', from)
    if (from < 0 || to < 0) throw new Error('contact.ts ends in another way now')
    return (
      code.slice(0, from) +
      'gl_FragColor=vec4(vec3((log2(iris)+4.)/16.),1.);' +
      code.slice(to + '#include <colorspace_fragment>'.length)
    )
  },
}
const { page, close } = await openStage({ width: 420, height: 420, plugins: [bare] })
await page.evaluate(async () => {
  const { start } = await import('/tools/locatePage.js')
  window.locate = await start(window.view)
  window.stops = async (view) => {
    const picture = new Image()
    picture.src = (await window.locate(view, 320)).picture
    await picture.decode()
    const flat = new OffscreenCanvas(1, 1).getContext('2d')
    flat.drawImage(picture, 100, 100, 1, 1, 0, 0, 1, 1)
    return flat.getImageData(0, 0, 1, 1).data[0] / 255
  }
})
await page.waitForLoadState('networkidle')
for (const [name, [x, y, z, turn]] of Object.entries(views)) {
  if (turns[name]) continue
  const six = []
  for (let k = 0; k < 6; k++) {
    const view = {
      id: name,
      x,
      z,
      y,
      eye: y,
      yaw: turn + 15 + 60 * k,
      pitch: -3,
      fov: 70,
      shift: 0,
      aspect: 1.6,
      flat: true,
    }
    let stops
    // The first time the shapes and the light of the place are still on their way.
    for (let n = k ? 1 : 4; n; n--) {
      stops = await page.evaluate((v) => window.stops(v), view)
      await page.waitForLoadState('networkidle')
    }
    six.push(+(2 ** (stops * 16 - 4)).toFixed(1))
  }
  turns[name] = six
  console.log(name, six.join(' '))
  writeFileSync(home + 'turns.json', JSON.stringify(turns))
  await tidy(page)
}
await close()
