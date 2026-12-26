// Leaves of a program's first stage only what decides where its corners stand. What finds out
// which shapes show draws them without a finish, and a card spent as long on what those programs
// would have handed to a finish as on the place itself. Programs that differ only in their finish
// become the same text here, and a card makes each text once.
//
// It works on GLSL after its #defines and goes by names alone, wherever they stand: a name that
// is needed anywhere is needed everywhere. So it may keep too much, never too little.

type Part =
  | { is: 'plain'; text: string }
  | { is: 'block'; parts: Part[] }
  | { is: 'if' | 'loop'; head: string; parts: Part[]; other?: Part[]; end?: string }

const word = /(?<![.\w])[A-Za-z_]\w*/g
const words = (text: string) => text.match(word) ?? []
const set =
  /(?<![.\w])([A-Za-z_]\w*)\s*(?:\[[^\]]*\]\s*|\.\s*\w+\s*)*(?:(?:[-+*/%&|^]|<<|>>)?=(?!=)|\+\+|--)|(?:\+\+|--)\s*([A-Za-z_]\w*)/g
const written = (text: string) => [...text.matchAll(set)].map((m) => m[1] ?? m[2])
/** Where a bracket that opens at `at` is closed, one behind it. */
function closed(text: string, at: number) {
  const open = text[at],
    close = open === '(' ? ')' : '}'
  let deep = 0
  for (let i = at; i < text.length; i++) {
    if (text[i] === open) deep++
    else if (text[i] === close && !--deep) return i + 1
  }
  throw Error('A bracket that is never closed')
}

/** The statements of a body, with those inside others. */
function read(text: string): Part[] {
  let at = 0
  const space = () => {
    while (/\s/.test(text[at] ?? '')) at++
  }
  const inside = (): Part[] => {
    const one = next()
    return !one ? [] : one.is === 'block' ? one.parts : [one]
  }
  function next(): Part | undefined {
    space()
    if (at >= text.length) return
    if (text[at] === '{') {
      const to = closed(text, at),
        parts = read(text.slice(at + 1, to - 1))
      at = to
      return { is: 'block', parts }
    }
    const kind = /^(if|for|while|do|switch|else)\b/.exec(text.slice(at, at + 7))?.[1]
    if (kind === 'switch' || kind === 'else') throw Error('Not read here: ' + kind)
    if (kind === 'do') {
      at += 2
      const parts = inside()
      space()
      const to = text.indexOf(';', closed(text, text.indexOf('(', at))) + 1
      const end = text.slice(at, to)
      at = to
      return { is: 'loop', head: 'do', parts, end }
    }
    if (kind) {
      const to = closed(text, text.indexOf('(', at)),
        head = text.slice(at, to)
      at = to
      const parts = inside()
      if (kind !== 'if') return { is: 'loop', head, parts }
      space()
      if (!/^else\b/.test(text.slice(at, at + 5))) return { is: 'if', head, parts }
      at += 4
      return { is: 'if', head, parts, other: inside() }
    }
    const from = at
    for (let round = 0; at < text.length; at++) {
      const c = text[at]
      if (c === '(' || c === '{') round++
      else if (c === ')' || c === '}') round--
      else if (c === ';' && !round) break
    }
    return { is: 'plain', text: text.slice(from, ++at) }
  }
  const all: Part[] = []
  for (let one = next(); one; one = next()) all.push(one)
  return all
}

const type = '(?:const\\s+)?(?:(?:high|medium|low)p\\s+)?[A-Za-z_]\\w*'
const declares = RegExp(`^${type}\\s+([A-Za-z_]\\w*)\\s*(?:\\[[^\\]]*\\]\\s*)?(?:[=,;])`)
/** The names that a statement brings in. */
function brought(text: string) {
  if (/^return\b/.test(text) || !declares.test(text)) return []
  let flat = text.replace(/;\s*$/, '')
  for (let before = ''; before !== flat;) {
    before = flat
    flat = flat.replace(/\([^()]*\)|\[[^[\]]*\]|\{[^{}]*\}/g, ' ')
  }
  return flat.split(',').map(
    (part, i) =>
      part
        .replace(/=[\s\S]*/, '')
        .match(/[A-Za-z_]\w*/g)
        ?.at(i ? 0 : -1) ?? '',
  )
}

type Function_ = {
  name: string
  head: string
  parts: Part[]
  outs: string[]
  own: Set<string>
  writes: Set<string>
}

/**
 * The first stage of a program after `preprocess`, with nothing but its place, and the names
 * that are left. All its `uniform`, `in` and `out` lines stay, so that whoever numbers them
 * comes to the same numbers. Nothing if it has something that is not read here.
 */
export function placed(source: string): { text: string; needs: Set<string> } | undefined {
  try {
    return place(source)
  } catch {
    return
  }
}
function place(source: string) {
  // ---- What stands outside of functions, and the functions
  const list: (string | Function_)[] = []
  let from = 0
  const heads = /\b[A-Za-z_]\w*\s+([A-Za-z_]\w*)\s*\(([^;{}()]*)\)\s*\{/g
  for (let m = heads.exec(source); m; m = heads.exec(source)) {
    const open = m.index + m[0].length - 1,
      to = closed(source, open)
    list.push(source.slice(from, m.index), {
      name: m[1],
      head: m[0].slice(0, -1),
      parts: read(source.slice(open + 1, to - 1)),
      outs: [...m[2].matchAll(/\b(?:in)?out\s+(?:\w+\s+)+?(\w+)\s*(?:\[[^\]]*\]\s*)?(?=,|$)/g)].map(
        (o) => o[1],
      ),
      own: new Set(m[2].split(',').map((p) => p.match(/(\w+)\s*(?:\[[^\]]*\]\s*)?$/)?.[1] ?? '')),
      writes: new Set(),
    })
    heads.lastIndex = from = to
  }
  list.push(source.slice(from))
  const functions = new Map<string, Function_[]>()
  for (const f of list)
    if (typeof f !== 'string') functions.set(f.name, [...(functions.get(f.name) ?? []), f])
  const outside = list
    .filter((x) => typeof x === 'string')
    .flatMap((x) => x.match(/[^;{]*(?:\{[^}]*\}[^;]*)?;/g) ?? [])
    .map((x) => x.trim())

  // ---- What each part changes
  const called = (text: string) => words(text).flatMap((w) => functions.get(w) ?? [])
  const changes = (text: string) => {
    const found = written(text)
    for (const f of called(text)) {
      found.push(...f.writes)
      if (f.outs.length) found.push(...words(text))
    }
    return found
  }
  const every = (parts: Part[], see: (text: string) => void) => {
    for (const p of parts) {
      if (p.is === 'plain') see(p.text)
      if (p.is === 'if' || p.is === 'loop') see(p.head + (p.end ?? ''))
      if (p.is !== 'plain') every(p.parts, see)
      if (p.is === 'if' && p.other) every(p.other, see)
    }
  }
  const everyFunction = [...functions.values()].flat()
  // What a function has for itself is nothing to those who call it.
  for (const f of everyFunction)
    every(f.parts, (text) => {
      for (const name of brought(text.replace(/^for\s*\(\s*/, ''))) f.own.add(name)
    })
  for (let more = true; more;) {
    more = false
    for (const f of everyFunction)
      every(f.parts, (text) => {
        for (const name of changes(text))
          if (!f.own.has(name) && !f.writes.has(name)) {
            f.writes.add(name)
            more = true
          }
      })
  }

  // ---- What the place needs
  const needs = new Set(['gl_Position', 'main'])
  let grown = true
  const need = (text: string) => {
    for (const w of words(text))
      if (!needs.has(w)) {
        needs.add(w)
        grown = true
      }
  }
  const matters = (text: string) => changes(text).some((name) => needs.has(name))
  const keeps = (p: Part): boolean => {
    if (p.is === 'plain')
      return (
        /^return\b/.test(p.text) || matters(p.text) || brought(p.text).some((name) => needs.has(name))
      )
    if (p.is === 'block') return p.parts.some(keeps)
    // What a loop counts is only of use to what is in it.
    return p.parts.some(keeps) || !!(p.is === 'if' && (p.other?.some(keeps) || matters(p.head)))
  }
  const leaves = /^(?:break|continue)\b/
  const leaving = (parts: Part[]): boolean =>
    parts.some(
      (p) =>
        (p.is === 'plain' && leaves.test(p.text)) ||
        (p.is === 'block' && leaving(p.parts)) ||
        (p.is === 'if' && (leaving(p.parts) || leaving(p.other ?? []))),
    )
  const stays = (p: Part, looped: boolean) => keeps(p) || (looped && leaving([p]))
  const visit = (parts: Part[], looped = false) => {
    for (const p of parts) {
      if (!stays(p, looped)) continue
      if (p.is === 'plain') need(p.text)
      else {
        if (p.is !== 'block') need(p.head + (p.end ?? ''))
        visit(p.parts, looped || p.is === 'loop')
        if (p.is === 'if' && p.other) visit(p.other, looped)
      }
    }
  }
  const constants = outside.filter(
    (x) => !/^(?:layout\b|uniform\b|in\b|(?:\w+\s+)?out\b|struct\b)/.test(x),
  )
  while (grown) {
    grown = false
    for (const f of everyFunction)
      if (needs.has(f.name)) {
        for (const name of f.outs) need(name)
        visit(f.parts)
      }
    for (const x of constants) if (brought(x).some((name) => needs.has(name))) need(x)
  }

  // ---- What is left
  const write = (parts: Part[], looped = false): string =>
    parts
      .filter((p) => stays(p, looped))
      .map((p) =>
        p.is === 'plain'
          ? p.text
          : p.is === 'block'
            ? `{${write(p.parts, looped)}}`
            : `${p.head}{${write(p.parts, looped || p.is === 'loop')}}` +
              (p.is === 'if' && p.other?.some((o) => stays(o, looped))
                ? `else{${write(p.other, looped)}}`
                : '') +
              (p.end ?? ''),
      )
      .join('\n')
  const text = list
    .map((x) => {
      if (typeof x !== 'string') return needs.has(x.name) ? `${x.head}{\n${write(x.parts)}\n}` : ''
      return (x.match(/[^;{]*(?:\{[^}]*\}[^;]*)?;/g) ?? [])
        .filter((line) => {
          const names = constants.includes(line.trim()) ? brought(line.trim()) : []
          return !names.length || names.some((name) => needs.has(name))
        })
        .join('')
    })
    .join('\n')
  return { text: text.replace(/\n\s*\n/g, '\n'), needs }
}
