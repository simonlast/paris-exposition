// The page's side of tools/makePlaces.mjs: goes from place to place and tells which steps of which
// shapes the view there needs, once it has come to rest. A shape is told by where it lies in the
// library.
import { entrance } from '/src/app/flight.ts'
import { coarse, soft } from '/src/marquetry/chooser.ts'
import { needed } from '/src/marquetry/lately.ts'
import { runsOf, toldMuch } from '/src/marquetry/places.ts'
import { atOnce } from '/src/marquetry/turns.ts'

// How many times rougher than anyone may see it the view is without each step, or without what
// stands on it. What is not in view counts too, but far less: it is missed once somebody turns.
function missedBy(held, without) {
  const all = new Map()
  for (const { shape, steps } of held) {
    const where = shape.source.where?.[0]
    if (where === undefined) continue
    const by = all.get(where) ?? new Map()
    all.set(where, by)
    const pass = (s, much) => {
      if ((by.get(s) ?? 0) >= much) return
      by.set(s, much)
      for (const u of shape.under[s]) pass(u, much)
    }
    for (const s of steps) {
      const { seen, around } = without(shape, s)
      pass(s, Math.max(seen / soft, around / coarse / 8))
    }
  }
  return all
}

export async function goRound() {
  const { places, most } = window.wanted
  const none = () => {}
  const probe = { begin: none, end: none, frame: none, present: none, unseen: true, noForward: true }
  window.renderProbe = probe
  const { world } = await import('/src/app/world.ts')
  const begun = performance.now()
  const draw = await world(document.querySelector('#view'), undefined, undefined, entrance)
  const found = []
  for (const [i, view] of places.entries()) {
    const from = performance.now()
    let calm = 0
    // What the places before needed must not count. The chooser is there from the second one on.
    const known = probe.joined?.chooser()?.anew() ?? (() => true)
    // The card answers a few pictures later, and what one mirror asks for comes after the rest.
    for (let n = 0; calm < 20 && performance.now() - from < most; n++) {
      draw({ ...view }, performance.now())
      // Pictures that pile up only delay what it says.
      await Promise.all([draw.idle(), new Promise((done) => setTimeout(done, 8))])
      calm =
        n > 20 && known() && draw.calm() && draw.resting() && probe.joined.surrounded() ? calm + 1 : 0
    }
    const held = probe.joined.store().present(),
      { without } = probe.joined.chooser()
    const steps = atOnce(needed(held, without)),
      much = missedBy(held, without)
    const list = [...steps].map(([where, some]) => [
      where,
      runsOf(some),
      toldMuch(some.map((s) => much.get(where).get(s) ?? 0)),
    ])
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
