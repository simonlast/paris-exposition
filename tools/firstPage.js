// Opens the fair as for a visitor and tells which steps of which shapes were there when the
// curtain could rise. A shape is told by where it lies in the library.
import { entrance } from '/src/flight.ts'

export async function handOver() {
  const none = () => {}
  const probe = { begin: none, end: none, frame: none, present: none, unseen: true }
  window.renderProbe = probe
  const { world } = await import('/src/world.ts')
  const begun = performance.now()
  await world(document.querySelector('#view'), undefined, undefined, entrance)
  const store = probe.joined.store(),
    { missed, rough, seen, strain } = probe.joined.told()
  const held = store.present()
  console.info(
    `first: ${Math.round(store.sent / 1e6)} MB on the card after ${Math.round((performance.now() - begun) / 1000)} s, ${missed} missed, ${rough} rough of ${seen}, strain ${strain}`,
  )
  return held
    .filter(({ shape, steps }) => shape.source.where && steps.length)
    .map(({ shape, steps }) => [shape.source.where[0], steps])
}
