// Opens the fair as for a visitor, goes to the places of the benchmark, and hands over every
// way of drawing that was asked for, those of the first view first.
import { places } from '/tools/proof/views.mjs'
import { entrance } from '/src/flight.ts'

export async function handOver() {
  const none = () => {}
  const probe = { begin: none, end: none, frame: none, present: none, unseen: true }
  window.renderProbe = probe
  const { world } = await import('/src/world.ts')
  const draw = await world(document.querySelector('#view'), undefined, undefined, entrance)
  const { over } = probe
  const many = () => over.makes.told.taken + over.makes.told.late + over.makes.told.unknown
  console.info(`ways: ${many()} at the entrance`)
  for (const { view } of places) {
    // What is only mirrored or shaded comes a picture later.
    for (let i = 0; i < 3; i++) {
      draw(view, performance.now())
      await Promise.all([over.idle(), new Promise((done) => setTimeout(done))])
    }
  }
  console.info(`ways: ${many()} in all`)
  return JSON.stringify(over.keep())
}
