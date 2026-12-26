// Builds src/marquetry/inflateCode.ts from tools/inflate.c, with clang and its linker for wasm:
//   node tools/makeInflate.mjs [--check]
// Another clang may write other bytes, so --check only asks whether the source is still the same.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const source = 'tools/inflate.c',
  to = 'src/marquetry/inflateCode.ts',
  made = '.test/inflate.wasm'
const mark = createHash('sha256').update(readFileSync(source)).digest('hex').slice(0, 16)
if (process.argv.includes('--check')) {
  if (readFileSync(to, 'utf8').includes(`of ${mark}`)) process.exit()
  console.error(`${to} was made from another ${source}. Run node tools/makeInflate.mjs`)
  process.exit(1)
}
mkdirSync('.test', { recursive: true })
execFileSync('clang', [
  ...['--target=wasm32', '-O3', '-nostdlib', '-mbulk-memory'],
  ...['-Wl,--no-entry', '-Wl,-z,stack-size=8192', '-Wl,--strip-all', '-Wl,--export=__heap_base'],
  ...['-o', made, source],
])
writeFileSync(
  to,
  `// Made by tools/makeInflate.mjs from ${source}, of ${mark}. Not to be changed by hand.
export const code =
  '${readFileSync(made).toString('base64')}'
`,
)
