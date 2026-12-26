// Run inside the checkout with the fixed-pair capture. Use separate browser
// launches and different intervening views to expose unintended renderer history.
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { basename, join } from 'node:path'
import { tmpdir } from 'node:os'
import { matches } from '../src/archive/matches.ts'
const dir = mkdtempSync(join(tmpdir(), 'paris-plates-'))
const read = (batch, id) => readFileSync(join(dir, batch, id + '.png'))
try {
  // Opening A47154 between DELZA and 751 used to change the threshold
  // for a lamp and a section of coping by just enough to change 317 pixels.
  const full = matches.map((m) => m.id)
  const batches = { full, reverse: full.toReversed(), subset: ['A45530', '751', 'A45534'] }
  for (const [batch, ids] of Object.entries(batches)) {
    const log = execFileSync(process.execPath, ['tools/compare.mjs', '--fixed'], {
      encoding: 'utf8',
      env: { ...process.env, COMPARE_IDS: ids.join(','), COMPARE_DIR: join(dir, batch) },
    })
    const written = log
      .trim()
      .split('\n')
      .filter((line) => line.endsWith('.png'))
      .map((line) => basename(line, '.png'))
    assert.deepEqual(written, ids)
    for (const id of ids)
      assert.ok(
        read('full', id).equals(read(batch, id)),
        id + ' depends on the preceding plate in ' + batch,
      )
    console.log(batch, written.join(', '))
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
