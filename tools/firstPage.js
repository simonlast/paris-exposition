// Opens the fair as for a visitor and tells which steps of which shapes were there when the
// curtain could rise, and are needed for that, and which pictures it waited for in full. What else had come by then is not in the list, as
// it would only hold up the rest. A shape is told by where it lies in the library.
import { entrance } from '/src/app/flight.ts'
import { coarse, soft } from '/src/marquetry/chooser.ts'

export async function handOver() {
  const none = () => {}
  let list
  // Told from several pictures and several windows. What shows between the leaves of a tree is another
  // piece in every one of them, and a list from a single picture left out a tenth of what a visitor
  // with another window then had to ask for.
  const door = async (draw) => {
    const canvas = document.querySelector('#view'),
      most = new Map(),
      page = () => [canvas.clientWidth, canvas.clientHeight]
    for (const [w, h] of [page(), ...windows]) {
      Object.assign(canvas.style, { width: `${w}px`, height: `${h}px` })
      // What is needed was told some pictures ago, before the last of it had come.
      for (let i = 0, whole = 0; whole < 90 && i < 900; i++) {
        draw()
        await new Promise((done) => setTimeout(done, 16))
        const { missed, plain } = probe.joined.told()
        if (!missed && !plain) whole++
        // If a last piece never comes, the list is still worth having.
        if ((whole && whole % 6 === 0) || (i > 300 && i % 60 === 0)) {
          gather(probe, most)
          if (whole === 6) console.info(`first: ${w} x ${h}, ${count(most)} steps so far`)
        }
      }
      console.info(`first: ${w} x ${h}, ${count(most)} steps`)
    }
    list = await listOf(probe, begun, most)
  }
  const probe = { begin: none, end: none, frame: none, present: none, unseen: true, door }
  window.renderProbe = probe
  const { world } = await import('/src/app/world.ts')
  const begun = performance.now()
  await world(document.querySelector('#view'), undefined, undefined, entrance)
  return list
}

// The pages of common laptops, beside the one that tools/makeFirst.mjs opens.
const windows = [
  [1512, 982],
  [1728, 1000],
]
/** Keeps for each step the most that a view was ever off without it. */
function gather(probe, most) {
  const { without } = probe.joined.chooser()
  for (const { shape, steps } of probe.joined.store().present())
    for (const s of steps) {
      const { seen, around } = without(shape, s)
      if (seen <= soft && around <= coarse) continue
      if (!most.has(shape)) most.set(shape, new Map())
      const before = most.get(shape).get(s) ?? { seen: 0, around: 0 }
      most.get(shape).set(s, {
        seen: Math.max(seen, before.seen),
        around: Math.max(around, before.around),
      })
    }
}
const count = (most) => [...most.values()].reduce((n, { size }) => n + size, 0)

// Taken just before the scene is shown. Once it is, the sun and the mirrors ask for far more.
async function listOf(probe, begun, most) {
  const store = probe.joined.store(),
    { missed, rough, seen, strain } = probe.joined.told()
  const held = store.present()
  console.info(
    `first: ${Math.round(store.sent / 1e6)} MB on the card after ${Math.round((performance.now() - begun) / 1000)} s, ${missed} missed, ${rough} rough of ${seen}, strain ${strain}`,
  )
  const without = (shape, s) => most.get(shape)?.get(s) ?? { seen: 0, around: 0 }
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
