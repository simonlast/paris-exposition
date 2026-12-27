// Where each file goes. carry.mjs asks the same for the files of a branch that main has
// never seen, so this is rules and not a list.
const rules = [
  [/^src\/britishInlays\.json$/, 'src/places/britain/inlays.json'],
  [/^src\/britain\.ts$/, 'src/places/britain/index.ts'],
  [/^src\/britain([A-Z]\w*)\.ts$/, (name) => `src/places/britain/${low(name)}.ts`],
  [/^src\/british([A-Z]\w*)\.ts$/, (name) => `src/places/britain/${low(name)}.ts`],
]
const low = (name) => name[0].toLowerCase() + name.slice(1)

export function to(file) {
  for (const [from, there] of rules) {
    const match = file.match(from)
    if (match) return typeof there === 'string' ? there : there(match[1])
  }
  return file
}
