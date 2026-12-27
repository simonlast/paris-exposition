// Prints the cameras of the named photos, and where the sun stood at each hour of
// their day, for hours.py. node tools/light/cameras.mjs '[["A45607S",182]]' '[7,8]'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'

const [jobs, hours] = process.argv.slice(2).map((a) => JSON.parse(a))
const server = await createServer({
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  cacheDir: join(tmpdir(), 'cameras'),
  appType: 'custom',
})
const { comparisonViews } = await server.ssrLoadModule('/src/archive/matches.ts')
const { eyeLevel } = await server.ssrLoadModule('/src/world/model.ts')
const { sunAt } = await server.ssrLoadModule('/src/renderer/sky.ts')
const views = jobs.map(([id, day]) => {
  const view = comparisonViews.find((v) => v.id === id)
  if (!view) throw new Error('No photo ' + id)
  const suns = hours.map((hour) => sunAt(day, hour, 48.863646, 2.313536, 4).toArray())
  return { ...view, height: eyeLevel(view), suns }
})
console.log(JSON.stringify(views))
await server.close()
