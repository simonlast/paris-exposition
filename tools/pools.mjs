// Hands the page the pictures of what stands round each pool (src/renderer/poolFiles.ts), as
// tools/makePools.mjs left them in tools/pools. A pool without one is drawn while one comes near.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { root } from './library.mjs'

export const kept = join(root, 'tools/pools')
export const list = join(kept, 'pools.json')
/** The pools that have both pictures. */
export const poolsKept = () =>
  existsSync(list)
    ? JSON.parse(readFileSync(list, 'utf8')).filter(({ name }) =>
        ['sight', 'far'].every((one) => existsSync(join(kept, `${name}-${one}.webp`))),
      )
    : []

export function pools() {
  const name = 'virtual:pools'
  return {
    name: 'pools',
    resolveId: (id) => (id === name ? '\0' + name : undefined),
    load(id) {
      if (id !== '\0' + name) return
      const all = poolsKept()
      const from = (pool, one) => JSON.stringify(join(kept, `${pool}-${one}.webp?url&no-inline`))
      return `${all.map(({ name }, i) => `import s${i} from ${from(name, 'sight')}\nimport f${i} from ${from(name, 'far')}`).join('\n')}
export default [${all.map(({ seat, light }, i) => `{ seat: ${JSON.stringify(seat)}, light: ${JSON.stringify(light)}, sight: s${i}, far: f${i} }`)}]`
    },
  }
}
