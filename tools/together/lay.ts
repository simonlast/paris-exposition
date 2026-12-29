// Lays the texts of programs that are alike beside each other, statement by statement. What all
// say is said once, and what only some say stands behind a switch on a number. It grew out of
// src/marquetry/blend.ts, which joins finishes while the page opens. Here whole programs are
// joined when the site is built (index.mjs), whatever wrote them.
import * as T from 'three'

// A statement and the finishes that have it, one bit each. A block goes with the
// statement it belongs to.
type Line = { text: string; who: number }
// What stands at the top of a shader. A function has the lines of its body.
type Top = Line & { body?: Line[] }
export type Blend = { tops: Top[]; count: number }

const depth = (line: string) =>
  line.startsWith('#') ? 0 : (line.match(/\{/g)?.length ?? 0) - (line.match(/\}/g)?.length ?? 0)

// Put each block, and each condition that is still open, into one entry.
function blocks(lines: readonly string[]) {
  const out: string[] = []
  let deep = 0,
    begin = 0
  lines.forEach((line, i) => {
    if (!deep) begin = i
    deep += line.startsWith('#if') ? 1 : line === '#endif' ? -1 : depth(line)
    if (deep) return
    const text = lines.slice(begin, i + 1).join('\n')
    if (/^else\b/.test(text)) out[out.length - 1] += '\n' + text
    // A loop that three.js writes out stands between two marks.
    else if (
      /^#pragma unroll_loop_end/.test(text) ||
      (/^#pragma unroll_loop_start/.test(out[out.length - 1]) && !/_end$/.test(out[out.length - 1]))
    )
      out[out.length - 1] += '\n' + text
    else out.push(text)
  })
  if (deep) throw Error('A block without an end')
  return out
}

/** The first of the finishes that are to share a shader. */
export function blendOf(lines: readonly string[]): Blend {
  const tops = blocks(lines).map((text): Top => {
    const end = text.indexOf('{')
    if (text.startsWith('#') || end < 0 || !/\)\s*$/.test(text.slice(0, end)) || !text.endsWith('\n}'))
      return { text, who: 1 }
    const inside = text.slice(end + 1, -2).trim()
    return {
      text: text.slice(0, end + 1),
      who: 1,
      body: blocks(inside ? inside.split('\n') : []).map((text) => ({ text, who: 1 })),
    }
  })
  return { tops, count: 1 }
}

// The shortest way from one list to the other (Myers, 1986), or nothing if they
// are too far apart.
function path(a: Line[], b: string[], most: number) {
  const n = a.length,
    m = b.length
  const reach = new Int32Array(2 * most + 3)
  const trace: Int32Array[] = []
  for (let d = 0; d <= most; d++) {
    trace.push(reach.slice())
    for (let k = -d; k <= d; k += 2) {
      const i = k + most + 1
      let x = k === -d || (k !== d && reach[i - 1] < reach[i + 1]) ? reach[i + 1] : reach[i - 1] + 1
      while (x < n && x - k < m && a[x].text === b[x - k]) x++
      reach[i] = x
      if (x >= n && x - k >= m) return { trace, d }
    }
  }
}
function beside(lines: Line[], more: string[], own: number, most: number) {
  const found = path(lines, more, most)
  if (!found) return
  const back: Line[] = []
  let x = lines.length,
    y = more.length
  for (let { d } = found; ; d--) {
    const reach = found.trace[d]
    const k = x - y,
      i = k + most + 1
    const down = d > 0 && (k === -d || (k !== d && reach[i - 1] < reach[i + 1]))
    const from = d === 0 ? 0 : down ? reach[i + 1] : reach[i - 1]
    while (x > from + (down || !d ? 0 : 1) && y > 0) {
      back.push({ text: lines[x - 1].text, who: lines[x - 1].who | own })
      x--
      y--
    }
    if (!d) break
    if (down) back.push({ text: more[--y], who: own })
    else back.push(lines[--x])
  }
  return back.reverse()
}

// The names that a declaration gives a meaning.
const said = (text: string) => {
  const name = /^#define (\w+)/.exec(text)?.[1] ?? /^struct (\w+)/.exec(text)?.[1]
  if (name) return [name]
  // Either way of a condition that is still open.
  if (text.startsWith('#if')) return [...text.matchAll(/^#define (\w+)/gm)].map(([, name]) => name)
  if (/^(?:precision\b|#)/.test(text)) return []
  return parts(text.replace(/;$/, '')).map((part, i) =>
    i ? /^\w+/.exec(part)![0] : (declared.exec(part)?.[1] ?? part),
  )
}

/**
 * Lay one more finish beside those already joined, or nothing if more than so many
 * statements differ or a name means two things.
 */
export function add({ tops, count }: Blend, more: readonly string[], most: number): Blend | undefined {
  const own = 1 << count
  const out = tops.map((top) => ({ ...top }))
  const at = new Map(out.map((top) => [top.text, top]))
  const names = new Set(out.filter(({ body }) => !body).flatMap(({ text }) => said(text)))
  let last = -1
  for (const top of blendOf(more).tops) {
    const like = at.get(top.text)
    if (like) {
      like.who |= own
      last = Math.max(last, out.indexOf(like))
      if (!top.body) continue
      const body = beside(
        like.body!,
        top.body.map(({ text }) => text),
        own,
        most,
      )
      if (!body) return
      like.body = body
      continue
    }
    if (!top.body && said(top.text).some((name) => names.has(name))) return
    const fresh = { ...top, who: own, body: top.body?.map(({ text }) => ({ text, who: own })) }
    // After whatever it may need.
    out.splice(++last, 0, fresh)
    if (--most < 0) return
  }
  return { tops: out, count: count + 1 }
}

const typed =
  /^(const )?((?:highp|mediump|lowp) )?((?:[biu]?vec[234]|mat[234](?:x[234])?|float|int|uint|bool|[A-Z]\w*)) (\w+) ?(\[|=|,|;)/
const declared =
  /^(?:(?:flat|centroid|smooth|uniform|varying|attribute|in|out|const|highp|mediump|lowp) )*[A-Za-z]\w* (\w+)/
// Split at the commas that no bracket holds.
export function parts(text: string) {
  const list: string[] = []
  let deep = 0,
    held = ''
  for (const c of text) {
    if ('([{'.includes(c)) deep++
    if (')]}'.includes(c)) deep--
    if (c === ',' && !deep) {
      list.push(held.trim())
      held = ''
    } else held += c
  }
  return [...list, held.trim()]
}
const uses = (text: string, name: string) => new RegExp(`\\b${name}\\b`).test(text)

const free =
  /^(?:(?:flat|centroid|smooth|uniform|varying|attribute|highp|mediump|lowp) )*(?:float|u?int|bool|[biu]?vec[234]|mat[234]|[iu]?sampler\w+) \w+ ?;$/
/** One text for all, with switches on `joinedKind`, or nothing where that is not possible. */
export function write({ tops }: Blend): string | undefined {
  const out = ['uniform highp int joinedKind;']
  const outside = new Set(
    tops.flatMap(({ text, body }) => (body ? [/(\w+) ?\(/.exec(text)![1]] : said(text))),
  )
  // A part that all have may read what only stands further down for one of them. So what
  // needs nothing before it goes first.
  const first = tops.filter(({ text }) => free.test(text))
  out.push(...first.map(({ text }) => text))
  for (const { text, who, body } of tops) {
    if (free.test(text)) continue
    out.push(text)
    if (!body) continue
    const inside = switched(body, who, outside)
    if (!inside) return
    out.push(...inside, '}')
  }
  return out.join('\n')
}
/** `outside`: what the shader calls by a name at its top. */
function switched(from: Line[], all: number, outside: ReadonlySet<string>) {
  const lines = [...from]
  const out: string[] = []
  // WebGPU refuses a function that only answers behind switches. Whoever comes to the last
  // statement needs it, so it can go without one.
  const answers = lines.some(({ text }) => /^return\b(?! ?;)/m.test(text))
  if (answers && lines.at(-1)?.who !== all && !/^return\b(?! ?;)/m.test(lines.at(-1)!.text)) return
  // Variables that are declared ahead of a switch, for what follows it.
  let ahead = new Map<string, string>()
  run: for (let i = 0; i < lines.length;) {
    const { who: some } = lines[i]
    if (some === all) {
      out.push(lines[i++].text)
      continue
    }
    let end = i
    while (end < lines.length && lines[end].who === some) end++
    const later = lines.slice(end).filter((line) => line.who & some)
    const first: string[] = [],
      before = new Map(ahead)
    let anew = false
    /** A statement as it stands behind the switch, or nothing if that is not possible. */
    const behind = (text: string): string[] | undefined => {
      const [start, , fine = '', type, , next] = typed.exec(text) ?? []
      if (!start) return [text]
      const pieces = parts(text.slice(text.indexOf(type) + type.length + 1, -1))
      const names = pieces.map((piece) => /^\w+/.exec(piece)![0])
      if (!names.some((name) => later.some((line) => uses(line.text, name)))) return [text]
      if (next === '[' || text.includes('\n')) return
      for (const name of names) {
        const known = ahead.get(name)
        if ((known && known !== type) || outside.has(name)) {
          // Another finish may have something else by that name. If only these use it, it gets a new one.
          if (later.some((line) => line.who & ~some && uses(line.text, name))) return
          const own = new Map([[name, name + '_' + i]])
          for (let k = i; k < lines.length; k++)
            if (lines[k].who & some && !(lines[k].who & ~some))
              lines[k] = { ...lines[k], text: renamed([lines[k].text], own)[0] }
          anew = true
          return
        }
        if (!known) first.push(`${fine}${type} ${name};`)
        ahead.set(name, type)
      }
      return pieces.filter((piece) => piece.includes('=')).map((piece) => piece + ';')
    }
    const body: string[] = []
    for (const { text } of lines.slice(i, end)) {
      // What a condition declares is seen after it, but not what a block inside it does.
      let deep = 0
      for (const line of text.startsWith('#if') ? text.split('\n') : [text]) {
        const found = deep || line.startsWith('#') ? [line] : behind(line)
        if (anew) {
          ahead = before
          continue run
        }
        if (!found) return
        body.push(...found)
        if (text !== line) deep += depth(line)
      }
    }
    const asks =
      answers && end === lines.length ? '{' : `if ( ( ( ${some} >> joinedKind ) & 1 ) == 1 ) {`
    out.push(...first, asks, ...body, '}')
    i = end
  }
  return out
}

const linked = /^(?:\w+ )*(uniform|varying) (?:\w+ )*?(\w+) (\w+) ?;$/
const wordsOf = (text: string) => text.match(/[A-Za-z_]\w*/g) ?? []
const usualNames = new Set([
  ...Object.keys(T.ShaderLib.physical.uniforms),
  ...wordsOf('modelMatrix modelViewMatrix projectionMatrix viewMatrix normalMatrix cameraPosition'),
  ...wordsOf('isOrthographic toneMappingExposure receiveShadow'),
])
/**
 * How a finish should call its own things so that it fits beside others, or nothing if it can't.
 * Its pictures, and what its corners hand on, take the places of some that it doesn't use itself:
 * a draw has one finish only, and so a shader for several reads no more than its richest one.
 */
export function fitted(tops: readonly Top[], more: readonly Top[], stage = false) {
  const called = new Map<string, string>()
  const headOf = (text: string) => /(\w+) ?\(/.exec(text)?.[1] ?? ''
  const heads = new Set(tops.filter(({ body }) => body).map(({ text }) => text))
  const words = new Set(
    more.flatMap(({ text, body }) =>
      wordsOf([text, ...(body ?? []).map((line) => line.text)].join('\n')),
    ),
  )
  const theirs = new Map<string, string>()
  const free: { name: string; as: string }[] = []
  for (const { text, body } of tops) {
    if (body) {
      theirs.set(headOf(text), text)
      continue
    }
    for (const name of said(text)) theirs.set(name, text)
    const [, , type, name] = linked.exec(text) ?? []
    if (
      name &&
      !words.has(name) &&
      !usualNames.has(name) &&
      (/sampler/.test(type) || /\bvarying\b/.test(text)) &&
      // The corners and the dots both declare what is handed on.
      !free.some((other) => other.name === name)
    )
      free.push({ name, as: text.replace(name, '?') })
  }
  // What a function takes, without the names. The same name with other kinds of numbers is another function.
  const takes = (head: string) => {
    const inside = head.slice(head.indexOf('(') + 1, head.lastIndexOf(')'))
    return (
      headOf(head) +
      '(' +
      parts(inside)
        .map(
          (p) =>
            p.replace(/\b(const|in|out|inout|highp|mediump|lowp) /g, '').split(' ')[0] +
            (/\[.*\]/.exec(p)?.[0] ?? ''),
        )
        .join()
    )
  }
  const taken = new Map(tops.filter(({ body }) => body).map(({ text }) => [takes(text), text]))
  const functions = new Set(tops.filter(({ body }) => body).map(({ text }) => headOf(text)))
  const other = (name: string) => {
    let k = 2
    while (words.has(name + 'As' + k) || theirs.has(name + 'As' + k)) k++
    return name + 'As' + k
  }
  for (const { text: line, body } of more) {
    if (body) {
      if (!stage) continue
      const name = headOf(line)
      if (name === 'main' || called.has(name)) continue
      const same = taken.get(takes(line))
      if (!(same ? same !== line : theirs.has(name) && !functions.has(name))) continue
      // Another finish may have brought the same one, by its other name.
      const known = [...functions].find(
        (n) =>
          n !== name &&
          !words.has(n) &&
          tops.some(
            (t) => t.body && headOf(t.text) === n && t.text.replace(n + '(', name + '(') === line,
          ),
      )
      called.set(name, known ?? other(name))
      continue
    }
    if (stage) continue
    const [, , , single] = linked.exec(line) ?? []
    for (const name of said(line)) {
      if (called.has(name) || theirs.get(name) === line) continue
      const there =
        single && !usualNames.has(name) ? free.findIndex(({ as }) => as === line.replace(name, '?')) : -1
      if (there >= 0 && !theirs.has(name)) called.set(name, free.splice(there, 1)[0].name)
      else if (theirs.has(name)) {
        if (usualNames.has(name) || /^attribute\b/.test(line) || /^attribute\b/.test(theirs.get(name)!))
          return
        called.set(name, other(name))
      }
    }
  }
  return called
}
/**
 * Changes every word but what follows a dot, and what a structure calls its parts: those are asked for
 * behind a dot. Of a part only the kind it is of changes.
 */
export function reworded(lines: readonly string[], change: (word: string, line: number) => string) {
  let inside = false
  return lines.map((line, i) => {
    // A structure is one statement or several.
    return line.replace(/[^\n]+/g, (row) => {
      const part = inside
      inside = inside ? !row.includes('}') : /^struct\b[^}]*$/.test(row)
      return part && !row.startsWith('}')
        ? row.replace(/^\s*\w+/, (kind) => change(kind, i))
        : row.replace(/(?<![.\w])[A-Za-z_]\w*/g, (word) => change(word, i))
    })
  })
}
export const renamed = (lines: readonly string[], called: ReadonlyMap<string, string>) =>
  called.size ? reworded(lines, (word) => called.get(word) ?? word) : lines
