// The page's side of tools/makePools.mjs: opens the fair, draws what stands round each pool, and
// hands it over as the two pictures of src/renderer/poolFiles.ts.
import { stills } from '/tools/newWayPage.js'
import { coder } from '/tools/poolCoder.js'

/** By its place, so that a pool keeps its name whatever is built elsewhere. */
const nameOf = ({ spot }) => `${spot.x.toFixed(1)}_${spot.z.toFixed(1)}`

async function hand(name, bytes) {
  const part = 3 << 20
  for (let from = 0; from < bytes.length; from += part) {
    let text = ''
    const some = bytes.subarray(from, from + part)
    for (let k = 0; k < some.length; k += 32768)
      text += String.fromCharCode(...some.subarray(k, k + 32768))
    await window.keepPicture(name, btoa(text))
  }
}
export async function allPools() {
  const { only } = window.wanted
  const canvas = document.querySelector('#view')
  const first = { x: 0, z: 0, yaw: 0, pitch: 0 }
  if (only) Object.assign(first, { x: only[0], z: only[1] })
  const draw = await stills(canvas, first)
  const { pools, joined, over } = window.renderProbe
  const code = coder(pools.renderer)
  const all = pools.all.map(nameOf)
  const wanted = pools.all.filter(
    ({ spot }) => !only || Math.hypot(spot.x - only[0], spot.z - only[1]) < 12,
  )
  for (const pool of wanted) {
    const { spot } = pool,
      name = nameOf(pool)
    // Whoever stands there has all shapes round the pool.
    await draw({ x: spot.x, z: spot.z, yaw: 0, pitch: 0 })
    let picture,
      rounds = 0
    for (let calm = 0, sent = -1; calm < 2 && rounds < 40; rounds++) {
      picture = pools.take(pool)
      await over?.idle()
      const store = joined?.store?.()
      for (let k = 0; k < 200 && store?.waits(); k++) {
        store.load(64e6)
        await new Promise((done) => setTimeout(done, 10))
      }
      await new Promise((done) => setTimeout(done, 60))
      const now = store?.sent ?? 0
      calm = now === sent ? calm + 1 : 0
      sent = now
    }
    const { seat, wide, high } = picture
    await hand(name + '-sight', await code(picture, false))
    await hand(name + '-far', await code(picture, true))
    await window.keepPicture(JSON.stringify({ name, seat, light: 'walk', wide, high }), '')
    console.info(`pools: ${name} after ${rounds} rounds`)
  }
  return { all }
}
