// Run the unit tests.
//   npm test                 all but the slow ones
//   npm test -- britain      those whose name, or what they import, has "britain" in it
//   npm run test:slow        only the slow ones, also with a word
//   npm test -- --all        every one, as a pull request does. --shard=1/2 takes half
import { spawnSync } from 'node:child_process'
import { readFileSync, readdirSync } from 'node:fs'
import { basename } from 'node:path'

// Over about 15 s each in a container with four processors.
export const slow = [
  'workshop',
  'workshopParts',
  'pomoneGlazing',
  'solid',
  'steady',
  'plantFaces',
  'nearLeaves',
  'closedShops',
  'finePlants',
  'flight',
  'mooredBoats',
  'lawns',
  'signsRest',
  'acropole',
  'batik',
  'openings',
]
export const files = readdirSync('tests', { recursive: true })
  .filter((f) => f.endsWith('.test.mjs'))
  .map((f) => 'tests/' + f)
  .sort()

if (process.argv[1]?.endsWith('/tools/test.mjs')) {
  const args = process.argv.slice(2)
  const flags = args.filter((a) => a.startsWith('--'))
  const words = args.filter((a) => !a.startsWith('--')).map((a) => a.toLowerCase())
  const isSlow = (f) => slow.includes(basename(f, '.test.mjs'))
  const wanted = (f) => {
    if (!flags.includes('--all') && isSlow(f) !== flags.includes('--slow')) return false
    if (!words.length) return true
    const imports = readFileSync(f, 'utf8').match(/from '[^']+'|import\('[^']+'\)/g) ?? []
    const text = [f, ...imports].join('\n').toLowerCase()
    return words.some((w) => text.includes(w))
  }
  const chosen = files.filter(wanted)
  if (!chosen.length) {
    console.error('No test fits ' + (words.join(' ') || 'that'))
    process.exit(1)
  }
  const shard = flags.find((f) => f.startsWith('--shard='))?.replace('--shard', '--test-shard')
  const left = files.filter((f) => isSlow(f) && !chosen.includes(f)).length
  if (left && !flags.includes('--slow')) console.log(`Leaves out ${left} slow files: npm run test:slow`)
  const { status } = spawnSync('node', ['--test', ...(shard ? [shard] : []), ...chosen], {
    stdio: 'inherit',
  })
  process.exit(status ?? 1)
}
