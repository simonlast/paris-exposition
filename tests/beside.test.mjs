import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'

// A trial version stands beside the live page (tools/publish/beside.sh).
const ask = "live = fetch('./release.json?' + Date.now())"
function site(files) {
  const root = mkdtempSync(join(tmpdir(), 'beside-'))
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, name)), { recursive: true })
    writeFileSync(join(root, name), text)
  }
  return root
}
const live = () =>
  site({
    'index.html': `live ${ask}`,
    'release.json': '{"build":"111111111111"}',
    'assets/a-11111111.js': 'a',
    'photos/one.jpg': 'one',
  })
const lay = (from, into, env = {}) =>
  spawnSync('bash', ['tools/publish/lay.sh', from, 'calm', into, '222222222222'], {
    env: { ...process.env, ...env },
  })

test('A trial version opens beside the live page, which stays as it is', (t) => {
  const into = live()
  const from = site({
    'index.html': `calm ${ask}`,
    'release.json': '{"build":"222222222222"}',
    'assets/b-22222222.js': 'b',
    'photos/one.jpg': 'one',
    'photos/two words.jpg': 'two',
  })
  t.after(() => [into, from].forEach((root) => rmSync(root, { recursive: true })))
  const done = lay(from, into)
  assert.equal(done.status, 0, String(done.stdout) + done.stderr)
  const read = (name) => readFileSync(join(into, name), 'utf8')
  assert.equal(read('index.html'), `live ${ask}`)
  assert.equal(read('release.json'), '{"build":"111111111111"}')
  // Otherwise each would send its visitors on to the other.
  assert.equal(read('calm.html'), "calm live = fetch('./calm.json?' + Date.now())")
  assert.equal(JSON.parse(read('calm.json')).build, '222222222222')
  assert.equal(read('assets/b-22222222.js') + read('photos/two words.jpg'), 'btwo')
})

test('A trial whose shared files differ is left out whole', (t) => {
  const into = live()
  const from = site({ 'index.html': ask, 'assets/b-22222222.js': 'b', 'photos/one.jpg': 'other' })
  t.after(() => [into, from].forEach((root) => rmSync(root, { recursive: true })))
  assert.equal(lay(from, into).status, 1)
  for (const name of ['calm.html', 'assets/b-22222222.js']) assert(!existsSync(join(into, name)))
  assert.equal(readFileSync(join(into, 'photos/one.jpg'), 'utf8'), 'one')
})

test('A trial that makes the site too large is left out', (t) => {
  const into = live()
  const from = site({ 'index.html': ask, 'assets/b-22222222.bin': 'b'.repeat(5e6) })
  t.after(() => [into, from].forEach((root) => rmSync(root, { recursive: true })))
  assert.equal(lay(from, into, { MOST: '4' }).status, 1)
  assert(!existsSync(join(into, 'calm.html')) && !existsSync(join(into, 'assets/b-22222222.bin')))
  assert.equal(lay(from, into).status, 0)
})

test('The list names whole commits, and a list without any stops nothing', (t) => {
  const named = readFileSync('tools/publish/beside.txt', 'utf8')
    .split('\n')
    .filter((line) => line && !line.startsWith('#'))
  for (const line of named) assert.match(line, /^[a-z][a-z0-9-]* [0-9a-f]{40}$/)
  const into = live()
  t.after(() => rmSync(into, { recursive: true }))
  const list = join(into, 'list.txt')
  writeFileSync(list, '# none\n')
  execFileSync('bash', ['tools/publish/beside.sh', list, into])
  assert(!existsSync(join(into, 'calm.html')))
})
