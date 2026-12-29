// Opens the fair at the gate, once with each program as it is, and once with those that stand in
// for several (`window.standsBy`, makeStands.mjs), and hands over what was drawn with and as what.
import { entrance } from '/src/app/flight.ts'

export async function handOver() {
  const none = () => {}
  const { standsBy } = window
  const probe = { begin: none, end: none, frame: none, present: none, unseen: true }
  window.renderProbe = { ...probe, ...(standsBy && { stands: 'always', standsBy }) }
  const { world } = await import('/src/app/world.ts')
  const draw = await world(document.querySelector('#view'), undefined, undefined, entrance)
  const { over } = window.renderProbe
  // What is only mirrored or shaded comes a picture later.
  for (let i = 0; i < 4; i++) {
    draw(entrance, performance.now())
    await Promise.all([over.idle(), new Promise((done) => setTimeout(done))])
  }
  const kept = over.keep()
  return JSON.stringify(standsBy ? kept : { ahead: kept.ahead, texts: over.written() })
}
