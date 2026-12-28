// Opens the fair as for a visitor until its shapes are joined, and tells by where they lie in the
// library those that nothing needs but the meshes whose places `window.outOfSight` names (coveredPage.js).
import { entrance } from '/src/app/flight.ts'
import { boxOf, wordsFor } from './meshBox.js'

export async function handOver() {
  const hidden = new Set(window.outOfSight)
  const none = () => {}
  const joined = await new Promise((done, failed) => {
    window.renderProbe = {
      ...{ begin: none, end: none, frame: none, present: none, unseen: true },
      set joined(all) {
        done(all)
        throw Error('That is enough')
      },
    }
    import('/src/app/world.ts')
      .then(({ world }) => world(document.querySelector('#view'), undefined, undefined, entrance))
      .catch(failed)
  })
  const [unseen, seen] = [new Set(), new Set()]
  for (const { items } of joined.groups)
    for (const { mesh, whole, carried, refill } of items) {
      const where = whole.ready?.source.where
      if (!where) continue
      const box = boxOf(mesh)
      // What moves may come into view.
      const waits = box && !carried && !refill && hidden.has(wordsFor(box))
      ;(waits ? unseen : seen).add(where[0])
    }
  return {
    unseen: [...unseen].filter((start) => !seen.has(start)),
    of: new Set([...unseen, ...seen]).size,
  }
}
