import type { Ways } from './ahead.ts'

// Shaders that were translated when the site was built. They have most of their lines
// in common, so each line is written down once and a shader is a list of lines.
// `told` has what was worked out from words (told.ts), each answer as a few such texts.
export type Kept = {
  lines: string[]
  shaders: Record<string, number[]>
  ahead?: Ways
  told?: Record<string, number[][]>
}

/** A short name for a text: 64 bits of it, which is plenty for some thousands. */
export function nameOf(text: string, stage: string) {
  const all = stage + '\n' + text
  let a = 0xdeadbeef,
    b = 0x41c6ce57
  for (let i = 0; i < all.length; i++) {
    const c = all.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (b >>> 0).toString(36) + '-' + (a >>> 0).toString(36)
}
export function keep(
  shaders: Iterable<[name: string, wgsl: string]>,
  ahead?: Ways,
  answers: Iterable<[name: string, answer: string[]]> = [],
): Kept {
  const known = new Map<string, number>()
  const numberOf = (line: string) => {
    if (!known.has(line)) known.set(line, known.size)
    return known.get(line)!
  }
  const listed = (text: string) => text.split('\n').map(numberOf)
  const inOrder = <A>(all: Iterable<[string, A]>) => [...all].sort(([a], [b]) => (a < b ? -1 : 1))
  const made = inOrder(shaders).map(([name, wgsl]) => [name, listed(wgsl)])
  const told = inOrder(answers).map(([name, texts]) => [name, texts.map(listed)])
  return {
    lines: [...known.keys()],
    shaders: Object.fromEntries(made),
    ahead,
    told: Object.fromEntries(told),
  }
}
export function reader({ lines, shaders }: Kept) {
  return (name: string) =>
    Object.hasOwn(shaders, name) ? shaders[name].map((n) => lines[n]).join('\n') : undefined
}
export const answersOf = ({ lines, told = {} }: Kept) =>
  Object.entries(told).map(([name, texts]): [string, string[]] => [
    name,
    texts.map((text) => text.map((n) => lines[n]).join('\n')),
  ])
