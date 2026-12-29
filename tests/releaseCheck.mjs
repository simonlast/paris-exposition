// Whether the release check says no to a page with a fault, and yes to one without:
//   npm run test:release-check [-- stuck black]
// The page is a small one with the parts of ours that the check touches. Takes about two minutes.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'

const page = readFileSync(join(import.meta.dirname, 'releaseCheck/index.html'))
const server = createServer((_, to) => to.setHeader('content-type', 'text/html').end(page))
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const address = `http://127.0.0.1:${server.address().port}/`
const cases = {
  none: [0, /^YES$/m],
  refused: [1, /Destroyed texture/],
  stopped: [1, /the page says: The graphics card stopped twice/],
  again: [1, /started again by itself/],
  stuck: [1, /can't walk/],
  black: [1, /black or empty/],
  late: [1, /the door opens after/],
  slow: [1, /pictures a second, live/],
}
const run = (fault) =>
  new Promise((done) => {
    const flags = ['--patience=0.1', '--size=600x400', '--ratio=1', `--out=.test/release-check/${fault}`]
    const only = `--only=${fault === 'slow' ? 'pace' : fault === 'none' ? 'visits,pace' : 'visits'}`
    const sites = [`--made=${address}?fault=${fault}`, `--live=${address}`]
    const child = spawn(process.execPath, ['tools/proof/release.mjs', ...sites, only, ...flags])
    let text = ''
    for (const from of [child.stdout, child.stderr]) from.on('data', (more) => (text += more))
    child.on('close', (code) => done({ code, text }))
  })
const asked = process.argv.slice(2)
let failed = 0
for (const [fault, [code, says]] of Object.entries(cases)) {
  if (asked.length && !asked.includes(fault)) continue
  const told = await run(fault)
  try {
    assert.equal(told.code, code)
    assert.match(told.text, says)
    console.log(`right: ${fault}`)
  } catch {
    failed++
    console.log(`WRONG: ${fault}, ended with ${told.code}\n${told.text}`)
  }
}
server.close()
process.exit(failed ? 1 : 0)
