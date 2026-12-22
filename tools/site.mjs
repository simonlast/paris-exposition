import { execFileSync } from 'node:child_process'

// Use the explicit file path so that a cached directory entry cannot replace
// the document or any bookmarks copied from it. Only visit after deployment.
export const revision = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], {
  encoding: 'utf8',
}).trim()
export const publishedSite = 'https://simonlast.org/paris-exposition/index.html?v=' + revision

// A data file of the scene: its name in public/, and whether the address
// changes with its contents. See contents() in vite.config.mjs.
export function sceneFile(address, site) {
  const { origin, pathname, search } = new URL(address)
  const root = new URL('.', site)
  if (origin !== root.origin || !pathname.startsWith(root.pathname)) return
  const name = pathname.slice(root.pathname.length)
  // Vite names its own output by contents. No code depends on the photographs.
  if (!name.includes('/') || /^(assets|photos)\//.test(name)) return
  return { name, marked: /^\?[0-9a-f]{10}$/.test(search) }
}
