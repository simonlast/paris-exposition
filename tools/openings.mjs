// Adds the opening times that GitHub measured for each release to
// docs/opening-times.md: node tools/openings.mjs
// Needs the `gh` command. Rows that are there already stay.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const repo = 'repos/simonlast/paris-exposition/actions'
const gh = (path, ...more) =>
  execFileSync('gh', ['api', path, ...more], {
    encoding: 'utf8',
    maxBuffer: 1e9,
    stdio: ['ignore', 'pipe', 'ignore'],
  })
const page = 'docs/opening-times.md'
const lines = readFileSync(page, 'utf8').trimEnd().split('\n')
const { workflow_runs } = JSON.parse(
  gh(`${repo}/workflows/opening.yml/runs?branch=main&status=success&per_page=50`),
)
let added = 0
for (const run of workflow_runs.reverse()) {
  const commit = run.head_sha.slice(0, 8)
  if (lines.some((line) => line.startsWith(`| ${commit} `))) continue
  const [job] = JSON.parse(gh(`${repo}/runs/${run.id}/jobs`)).jobs
  let found
  try {
    found = /OPENING (\{.*\})/.exec(gh(`${repo}/jobs/${job.id}/logs`))
  } catch {
    // GitHub throws old logs away.
  }
  if (!found) continue
  const { machine, visits } = JSON.parse(found[1])
  const [first, ...later] = visits
  const cell = (key) => `${first[key]} | ${later.map((v) => v[key]).join(', ')}`
  lines.push(
    `| ${commit} | ${run.created_at.slice(0, 16).replace('T', ' ')} | ${cell('enter')} | ${cell('still')} | ${first.MB} | ${machine} |`,
  )
  added++
}
writeFileSync(page, lines.join('\n') + '\n')
console.log(`${added} added to ${page}`)
