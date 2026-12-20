import { execFileSync } from 'node:child_process'

// Use the explicit file path so that a cached directory entry cannot replace
// the document or any bookmarks copied from it. Only visit after deployment.
export const revision = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], {
  encoding: 'utf8',
}).trim()
export const publishedSite = 'https://simonlast.org/paris-exposition/index.html?v=' + revision
