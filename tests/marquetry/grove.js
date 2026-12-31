// A grove whose crowns are drawn as they are today, or as one chain of steps each, for grove.mjs.
import * as T from 'three'
import { stage } from '/examples/marquetry/stage.ts'
import { grove, grownTrees } from '/src/plants/foliage.ts'
import { whyApart } from '/src/marquetry/joined.ts'
import { atOnce } from '/src/marquetry/turns.ts'
import { closeCity } from '/src/kit/kit.ts'
import { forms, good } from '/src/renderer/standIns.ts'

const wait = () => new Promise((next) => setTimeout(next))
/** Thirty chestnuts in three rows, as beside Moser's garden, from 9 to 80 m away. */
const planting = (form) =>
  Array.from({ length: 30 }, (_, i) => ({
    x: 9 * ((i % 3) - 1) + Math.sin(7 * i),
    z: -9 - 7.5 * Math.floor(i / 3) + Math.cos(5 * i),
    height: 12 + 1.5 * Math.sin(11 * i),
    width: 1,
    angle: 2.4 * i,
    ...form,
  }))

export async function open({ wide, high, back = 0, form = {}, only, slow, wood }) {
  const { trees } = await grownTrees()
  const scene = new T.Scene()
  scene.background = new T.Color(0x9fc4e0)
  const camera = new T.PerspectiveCamera(50, wide / high, 0.1, 500)
  camera.layers.enable(closeCity)
  const sun = new T.DirectionalLight(0xffffff, 3)
  sun.position.set(5, 9, 6)
  // Without a light that casts any, three.js keeps asking for new shadows, and no draw is repeated.
  sun.castShadow = true
  scene.add(sun, sun.target, new T.HemisphereLight(0xffffff, 0x888888, 2))
  const plain = () => {
    const map = new T.DataTexture(new Uint8Array([90, 70, 50, 255]), 1, 1)
    map.needsUpdate = true
    return map
  }
  const plants = Object.fromEntries(
    ['trees', 'treeSlopes', 'garden', 'gardenSlopes', 'bark', 'barkSlopes', 'turf'].map((n) => [
      n,
      plain(),
    ]),
  )
  const all = planting(form)
  const given = only ? all.filter((_, i) => only.includes(i)) : all
  const advance = atOnce(
    grove(scene, { atlas: plain(), bark: plain(), slopes: plain(), plants, trees }, given),
  )
  for (const one of scene.children)
    if (/ leaves$/.test(one.name)) console.log(one.name, one.count, whyApart(one) ?? 'joined')
  // The shared way takes nothing that asks for a place in the order.
  if (wood) for (const one of scene.children) if (/ wood$/.test(one.name)) one.renderOrder = 0
  const drawn = await stage(
    document.createElement('canvas'),
    { scene, camera, sun, moving: [], advance },
    { show: false },
  )
  // Draws are only repeated, and what shows of them found out, where nothing moves by itself.
  scene.updateMatrixWorld()
  scene.matrixWorldAutoUpdate = false
  drawn.size(wide, high)
  await drawn.ready
  const { joined, over } = drawn
  forms.off = joined.offBy
  forms.wish = (set, away, share) => joined.wish(set, away, share, good)
  const show = (k) => {
    camera.position.set(0.4 * Math.sin(0.02 * k), 1.62, back - 0.03 * k)
    camera.lookAt(0, 6, -60)
    camera.updateMatrixWorld()
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    advance(0, camera.position, frustum)
    drawn.draw()
  }
  /** Draws until nothing more is on its way. */
  const settle = async (k) => {
    for (let still = 0, n = 0; still < 4 && n < 36; n++) {
      const from = joined.store().sent
      const began = performance.now()
      show(k)
      await over.idle()
      await wait()
      if (slow)
        console.log(
          n,
          Math.round(performance.now() - began),
          joined.told().showing,
          joined.store().sent >> 20,
          over.makes.owes(),
          joined.store().waits(),
        )
      still =
        n < 12 || over.makes.owes() || joined.store().waits() || joined.store().sent > from
          ? 0
          : still + 1
    }
  }
  return {
    wrong: () => [...over.wrong],
    counts: () => ({ ...joined.told(), repeated: drawn.repeated() }),
    /** The picture from the place of step `k`. */
    async picture(k) {
      await settle(k)
      const { rows } = await over.read()
      let text = ''
      for (let i = 0; i < rows.length; i += 4096) text += String.fromCharCode(...rows.slice(i, i + 4096))
      return btoa(text)
    },
    /** Milliseconds for one picture of a walk of `many`, one behind the other. */
    async pace(many) {
      await settle(0)
      const from = performance.now()
      for (let k = 0; k < many; k++) {
        show(k)
        if (k % 2) await over.idle()
      }
      await over.idle()
      return (performance.now() - from) / many
    },
  }
}
