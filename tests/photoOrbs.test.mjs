// Every photograph can be found by a visitor standing a few steps from it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import * as T from 'three'

// Just enough of a page for the markers to be placed without a browser.
const buttons = []
function element(tag) {
  const e = {
    hidden: false,
    dataset: {},
    style: { setProperty() {} },
    classList: { toggle() {}, add() {}, remove() {}, contains: () => false },
    setAttribute() {},
    append() {},
    prepend() {},
  }
  if (tag === 'button') buttons.push(e)
  return e
}

test('Each photo orb shows from beside its camera position', { timeout: 60000 }, async () => {
  globalThis.document = { createElement: element, querySelector: () => element(), body: element() }
  // Without fades an orb is hidden at once.
  globalThis.matchMedia = () => ({ matches: true })
  globalThis.Image = function () {
    return element()
  }
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    logLevel: 'error',
  })
  try {
    const { photoOrbs } = await server.ssrLoadModule('/src/archive/photoOrbs.ts')
    const { comparisonViews } = await server.ssrLoadModule('/src/archive/matches.ts')
    const { flightFloor, groundHeight, rad, walkable } =
      await server.ssrLoadModule('/src/world/model.ts')
    const { inFair } = await server.ssrLoadModule('/src/world/fair.ts')
    for (const [width, height, fov] of [
      [1270, 800, 55],
      [393, 852, 70],
    ]) {
      Object.assign(globalThis, { innerWidth: width, innerHeight: height })
      const camera = new T.PerspectiveCamera(fov, width / height, 0.12, 2500)
      const place = photoOrbs(() => {})
      const orbs = new Map(buttons.splice(0).map((b) => [b.dataset.photo, b]))
      const lost = comparisonViews.filter((m) => {
        if (m.orb === false) {
          assert.ok(!orbs.has(m.id), m.id + ' stays out of the scene')
          return false
        }
        const y = m.flight ? Math.max(m.eye, flightFloor(m.x, m.z)) : 1.62
        // A camera that solves to just inside a house front is seen from the street.
        const away = inFair(m.x, m.z) ? 2.5 : 8
        const back = (yaw) => [m.x - Math.sin(yaw * rad) * away, m.z + Math.cos(yaw * rad) * away]
        // Indoors a wall can stand between the photograph and one of these spots. In Gréber's
        // garden (A47177) the free walk lies askew between the planters.
        return ![0, 180, 90, -90, 45, 135, -135, -45].some((yaw) => {
          const [x, z] = back(yaw)
          if (m.flight ? y < flightFloor(x, z) : !walkable(x, z)) return false
          camera.position.set(x, groundHeight(x, z) + y, z)
          camera.rotation.set(0, -yaw * rad, 0)
          camera.updateMatrixWorld(true)
          place(camera, m.flight ? 'air' : 'foot')
          const orb = orbs.get(m.id)
          // Some wait beside the picture, ready to come in.
          const [px, py] = (orb.style.transform ?? '').match(/-?\d+(?=px)/g)?.map((v) => +v + 22) ?? []
          return !orb.hidden && px > 0 && px < width && py > 0 && py < height
        })
      })
      assert.deepEqual(
        lost.map((m) => m.id),
        [],
        width + ' px wide',
      )
      // From above none lies over the ground, where a click flies down. None shows while one rises or flies.
      camera.position.set(1.3, groundHeight(1.3, 94) + 30, 94)
      camera.rotation.set(-20 * rad, 0, 0)
      camera.updateMatrixWorld(true)
      const shown = (footing) => {
        place(camera, footing)
        return [...orbs.values()].filter((o) => !o.hidden).length
      }
      assert.ok(shown('foot') > 3)
      assert.equal(shown('air'), 0)
      shown('foot')
      assert.equal(shown('moving'), 0)
    }
  } finally {
    await server.close()
    delete globalThis.document
    delete globalThis.Image
    delete globalThis.matchMedia
  }
})
