// The page's side of tools/makePlaces.mjs: goes from place to place and tells which steps of which
// shapes the view there needs, once it has come to rest. A shape is told by where it lies in the
// library.
import { entrance } from '/src/app/flight.ts'
import { needed } from '/src/marquetry/lately.ts'
import { runsOf } from '/src/marquetry/places.ts'
import { atOnce } from '/src/marquetry/turns.ts'

export async function goRound() {
  const { places, most } = window.wanted
  const none = () => {}
  const probe = { begin: none, end: none, frame: none, present: none, unseen: true }
  window.renderProbe = probe
  const { world } = await import('/src/app/world.ts')
  const begun = performance.now()
  const draw = await world(document.querySelector('#view'), undefined, undefined, entrance)
  const found = []
  for (const [i, view] of places.entries()) {
    const from = performance.now()
    let calm = 0
    // The card answers a few pictures later, and what one mirror asks for comes after the rest.
    for (let n = 0; calm < 20 && performance.now() - from < most; n++) {
      draw({ ...view }, performance.now())
      // Pictures that pile up only delay what it says.
      await Promise.all([draw.idle(), new Promise((done) => setTimeout(done, 8))])
      calm = n > 20 && draw.calm() && draw.resting() && probe.joined.surrounded() ? calm + 1 : 0
    }
    const steps = atOnce(needed(probe.joined.store().present(), probe.joined.chooser().without))
    const list = [...steps].map(([where, some]) => [where, runsOf(some)])
    found.push(list)
    const { missed, rough, strain } = probe.joined.told()
    const many = [...steps.values()].reduce((sum, { length }) => sum + length, 0)
    console.info(
      `places: ${i + 1} of ${places.length}, ${((performance.now() - from) / 1000).toFixed(1)} s, ${list.length} shapes, ${many} steps${calm < 20 ? `, not at rest: ${missed} missed, ${rough} rough` : ''}${strain > 1 ? `, strain ${strain.toFixed(2)}` : ''}`,
    )
  }
  console.info(`places: all after ${Math.round((performance.now() - begun) / 1000)} s`)
  return found
}
