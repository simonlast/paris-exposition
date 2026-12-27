// Writes the test-piece tables of the expert areas in docs/crafts/ from their lists,
// and checks that each area can be trusted. See docs/crafts/README.md.
import { readFile, writeFile, readdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'

const check = process.argv.includes('--check')
const root = new URL('../', import.meta.url)
const read = (path) => readFile(new URL(path, root), 'utf8')
const sections = ['Best method', 'Test pieces', 'What Simon said', 'Tried and dropped', 'Next']
const results = ['best', 'beaten', 'waiting']
const measures = ['shape', 'detail', 'crisp']
// Smaller changes than this are within the noise of lining two pictures up.
const slip = 0.03
const faults = []

const sources = new Map(JSON.parse(await read('public/data/sources.json')).map((s) => [s.id, s]))
const areas = (await readdir(new URL('docs/crafts/', root))).filter((f) => f.endsWith('.json'))

for (const file of areas) {
  const name = file.slice(0, -5)
  const area = JSON.parse(await read(`docs/crafts/${file}`))
  const page = await read(`docs/crafts/${name}.md`)
  const fault = (text) => faults.push(`${name}: ${text}`)
  for (const s of sections) if (!page.includes(`\n## ${s}\n`)) fault(`the page has no "${s}" section`)
  if (!area.pieces.length) fault('has no test pieces')

  for (const p of area.pieces) {
    const source = sources.get(p.photo)
    if (!source) fault(`${p.id}: photograph ${p.photo} is not in the source catalogue`)
    else if (!source.image)
      fault(`${p.id}: ${p.photo} may only be linked, so it cannot be a test photograph`)
    if (!existsSync(new URL(`docs/crafts/pictures/${p.id}/photo.jpg`, root)))
      fault(`${p.id}: photo.jpg is missing`)
    const best = p.versions.filter((v) => v.result === 'best')
    if (best.length !== 1)
      fault(`${p.id}: ${best.length} versions are marked best, and there must be one`)
    for (const v of p.versions) {
      const at = `${p.id} version ${v.n}`
      if (!results.includes(v.result)) fault(`${at}: result must be ${results.join(', ')}`)
      if (!existsSync(new URL(`docs/crafts/pictures/${p.id}/${v.n}.jpg`, root)))
        fault(`${at}: its picture is missing`)
      if (v.result !== 'waiting' && !v.why) fault(`${at}: say why it is ${v.result}`)
    }
    // A new best may lose ground on one measure, but never silently.
    if (area.measured && best.length === 1) {
      const before = p.versions.filter((v) => v.n < best[0].n && v.result === 'beaten')
      for (const m of measures) {
        const top = Math.max(0, ...before.map((v) => v[m]))
        if (best[0][m] < top - slip && !best[0].lost?.includes(m))
          fault(
            `${p.id} version ${best[0].n}: ${m} fell from ${top} to ${best[0][m]}. Fix it, or list it in "lost"`,
          )
      }
    }
  }

  const table = area.pieces.map((p) => draw(p, area.measured)).join('\n\n')
  const [open, close] = ['<!-- pieces -->', '<!-- /pieces -->']
  const [a, b] = [page.indexOf(open), page.indexOf(close)]
  if (a < 0 || b < a) {
    fault(`the page has no ${open} … ${close} block`)
    continue
  }
  const next = `${page.slice(0, a + open.length)}\n\n${table}\n\n${page.slice(b)}`
  if (next === page) continue
  if (check) fault('its table is out of date. Run npm run bake -- crafts')
  else await writeFile(new URL(`docs/crafts/${name}.md`, root), next)
}

function draw(p, measured) {
  const s = sources.get(p.photo)
  const cell = (n, alt) => `![${alt}](pictures/${p.id}/${n}.jpg)`
  const shown = [...p.versions].reverse()
  const head = ['Photograph', ...shown.map((v) => `${v.n} · ${v.result}`)]
  const row = (cells) => `| ${cells.join(' | ')} |`
  const lines = [
    `### ${p.name}`,
    '',
    row(head),
    row(head.map(() => '---')),
    row([
      cell('photo', `${p.name}, photograph`),
      ...shown.map((v) => cell(v.n, `${p.name}, version ${v.n}`)),
    ]),
    '',
  ]
  for (const v of shown) {
    const lost = v.lost?.length ? ` Lost: ${v.lost.join(', ')}.` : ''
    const numbers = measured ? ` Shape ${v.shape}, detail ${v.detail}, crisp ${v.crisp}.${lost}` : ''
    lines.push(`- **${v.n}, ${v.date}.** ${v.method}.${numbers} ${v.why}`.trimEnd())
  }
  if (s)
    lines.push(
      '',
      `Photograph: ${[s.maker, s.archive].filter(Boolean).join(', ')}, [${s.id}](${s.link}), ${s.licence}.`,
    )
  return lines.join('\n')
}

if (faults.length) {
  console.error(faults.join('\n'))
  process.exit(1)
}
console.log(`${areas.length} expert areas ${check ? 'checked' : 'written'}`)
