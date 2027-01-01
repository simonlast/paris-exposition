// Opens the fair as for a visitor, goes to the places of the benchmark, and hands over every
// way of drawing that was asked for, those of the first view first. Then it stands still by the
// water, walks through the whole fair and turns round now and then, as a way that is first needed
// somewhere on a walk holds up a picture for up to 0.6 s. Then it opens photographs, which have more mirrors at
// once, for a second file.
import { places } from '/tools/proof/views.mjs'
import { viewsAlong, wayThrough } from '/tools/proof/roam.mjs'
import { entrance } from '/src/app/flight.ts'
import { walkingEye } from '/src/world/model.ts'
import { findMatch } from '/src/archive/matches.ts'

// One with still water, the river, a view from the air, and shops. After the first
// the others add a handful together.
const photographs = ['A45530', 'A46160', 'A45420S', 'A47152S', 'A47920', 'A45553', 'A45557S']

// Water draws a true mirror for whoever stands still by it for a moment. The first is a pool on
// the esplanade, the second one of the Cours.
const water = [
  [0.4, 257.6, 180, 3],
  [118.2, -128.8, 0, -10],
]
// Seen from inside or from close by only, and off the way through the fair: the hall of stained
// glass, and a surface that mirrors what stands opposite.
const inside = [
  [104.4, 45.4, 75, -15],
  [-3.3, -37, -198, 3],
]
const viewOf = ([x, z, yaw, pitch]) => ({ x, z, y: walkingEye, yaw, pitch })
// Long enough for the mirrors of the pools in view, which are drawn a part at a time.
const stands = 80

export async function handOver() {
  const none = () => {}
  // Nothing is drawn here, so the card counts no triangles, and no finish would seem to have enough of them.
  const probe = { begin: none, end: none, frame: none, present: none, unseen: true, worthCorners: 0 }
  window.renderProbe = probe
  const { world } = await import('/src/app/world.ts')
  const draw = await world(document.querySelector('#view'), undefined, undefined, entrance)
  const { over } = probe
  const many = () => over.makes.told.taken + over.makes.told.late + over.makes.told.unknown
  console.info(`ways: ${many()} at the entrance`)
  const drawn = () => Promise.all([over.idle(), new Promise((done) => setTimeout(done))])
  const show = async (...of) => {
    // What is only mirrored or shaded comes a picture later.
    for (let i = 0; i < 3; i++) {
      draw(...of)
      await drawn()
    }
  }
  for (const { view } of places) await show(view, performance.now())
  console.info(`ways: ${many()} at the places`)
  const once = async (view) => {
    draw(view, performance.now())
    await drawn()
  }
  const turnRound = async (view) => {
    for (let turn = 60; turn < 360; turn += 60) await once({ ...view, yaw: view.yaw + turn })
  }
  // These are needed soonest, so the card makes them first of all that the door doesn't wait for.
  for (const at of water) for (let i = 0; i < stands; i++) await once(viewOf(at))
  console.info(`ways: ${many()} by the water`)
  for (const view of inside.map(viewOf)) {
    await show(view, performance.now())
    await turnRound(view)
  }
  console.info(`ways: ${many()} inside`)
  // One picture every twelve metres, and every 120 the rest of a full turn.
  for (const [i, view] of viewsAlong(wayThrough(), 12).entries()) {
    await once(view)
    if (i % 10 === 0) await turnRound(view)
  }
  console.info(`ways: ${many()} on a walk through the fair`)
  // All that anybody may see on their way is in the first file. The second is only asked for once the ways of
  // the first are made, and whoever leapt before that waited half a second for the leaves of a crown.
  const walk = over.keep()
  for (const id of photographs) {
    const lens = findMatch(id)
    if (!lens) throw Error(`There is no ${id} any more`)
    const { x, y, z, yaw, pitch } = lens
    const of = [{ x, y, z, yaw, pitch }, 0, lens]
    await show(...of)
  }
  console.info(`ways: ${many()} in all`)
  const [small, asked] = await over.writeSmall()
  console.info(
    `ways: ${small} of ${asked} that may have one with a finish for small triangles, ${over.makes.told.extra} to be made ahead`,
  )
  // They would be made while somebody moves then, and nothing else would tell.
  const { calm } = await import('/src/renderer/calm.ts')
  if (calm?.small !== 0 && !over.makes.told.extra) throw Error('No finish for small triangles is to be made ahead')
  // One that nobody can translate keeps its dots, which would only show in the time a picture takes.
  for (const text of over.wrong) if (text.includes('at the corners')) console.info('ways: ' + text)
  return JSON.stringify({ walk, all: over.keep(true) })
}
