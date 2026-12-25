// Says in under a second whether a branch changes shapes that cast sky light, so that whoever
// joins it knows that src/baked/shelter.bin has to be made again. It follows the imports of the
// sky light bake and names the changed files among them. It never fails.
//   node tools/shapesTouched.mjs [branch or commit, or else the working copy]
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, normalize } from 'node:path'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const seen = new Set()
const follow = (file) => {
  if (seen.has(file) || !existsSync(file)) return
  seen.add(file)
  if (!/\.[jt]s$/.test(file)) return
  const text = readFileSync(file, 'utf8')
  for (const [, from] of text.matchAll(/(?:from|import)\s*\(?\s*['"]([./][^'"?]+)/g)) {
    const path = from.startsWith('/') ? from.slice(1) : normalize(join(dirname(file), from))
    follow(
      [path, path + '.ts', path + '.js', path + '/index.ts'].find(
        (p) => /\.\w+$/.test(p) && existsSync(p),
      ) ?? path,
    )
  }
}
follow('tools/integrateSky.js')
try {
  const head = process.argv[2]
  const base = git('merge-base', 'origin/main', head ?? 'HEAD')
  const changed = git('diff', '--name-only', base, ...(head ? [head] : [])).split('\n')
  const shapes = changed.filter(
    (file) => seen.has(file) && !/survey|light|bounce|mineral|fonts?\.|\.bin$/i.test(file),
  )
  if (shapes.length)
    console.log(
      `This branch may change shapes that cast sky light, so the join has to remake src/baked/shelter.bin:\n` +
        shapes.map((file) => '  ' + file).join('\n'),
    )
  else console.log('No shape that casts sky light has changed')
} catch {
  console.log('Could not compare with origin/main, so nothing is known about the sky light')
}
