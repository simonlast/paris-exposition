// Opens the fair as for a visitor, goes to the places of the benchmark, and hands over every
// way of drawing that was asked for, those of the first view first. Then it opens photographs,
// which have mirrors, shadows and a light of their own, for a second file.
import { places } from '/tools/proof/views.mjs'
import { entrance } from '/src/flight.ts'
import { lightComes } from '/src/lightPlates.ts'
import { findMatch } from '/src/matches.ts'

// One with traced light, still water, the river, a view from the air, and shops. After the first
// the others add a handful together.
const photographs = ['A45530', 'A46160', 'A45420S', 'A47152S', 'A47920', 'A45553', 'A45557S']

export async function handOver() {
  const none = () => {}
  const probe = { begin: none, end: none, frame: none, present: none, unseen: true }
  window.renderProbe = probe
  const { world } = await import('/src/world.ts')
  const draw = await world(document.querySelector('#view'), undefined, undefined, entrance)
  const { over } = probe
  const many = () => over.makes.told.taken + over.makes.told.late + over.makes.told.unknown
  console.info(`ways: ${many()} at the entrance`)
  const show = async (...of) => {
    // What is only mirrored or shaded comes a picture later.
    for (let i = 0; i < 3; i++) {
      draw(...of)
      await Promise.all([over.idle(), new Promise((done) => setTimeout(done))])
    }
  }
  for (const { view } of places) await show(view, performance.now())
  console.info(`ways: ${many()} on a walk`)
  const walk = over.keep()
  for (const id of photographs) {
    const lens = findMatch(id)
    if (!lens) throw Error(`There is no ${id} any more`)
    const { x, y, z, yaw, pitch } = lens
    const of = [{ x, y, z, yaw, pitch }, 0, lens]
    await show(...of)
    for (let i = 0; i < 100 && lightComes(id); i++) await new Promise((done) => setTimeout(done, 100))
    await show(...of)
  }
  console.info(`ways: ${many()} in all`)
  return JSON.stringify({ walk, all: over.keep() })
}
