// A build is only taken from the store when it was made from the very same files.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

test('Only what a build is made from gives it another name', (t) => {
  const at = mkdtempSync(join(tmpdir(), 'stored-'))
  t.after(() => rmSync(at, { recursive: true, force: true }))
  const run = (...args) => execFileSync(args[0], args.slice(1), { cwd: at, encoding: 'utf8' }).trim()
  const put = (file, text) => {
    mkdirSync(dirname(join(at, file)), { recursive: true })
    writeFileSync(join(at, file), text)
  }
  const name = () => {
    run('git', 'add', '-A')
    run('git', '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'x')
    return run('bash', 'tools/publish/before.sh', '--name')
  }
  run('git', 'init', '-q')
  cpSync(join(import.meta.dirname, '../tools/publish'), join(at, 'tools/publish'), { recursive: true })
  put('src/a.ts', '1')
  put('tools/library.mjs', '1')
  const first = name()
  assert.match(first, /^made-[0-9a-f]{12}$/)
  for (const file of [
    'tools/publish/beside.txt',
    'tests/a.test.mjs',
    'docs/a.md',
    '.github/workflows/a.yml',
  ]) {
    put(file, '2')
    assert.equal(name(), first, file)
  }
  const seen = new Set([first])
  for (const file of [
    'src/a.ts',
    'public/a.bin',
    'package.json',
    'tools/library.mjs',
    'tools/publish/build.sh',
  ]) {
    put(file, '2')
    const now = name()
    assert.ok(!seen.has(now), file)
    seen.add(now)
  }
})
