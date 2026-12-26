// Opens the fair as for a visitor and tells which steps of which shapes were there when the
// curtain could rise, and are needed for that, and which pictures it waited for in full. What else had come by then is not in the list, as
// it would only hold up the rest. A shape is told by where it lies in the library.
import { entrance } from '/src/app/flight.ts'
import { coarse, soft } from '/src/marquetry/chooser.ts'

export async function handOver() {
  const none = () => {}
  let list
  const door = async (draw) => {
    // What is needed was told some pictures ago, before the last of it had come.
    for (let i = 0; i < 90; i++) {
      draw()
      await new Promise((done) => setTimeout(done, 16))
    }
    list = await listOf(probe, begun)
  }
  const probe = { begin: none, end: none, frame: none, present: none, unseen: true, door }
  window.renderProbe = probe
  const { world } = await import('/src/app/world.ts')
  const begun = performance.now()
  await world(document.querySelector('#view'), undefined, undefined, entrance)
  return list
}

// Taken just before the scene is shown. Once it is, the sun and the mirrors ask for far more.
async function listOf(probe, begun) {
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
  // How many times rougher than anyone may see it is without each step, or without what stands on it.
  const missedBy = ({ shape }, steps) => {
    const by = new Map(steps.map((s) => [s, 0]))
    const pass = (s, much) => {
      if (!(by.get(s) < much)) return
      by.set(s, much)
      for (const u of shape.under[s]) pass(u, much)
    }
    for (const s of steps) {
      const { seen, around } = without(shape, s)
      pass(s, Math.max(seen / soft, around / coarse))
    }
    return steps.map((s) => +by.get(s).toPrecision(3))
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
    .map((one) => [one.shape.source.where?.[0], wanted(one, soft, coarse), one])
    .filter(([where, steps]) => where !== undefined && steps.length)
    .map(([where, steps, one]) => [where, steps, missedBy(one, steps)])
  return { steps, pictures: [...askedFirst].sort() }
}
