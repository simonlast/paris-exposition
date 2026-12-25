// The page's side of tools/makePools.mjs: opens the fair, draws what stands round each pool, and
// hands it over as the two pictures of src/renderer/poolFiles.ts.
import { world } from '/src/world.ts'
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
    await window.keepPart(name, btoa(text))
  }
}
export async function openFair(canvas) {
  Object.assign(canvas.style, { width: '640px', height: '400px' })
  const draw = await world(canvas)
  const { pools } = window.renderProbe
  const code = coder(pools.renderer)
  const find = (name) => pools.all.find((pool) => nameOf(pool) === name)
  let clock = 0
  window.poolNames = () => pools.all.map((p) => ({ name: nameOf(p), x: p.spot.x, z: p.spot.z }))
  // Whoever stands there and turns round has everything that a mirror there shows.
  window.lookFrom = (name) => {
    const { spot } = find(name)
    for (const yaw of [0, 90, 180, 270])
      draw({ x: spot.x, y: 1.62, z: spot.z, yaw, pitch: 0 }, (clock += 16))
    pools.take(find(name))
  }
  window.takePool = async (name) => {
    const picture = pools.take(find(name))
    const { seat, wide, high } = picture
    await hand(name + '-sight', await code(picture, false))
    await hand(name + '-far', await code(picture, true))
    return { name, seat, light: 'walk', wide, high }
  }
}
