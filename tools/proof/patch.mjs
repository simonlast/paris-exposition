// What the comparison has to change in the scene's own code, while it is served or
// built. Each rule names a line that has to be there. A version that no longer has
// it is reported, never passed over in silence.
const finer = 'Number(globalThis.proofFiner??1)'
const rules = [
  // Before anything looks at the shapes.
  {
    file: 'src/app/world.ts',
    find: /^(\s*)drawAlike\(scene\)$/m,
    put: '$1globalThis.proofDetail?.(scene)\n$1drawAlike(scene)',
    for: 'detail',
  },
  // The reference draws shapes as if the eye were four times nearer.
  {
    file: 'src/renderer/joined.ts',
    find: 'viewHeight = 1300',
    put: `viewHeight = 1300 * ${finer}`,
    for: 'reference',
    maybe: true,
  },
  {
    file: 'src/renderer/tiers.ts',
    find: 'const height = 1300',
    put: `$& * ${finer}`,
    for: 'reference',
    maybe: true,
  },
  {
    file: 'src/renderer/detail.ts',
    find: 'elements[5] * height * 0.5',
    put: `$& * ${finer}`,
    for: 'reference',
  },
  { file: 'src/plants/foliage.ts', find: '0.12, 1.4)', put: `$& / ${finer}`, for: 'reference' },
  {
    file: 'src/plants/meadow.ts',
    find: 'choose(box.distanceToPoint(eye))',
    put: `choose(box.distanceToPoint(eye) / ${finer})`,
    for: 'reference',
  },
  // And never blends with the frame before.
  {
    file: 'src/renderer/steady.ts',
    find: 'Number(!known)',
    put: 'Number(!known || !!globalThis.proofFiner)',
    for: 'reference',
  },
  {
    file: 'src/renderer/steady.ts',
    find: 'crisp: () => crisp',
    put: 'crisp: () => (globalThis.proofFiner ? 0 : crisp)',
    for: 'reference',
  },
]
export function patch(purpose) {
  const missing = new Set(rules.filter((r) => r.for === purpose))
  return {
    name: 'proof',
    enforce: 'pre',
    transform(code, id) {
      const path = id.split('?')[0].replaceAll('\\', '/')
      let next = code
      for (const rule of rules) {
        if (rule.for !== purpose || !path.endsWith('/' + rule.file)) continue
        const after = next.replace(rule.find, rule.put)
        if (after !== next) missing.delete(rule)
        next = after
      }
      return next === code ? undefined : { code: next, map: null }
    },
    // Ask after the page has opened, or the build has ended.
    missing: () =>
      // One of the lines that only some versions have is enough.
      [...missing]
        .filter((r) => !r.maybe || !rules.some((o) => o.maybe && o.for === purpose && !missing.has(o)))
        .map((r) => `${r.file}: ${r.find}`),
  }
}
