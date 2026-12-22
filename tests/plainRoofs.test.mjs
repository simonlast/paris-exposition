import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'vite'

// A stand-in roof over a finished pavilion floats above it as a loose slab.
test('no modelled pavilion keeps its stand-in roof', async () => {
  const server = await createServer({
    logLevel: 'error',
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  })
  try {
    const { plain } = await server.ssrLoadModule('/src/backdrop/plainRoofs.ts')
    const { onEsplanade } = await server.ssrLoadModule('/src/south/index.ts')
    const { fittedCours } = await server.ssrLoadModule('/src/cours/plan.ts')
    const { places } = await server.ssrLoadModule('/src/model.ts')
    const roofed = places.filter(plain)
    assert.ok(roofed.length > 10)
    const own = (p) => onEsplanade(p) || fittedCours(p)
    assert.deepEqual(
      roofed.filter(own).map((p) => p.ref + ' ' + p.name),
      [],
    )
  } finally {
    await server.close()
  }
})
