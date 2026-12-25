// The page's side of tools/makeMirrors.mjs: opens the fair, draws what the mirrors of pools and
// windows show, and hands it over as the pictures of poolFiles.ts and opposite.ts.
import { world } from '/src/app/world.ts'
import { high, wide } from '/src/renderer/opposite.ts'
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
  const { renderer, pools, windows, takePool, takeWindow } = window.renderProbe.mirrors
  const code = coder(renderer)
  const find = (name) => pools.find((pool) => nameOf(pool) === name)
  let clock = 0
  // Whoever stands there and turns round has everything that a mirror there shows.
  const lookRound = ({ x, z }) => {
    for (const yaw of [0, 90, 180, 270]) draw({ x, y: 1.62, z, yaw, pitch: 0 }, (clock += 16))
  }
  window.poolNames = () => pools.map((p) => ({ name: nameOf(p), x: p.spot.x, z: p.spot.z }))
  // Small cards drop the page if they are given too much at once.
  const gl = renderer.getContext()
  const rest = () => {
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    if (gl.isContextLost()) throw Error('The card has dropped the page')
    return new Promise((done) => setTimeout(done))
  }
  window.lookFromPool = async (name) => {
    lookRound(find(name).spot)
    renderer.setRenderTarget(null)
    await rest()
    await takePool(find(name), rest)
  }
  window.takePool = async (name) => {
    const picture = await takePool(find(name), rest)
    await hand('sight', await code(picture, false))
    await hand('far', await code(picture, true))
    return { seat: picture.seat, wide: picture.wide, high: picture.high }
  }
  window.windowSeats = () =>
    windows.map(({ at, normal }, n) => ({
      ...{ n, x: at.x, y: at.y, z: at.z },
      angle: Math.atan2(normal.z, normal.x),
    }))
  window.lookFromWindow = async (n) => {
    lookRound(windows[n].at)
    for (const k of [0, 1]) {
      takeWindow(2 * n + k)
      renderer.setRenderTarget(null)
      await rest()
    }
  }
  window.takeWindow = async (half) => {
    const { atlas, x, y } = takeWindow(half)
    const four = new Uint8Array(4 * wide * high)
    await renderer.readRenderTargetPixelsAsync(atlas, x, y, wide, high, four)
    await hand('street', four)
    return { wide, high }
  }
}
