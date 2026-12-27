// Hands the page the view all round from the entrance (src/loading/outlook.ts), as tools/makeOutlook.mjs
// left it in tools/outlook. Without those pictures the poster hangs until the scene is there.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { root } from './library.mjs'

export const kept = join(root, 'tools/outlook')
export const names = ['ahead', 'right', 'behind', 'left', 'up', 'down', 'small']

export function outlook() {
  const name = 'virtual:outlook'
  return {
    name: 'outlook',
    resolveId: (id) => (id === name ? '\0' + name : undefined),
    load(id) {
      if (id !== '\0' + name) return
      const files = names.map((one) => join(kept, one + '.webp'))
      if (!files.every((file) => existsSync(file)))
        return `export const faces = [], small = '', way = undefined`
      // The places of the way, the first of them the entrance itself, whose pictures are above.
      const told = join(kept, 'way.json')
      const [first, ...steps] = existsSync(told) ? JSON.parse(readFileSync(told)) : []
      if (first) files.push(...[first, ...steps].map((_, i) => join(kept, `far-${i}.webp`)))
      const sights = files.length
      files.push(...steps.map((_, i) => join(kept, `sight-${i + 1}.webp`)))
      const step = (place, i) => `{ ...${JSON.stringify(place)}, sight: u${sights + i}, far: u${8 + i} }`
      return `${files.map((file, i) => `import u${i} from ${JSON.stringify(file + '?url&no-inline')}`).join('\n')}
export const faces = [u0, u1, u2, u3, u4, u5], small = u6
export const way = ${first ? `{ ...${JSON.stringify(first)}, far: u7, steps: [${steps.map(step)}] }` : 'undefined'}`
    },
  }
}
