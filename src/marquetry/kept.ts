import type { Ways } from './ahead.ts'
import type { Stand } from './stands.ts'

// Shaders that were translated when the site was built. They have most of their functions
// in common, so each part between two empty lines is written down once, and so is each line.
// A shader is a list of parts and a part one of lines.
// `told` has what was worked out from words (told.ts), each answer as a few such texts.
export type Kept = {
  lines: string[]
  parts: number[][]
  shaders: Record<string, number[]>
  ahead?: Ways
  told?: Record<string, number[][]>
  /** Programs that stand in for several (stands.ts), with their shaders by name. */
  stands?: Stand[]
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
  const once = () => {
    const known = new Map<string, number>()
    const numberOf = (text: string) => {
      if (!known.has(text)) known.set(text, known.size)
      return known.get(text)!
    }
    return { known, numberOf }
  }
  const lines = once(),
    parts = once()
  const listed = (text: string) => text.split('\n\n').map(parts.numberOf)
  const inOrder = <A>(all: Iterable<[string, A]>) => [...all].sort(([a], [b]) => (a < b ? -1 : 1))
  const made = inOrder(shaders).map(([name, wgsl]) => [name, listed(wgsl)])
  const told = inOrder(answers).map(([name, texts]) => [name, texts.map(listed)])
  const inLines = [...parts.known.keys()].map((part) => part.split('\n').map(lines.numberOf))
  return {
    lines: [...lines.known.keys()],
    parts: inLines,
    shaders: Object.fromEntries(made),
    ahead,
    told: Object.fromEntries(told),
  }
}
/** The texts of a file. What several have in common is put together once. */
function texts({ lines, parts }: Kept) {
  const whole: string[] = []
  const part = (n: number) => (whole[n] ??= parts[n].map((k) => lines[k]).join('\n'))
  return (list: number[]) => list.map(part).join('\n\n')
}
export function reader(kept: Kept) {
  const { shaders } = kept,
    text = texts(kept)
  return (name: string) => (Object.hasOwn(shaders, name) ? text(shaders[name]) : undefined)
}
export function answersOf(kept: Kept) {
  const text = texts(kept)
  return Object.entries(kept.told ?? {}).map(([name, all]): [string, string[]] => [name, all.map(text)])
}
