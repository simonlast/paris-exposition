// Opens the fair as for a visitor and tells which steps of which shapes the first view took, once
// nothing was missing any more. A shape is told by where it lies in the library.
import { entrance } from '/src/flight.ts'

export async function handOver() {
  const none = () => {}
  const probe = { begin: none, end: none, frame: none, present: none, unseen: true }
  window.renderProbe = probe
  const { world } = await import('/src/world.ts')
  const draw = await world(document.querySelector('#view'), undefined, undefined, entrance)
  const { joined, over } = probe
  const store = joined.store()
  const told = () => joined.told()
  console.info(`first: after opening ${Math.round(store.sent / 1e6)} MB on the card`)
  // The last fine steps come once the page is open. They are part of the view all the same.
  for (let i = 0, rest = 0; i < 400 && rest < 8; i++) {
    draw(entrance, performance.now())
    await Promise.all([over.idle(), new Promise((done) => setTimeout(done, 8))])
    const { missed, rough } = told()
    rest = missed || store.waits() ? 0 : rest + 1
    if (i % 20 === 0) console.info(`first: picture ${i}, ${missed} missed, ${rough} rough`)
  }
  const { missed, rough, seen, strain } = told()
  console.info(
    `first: ${Math.round(store.sent / 1e6)} MB, ${missed} missed, ${rough} rough of ${seen}, strain ${strain}`,
  )
  return store
    .held()
    .filter(({ shape, steps }) => shape.source.where && steps.length)
    .map(({ shape, steps }) => ({ where: shape.source.where, steps }))
}
