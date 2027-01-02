// Opens the fair as for a visitor and tells which steps of which shapes were there when the
// curtain could rise, and are needed for that, and which pictures it waited for in full. What else had come by then is not in the list, as
// it would only hold up the rest. A shape is told by where it lies in the library.
import { entrance } from '/src/app/flight.ts'
import { coarse, soft } from '/src/marquetry/chooser.ts'
import { viewsAlong, wayThrough } from '/tools/proof/roam.mjs'

export async function handOver() {
  const none = () => {}
  let list,
    watch = 0,
    unwatch = none
  const most = new Map()
  // The second time it comes with the file of the first (`again`, tools/makeFirst.mjs), as a visitor does.
  // Then all counts that is asked for on the way to the door. What hides what isn't yet known as well
  // as at the end: much that stands far behind the bridge was asked for there, and in no list. What
  // `without` tells of comes too late for that, as all views have to answer first. A visitor who asks
  // by themselves gets whole blocks of the library, half of which they have.
  const begin = (stage) => {
    if (!window.again || watch || stage !== 'first pictures') return
    watch = setInterval(() => gather(probe, most, true), 150)
    const store = probe.joined.store(),
      { ask } = store
    unwatch = () => (store.ask = ask)
    store.ask = (shape, s, by, who) => {
      if (who === 'eye') keep(most, shape, s, { seen: Math.max(by, 1.01 * soft), around: 0 })
      else if (['around', 'close', 'view'].includes(who))
        keep(most, shape, s, { seen: 0, around: Math.max(by, 1.01 * coarse) })
      ask(shape, s, by, who)
    }
  }
  // Told from several pictures and several windows. What shows between the leaves of a tree is another
  // piece in every one of them, and a list from a single picture left out a tenth of what a visitor
  // with another window then had to ask for.
  const door = async (draw) => {
    clearInterval(watch)
    unwatch()
    // What the page drew before the door is known by now: shade and mirrors are drawn only once.
    const ever = (await window.shown?.told())?.showed
    await window.shown?.anew()
    if (window.again) console.info(`first: ${count(most)} steps wanted on the way to the door`)
    const canvas = document.querySelector('#view'),
      page = () => [canvas.clientWidth, canvas.clientHeight]
    for (const [w, h] of [page(), ...(window.again ? [] : windows)]) {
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
    if (!ever) return
    for (const [w, h] of windows) {
      Object.assign(canvas.style, { width: `${w}px`, height: `${h}px` })
      for (let i = 0; i < 60; i++) {
        draw()
        await new Promise((done) => setTimeout(done, 16))
      }
    }
    const { drawn, showed } = await window.shown.told()
    list.shows = { drawn, ever, standing: showed }
  }
  const probe = { begin, end: none, frame: none, present: none, unseen: true, door }
  window.renderProbe = probe
  const { world } = await import('/src/app/world.ts')
  const begun = performance.now()
  const draw = await world(document.querySelector('#view'), undefined, undefined, entrance)
  if (list?.shows) await around(draw, list.shows)
  return list
}

/**
 * Adds what shows as one turns round at the gate and takes the first steps, as nobody waits there until the
 * card has made what those need. What shows as one rises is told apart: that is needed next.
 */
async function around(draw, shows) {
  const look = async (views) => {
    for (const view of views)
      // Until all that it needs has come, and a few pictures more, as what hides what is only known by then.
      for (let i = 0, whole = 0; whole < 12 && i < 120; i++) {
        draw(view, performance.now())
        await new Promise((done) => setTimeout(done, 16))
        if (!window.renderProbe.joined.told().missed) whole++
      }
    return (await window.shown.told()).showed
  }
  const turned = (view, ...by) => by.map((yaw) => ({ ...view, yaw: view.yaw + yaw }))
  const steps = viewsAlong(wayThrough(), 8).slice(0, 6)
  shows.standing = await look([
    ...turned(entrance, 0, 45, 90, 135, 180, 225, 270, 315),
    ...steps.flatMap((view) => turned(view, 0, 90, -90)),
  ])
  // Less than 20 m at a time: after a leap the last picture stays for a while.
  shows.soon = await look([10, 25, 40, 55, 70, 85].map((y) => ({ ...steps.at(-1), y, pitch: -25 })))
  shows.drawn = (await window.shown.told()).drawn
  console.info(
    `first: ${shows.standing.length} ways show on the first steps, ${shows.soon.length} once one rises`,
  )
}

// The pages of common laptops, beside the one that tools/makeFirst.mjs opens.
const windows = [
  [1512, 982],
  [1728, 1000],
]
/** Keeps for each step that is there, or for `all`, the most that a view was ever off without it. */
function gather(probe, most, all = false) {
  const { without } = probe.joined.chooser()
  for (const { shape, steps } of probe.joined.store().present())
    for (const s of all ? shape.here.keys() : steps) {
      const { seen, around } = without(shape, s)
      if (seen <= soft && around <= coarse) continue
      keep(most, shape, s, { seen, around })
    }
}
function keep(most, shape, s, { seen, around }) {
  if (!most.has(shape)) most.set(shape, new Map())
  const before = most.get(shape).get(s) ?? { seen: 0, around: 0 }
  most.get(shape).set(s, { seen: Math.max(seen, before.seen), around: Math.max(around, before.around) })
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
  // Nobody has turned round yet as the door opens, so what stands behind them counts a quarter: a third of the
  // list is only for that. It comes in the first second behind the door, that which is off most first.
  const missedBy = ({ shape }, steps) => {
    const by = new Map(steps.map((s) => [s, 0]))
    const pass = (s, much) => {
      if (!(by.get(s) < much)) return
      by.set(s, much)
      for (const u of shape.under[s]) pass(u, much)
    }
    for (const s of steps) {
      const { seen, around } = without(shape, s)
      pass(s, Math.max(seen / soft, around / (4 * coarse)))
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
  const { askedFirst, halvedFirst } = await import('/src/renderer/pictures.ts')
  const steps = held
    .map((one) => [one.shape.source.where?.[0], wanted(one, soft, coarse), one])
    .filter(([where, steps]) => where !== undefined && steps.length)
    .map(([where, steps, one]) => [where, steps, missedBy(one, steps)])
  return { steps, pictures: [...askedFirst].sort(), halved: Object.fromEntries([...halvedFirst].sort()) }
}
