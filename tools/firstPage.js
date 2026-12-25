// Opens the fair as for a visitor and tells which steps of which shapes were there when the
// curtain could rise, and are needed for that, and which pictures it waited for in full. What else had come by then is not in the list, as
// it would only hold up the rest. A shape is told by where it lies in the library.
import { entrance } from '/src/app/flight.ts'
import { coarse, soft } from '/src/marquetry/chooser.ts'

export async function handOver() {
  const none = () => {}
  const probe = { begin: none, end: none, frame: none, present: none, unseen: true }
  window.renderProbe = probe
  const { world } = await import('/src/app/world.ts')
  const begun = performance.now()
  await world(document.querySelector('#view'), undefined, undefined, entrance)
  const store = probe.joined.store(),
    { missed, rough, seen, strain } = probe.joined.told()
  const held = store.present()
  console.info(
    `first: ${Math.round(store.sent / 1e6)} MB on the card after ${Math.round((performance.now() - begun) / 1000)} s, ${missed} missed, ${rough} rough of ${seen}, strain ${strain}`,
  )
  const { without } = probe.joined.chooser()
  // For each step of a shape what hangs on it: itself, and those that stand on it.
  const wanted = ({ shape, steps }, view, around) => {
    const some = new Set()
    const take = (s) => {
      if (some.has(s)) return
      some.add(s)
      for (const u of shape.under[s]) take(u)
    }
    for (const s of steps) {
      const by = without(shape, s)
      if (by.seen > view || by.around > around) take(s)
    }
    return [...some].sort((a, b) => a - b)
  }
  const long = (view, around) =>
    held.reduce(
      (sum, one) => sum + wanted(one, view, around).reduce((n, s) => n + one.shape.bytes[s], 0),
      0,
    )
  for (const [view, around] of [
    [0, 0],
    [1, 1],
    [1, Infinity],
    [soft, Infinity],
    [Infinity, coarse],
    [soft, coarse],
  ])
    console.info(
      `first: over ${view} in view, ${around} around: ${Math.round(long(view, around) / 1e6)} MB`,
    )
  const { askedFirst } = await import('/src/renderer/pictures.ts')
  const steps = held
    .map((one) => [one.shape.source.where?.[0], wanted(one, soft, coarse)])
    .filter(([where, steps]) => where !== undefined && steps.length)
  return { steps, pictures: [...askedFirst].sort() }
}
