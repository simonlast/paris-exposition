// Hands the page the view all round from the entrance (src/outlook.ts), as tools/makeOutlook.mjs
// left it in tools/outlook. Without those pictures the poster hangs until the scene is there.
import { existsSync } from 'node:fs'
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
      if (!files.every((file) => existsSync(file))) return `export const faces = [], small = ''`
      return `${files.map((file, i) => `import u${i} from ${JSON.stringify(file + '?url&no-inline')}`).join('\n')}
export const faces = [u0, u1, u2, u3, u4, u5], small = u6`
    },
  }
}
