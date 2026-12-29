// Makes the programs that stand in for several while the card of a new visitor makes those
// (src/marquetry/stands.ts), when the site is built. It takes the finished texts of all that the
// door would wait for (door.mjs), lays those beside each other that are alike (together/), and
// then sees which ways of drawing the gate needs with them. Nothing is drawn for either.
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { doorOf } from './door.mjs'
import { digest, firstNeeds, folder, root, standers } from './library.mjs'
import { together } from './together/index.mjs'
import { visit } from './visit.mjs'

process.env.MARQUETRY = '1'
process.env.WITHOUT_WAYS = '1'
const begun = Date.now()
const say = (text) => console.log(`${((Date.now() - begun) / 1000).toFixed(0)} s: ${text}`)
const pretend = readFileSync(join(root, 'tools/pretend.js'), 'utf8')
const open = async (before = '') =>
  JSON.parse(
    await visit({
      ...{ module: '/tools/standsPage.js', call: 'handOver', word: 'stands', say },
      before: before + pretend,
    }),
  )

const list = join(folder, 'shade/made.json')
const made = JSON.parse(readFileSync(list))
const kept = JSON.parse(readFileSync(join(folder, 'shade', made.shaders)))
const { ways, door } = doorOf(kept.ahead, firstNeeds('behind'))
const pairOf = ({ vertex, fragment }) => vertex.module + ',' + fragment?.module
const waited = new Set(ways.slice(0, door).map(pairOf))
const { texts } = await open()
const stands = together(texts.filter(({ named }) => waited.has(named)))
say(
  `${stands.length} programs stand in for ${stands.reduce((sum, s) => sum + Object.keys(s.for).length, 0)}`,
)
const stood = JSON.stringify(await open(`window.standsBy = ${JSON.stringify(stands)};`))
const file = `stands-${digest(stood).slice(0, 12)}.json`
for (const old of readdirSync(join(folder, 'shade')))
  if (old.startsWith('stands-')) rmSync(join(folder, 'shade', old))
writeFileSync(join(folder, 'shade', file), stood)
writeFileSync(list, JSON.stringify({ ...made, stands: file, standsBy: standers() }))
process.exit()
