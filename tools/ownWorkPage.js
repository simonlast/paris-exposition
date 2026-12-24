// Walks a stretch of the fair for ownWork.mjs. The page's work is timed there, not the card's.
import { places } from '/tools/proof/views.mjs'
import { wayThrough, viewsAlong } from '/tools/proof/roam.mjs'
import { entrance } from '/src/flight.ts'

const none = () => {}
const probe = { begin: none, end: none, frame: none, present: none, unseen: true }

/** Opens the fair, and gives a function that walks from so many metres before the end. */
export async function ready(metres, each, asks = 0) {
  Object.assign(probe, window.renderProbe)
  window.renderProbe = probe
  const { world } = await import('/src/world.ts')
  const draw = await world(document.querySelector('#view'), undefined, undefined, entrance)
  const { over } = probe
  // The pretend card misses nothing. So steps are asked for by chance, as many as `asks` says.
  const store = probe.joined.store()
  const steps = store
    .present()
    .map(({ shape }) => shape)
    .filter((shape) => shape.here.length)
  let seed = 7
  const chance = (n) => (seed = (seed * 16807) % 2147483647) % n
  const want = (many) => {
    for (let i = 0; i < many; i++) {
      const shape = steps[chance(steps.length)]
      store.ask(shape, chance(shape.here.length), 1.5 + chance(100) / 100)
    }
  }
  // A store that is full has to let something go for all that comes.
  for (let i = 0; asks && i < 600 && !store.full(); i++) {
    want(1500)
    store.load(64e6)
    await new Promise((done) => setTimeout(done, 10))
  }
  console.info(`store: ${(store.used / 1e6).toFixed(0)} MB`)
  const step = async (view) => {
    want(asks)
    const begun = performance.now()
    draw(view, begun)
    const ms = performance.now() - begun
    await Promise.all([over.idle(), new Promise((done) => setTimeout(done))])
    return ms
  }
  for (const { view } of places) for (let i = 0; i < 3; i++) await step(view)
  const views = viewsAlong(wayThrough(), each)
  const from = Math.max(300, views.length - Math.round(metres / each))
  // What comes in the first pictures of a new place is no walk yet.
  for (const view of views.slice(from - 300, from)) await step(view)
  window.walk = async (many) => {
    const all = []
    const sentBefore = store.sent
    for (const view of views.slice(from, from + many)) all.push(await step(view))
    const { made, again } = over.stock ?? {}
    const sent = (store.sent - sentBefore) / 1e6 / many
    all.sort((a, b) => a - b)
    return {
      mean: all.reduce((a, b) => a + b, 0) / all.length,
      middle: all[all.length >> 1],
      late: all[Math.floor(all.length * 0.95)],
      sent,
      made,
      again,
    }
  }
}
