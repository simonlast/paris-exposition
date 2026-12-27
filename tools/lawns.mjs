// Reads off the finished scene where visitors can walk on grass, and what stands in
// their way elsewhere. Run it after a lawn, a bed or a building has moved:
// node tools/lawns.mjs. Writes src/baked/lawns.json, which src/ground/lawnGround.ts unpacks, and
// src/baked/solids.json for src/world/solidGround.ts. About five minutes.
// The join does the same at its geometry check.
import { writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { assemble } from './assemble.mjs'
import { bakeLawns, cell, place } from './lawnMap.mjs'
import { bakeSolids } from './solidMap.mjs'

const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  logLevel: 'error',
})
try {
  const mod = (name) => server.ssrLoadModule('/src/' + name + '.ts')
  const { scene, beds } = await assemble(mod)
  const solid = await bakeSolids(scene, beds, mod)
  const map = await bakeLawns(scene, beds, mod, solid.map)
  await writeFile(new URL('../src/baked/lawns.json', import.meta.url), map.text)
  await writeFile(new URL('../src/baked/solids.json', import.meta.url), solid.text)
  const area = (n) => Math.round(n * cell * cell) + ' m²'
  const open = [...map.lawn.keys()].filter((k) => !map.shut.has(k)).length
  console.log(
    `${area(map.lawn.size)} of lawn, ${area(open)} to walk on, ${area(map.lost.length)} shut in`,
  )
  console.log(`${area(solid.map.size)} closed beside solid things`)
  console.log(`${area(solid.heights.size)} of floor higher or lower than the rules know`)
  // Shut in between beds or walls. Mend the big ones where they are planted.
  const pockets = new Map()
  for (const k of map.lost) {
    const at = place(k)
      .map((v) => Math.round((v * cell) / 5) * 5)
      .join()
    pockets.set(at, (pockets.get(at) ?? 0) + 1)
  }
  for (const [at, n] of pockets) if (n * cell * cell > 3) console.log('  shut in near', at, area(n))
} finally {
  await server.close()
}
process.exit()
