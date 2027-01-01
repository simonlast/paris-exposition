// A scene joined at a lower level than usual (`error`, `least`), for tests/marquetry/rough.mjs.
import { stage } from '/examples/marquetry/stage.ts'
import { look, valley } from '/examples/marquetry/valley.ts'

const eyes = [
  [0, 70, 0, 30, -0.35],
  [0, 9, 0],
]
async function pictures(join) {
  const world = valley({ trees: 60, grass: 2500, houses: 14, walkers: 0 })
  const all = { show: false, join }
  const shown = await stage(document.createElement('canvas'), world, all)
  const { joined, over, renderer } = shown
  shown.size(900, 600)
  await shown.ready
  const out = []
  const settled = async () => {
    // Once no shadow is drawn any more only what showed lately is drawn, which a dozen pictures have to tell.
    for (let i = 0; i < (join?.shade ? 44 : 30) || (i < 200 && joined.store().waits()); i++) {
      if (i < 20) renderer.shadowMap.needsUpdate = true
      shown.draw()
      await over.idle()
      await new Promise((next) => setTimeout(next))
    }
    shown.draw()
    const picture = await shown.read()
    await over.idle()
    await new Promise((next) => setTimeout(next))
    return { picture, triangles: joined.told().triangles, used: joined.store().used }
  }
  for (const eye of [...eyes, eyes[0]]) {
    look(world.camera, ...eye)
    out.push(await settled())
  }
  joined.end()
  return out
}
/** From the ground up to a height, once all that is needed from there is to have come: what still goes to the card. */
async function rising(join) {
  const world = valley({ trees: 60, grass: 2500, houses: 14, walkers: 0 })
  const shown = await stage(document.createElement('canvas'), world, { show: false, join })
  const { joined, over } = shown
  shown.size(900, 600)
  await shown.ready
  const draw = async (n, on = () => false) => {
    for (let i = 0; i < n || on(i); i++) {
      shown.draw()
      await over.idle()
      await new Promise((next) => setTimeout(next))
    }
  }
  look(world.camera, ...eyes[1])
  await draw(10)
  let all = false
  void joined.outlines().then(() => (all = true))
  await draw(10, (i) => i < 600 && (!all || joined.store().waits()))
  const before = joined.store().sent
  look(world.camera, ...eyes[0])
  await draw(20)
  const sent = joined.store().sent - before
  joined.end()
  return sent
}
const off = (a, b, by) =>
  a.picture.reduce((n, v, i) => n + (Math.abs(v - b.picture[i]) > by), 0) / a.picture.length

const level = { error: 3, least: 0.4, each: 1.5e6 }
const stays = { from: 20, within: [-200, 0, -200, 200, 100, 200] }

export const risingWithout = async () => ({ comes: await rising(level) })
export const risingWith = async () => ({ stays: await rising({ ...level, stays }) })
export async function run() {
  const usual = await pictures()
  const rough = await pictures({ error: 3 })
  const thin = await pictures({ error: 3, least: 0.4, shade: 2 })
  return {
    triangles: [usual, rough, thin].map((all) => all.map(({ triangles }) => triangles)),
    used: [usual, rough, thin].map((all) => all.at(-1).used),
    // Plainly other colours: holes, or things gone.
    rough: eyes.map((_, i) => off(usual[i], rough[i], 60)),
    thin: eyes.map((_, i) => off(rough[i], thin[i], 60)),
    again: [usual, rough, thin].map((all) => off(all[0], all[2], 8)),
  }
}
