// Leaves out what the corners of a shape hand on to its dots and a dot can work out itself.
// Every number costs time at each corner, however small the triangle. A dot knows where it
// lies in the picture and how far away, and so its place, and all that follows from a place
// by numbers that are the same for the whole draw: the way to the eye, where it lies in the
// map of a light. Coordinates that differ only by such numbers are handed on once.
//
// It works on the text of any program, after its #defines. Only what is a plane over the
// triangle is moved, so a dot comes to the same number. Whatever is not surely one stays.

// ------------------------------------------------------------------ expressions
type Node =
  | { is: 'number'; text: string }
  | { is: 'name'; text: string }
  | { is: 'call'; name: string; args: Node[] }
  | { is: 'member'; of: Node; field: string }
  | { is: 'index'; of: Node; at: Node }
  | { is: 'sign'; how: string; of: Node }
  | { is: 'sum'; how: string; a: Node; b: Node }
const token = /[A-Za-z_]\w*|(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?[uUfF]?|\S/g

/** What an expression is made of, or nothing if it has more than sums, products and calls. */
function parse(text: string): Node | undefined {
  const parts = text.match(token) ?? []
  let at = 0
  const fail = () => {
    throw undefined
  }
  const take = (what: string) => (parts[at] === what ? !!++at : fail())
  function one(): Node {
    const word = parts[at++]
    if (word === undefined) return fail() as never
    if (word === '-' || word === '+') return { is: 'sign', how: word, of: one() }
    let node: Node
    if (word === '(') {
      node = sum()
      take(')')
    } else if (/^[.\d]/.test(word)) node = { is: 'number', text: word }
    else if (!/^\w/.test(word)) return fail() as never
    else if (parts[at] === '(') {
      at++
      const args: Node[] = []
      if (parts[at] !== ')')
        do args.push(sum())
        while (parts[at] === ',' && ++at)
      take(')')
      node = { is: 'call', name: word, args }
    } else node = { is: 'name', text: word }
    for (;;) {
      if (parts[at] === '.') {
        node = { is: 'member', of: node, field: parts[at + 1] }
        at += 2
      } else if (parts[at] === '[') {
        at++
        node = { is: 'index', of: node, at: sum() }
        take(']')
      } else return node
    }
  }
  function product(): Node {
    let a = one()
    while (parts[at] === '*' || parts[at] === '/') a = { is: 'sum', how: parts[at++], a, b: one() }
    return a
  }
  function sum(): Node {
    let a = product()
    while (parts[at] === '+' || parts[at] === '-') a = { is: 'sum', how: parts[at++], a, b: product() }
    return a
  }
  try {
    const node = sum()
    return at === parts.length ? node : undefined
  } catch {
    return
  }
}

// ------------------------------------------------------------------- statements
const bodyAt = (text: string, main = 'main') => {
  const head = RegExp(`\\bvoid\\s+${main}\\s*\\(\\s*(?:void)?\\s*\\)\\s*\\{`).exec(text)
  if (!head) return
  const from = head.index + head[0].length
  let to = from
  for (let deep = 1; to < text.length; to++) {
    if (text[to] === '{') deep++
    if (text[to] === '}' && !--deep) break
  }
  return [from, to] as const
}
/** The statements of a body. One with others inside it, such as an `if`, counts as one. */
function statementsOf(body: string) {
  const list: string[] = []
  let from = 0
  for (let i = 0, round = 0, curly = 0; i < body.length; i++) {
    const c = body[i]
    if (c === '(') round++
    if (c === ')') round--
    if (c === '{') curly++
    if (c === '}') curly--
    if ((c === ';' && !round && !curly) || (c === '}' && !curly && !round)) {
      list.push(body.slice(from, i + 1))
      from = i + 1
    }
  }
  if (body.slice(from).trim()) list.push(body.slice(from))
  return list
}
/** The parts of an `if` that has no `else`. */
function conditionOf(text: string) {
  const head = /^\s*if\s*\(/.exec(text)
  if (!head || !text.endsWith('}')) return
  let to = head[0].length
  for (let round = 1; round && to < text.length; to++)
    round += text[to] === '(' ? 1 : text[to] === ')' ? -1 : 0
  const open = /^\s*\{/.exec(text.slice(to))
  if (!open) return
  const from = to + open[0].length
  return {
    condition: text.slice(head[0].length, to - 1),
    start: text.slice(0, from),
    body: text.slice(from, -1),
  }
}
const type = '(?:float|int|uint|bool|[iu]?vec[234]|mat[234])'
const whole = RegExp(
  `^\\s*(?:const\\s+)?(?:${type}\\s+)?(\\w+(?:\\s*\\[\\s*\\d+\\s*\\])?)\\s*=(?!=)([\\s\\S]*);\\s*$`,
)
const writes = (name: string) =>
  RegExp(`\\b${name}\\b(?:\\s*\\[[^\\]]*\\]|\\s*\\.\\s*\\w+)*\\s*(?:[-+*/]?=(?!=)|\\+\\+|--)`)

// What GLSL itself has that gives the same for the same.
const known = RegExp(
  `^(?:${type}|abs|sign|floor|ceil|fract|mod|min|max|clamp|mix|step|smoothstep|sqrt|inversesqrt|pow|exp|log|` +
    'sin|cos|tan|asin|acos|atan|length|distance|dot|cross|normalize|reflect|transpose|inverse|radians)$',
)
const swizzle = /^(?:[xyzw]{1,4}|[rgba]{1,4}|[stpq]{1,4})$/

type Told = { text: string; needs: Set<string>; moves: boolean; base?: string }
/** What one place of a name is set to, and under which condition. */
type Set_ = Told & { place: string; on: string }
type Out = { name: string; type: string; how: string; count: number; array: boolean }
const wide = (t: string) => +(t.match(/\d/)?.[0] ?? 1) * (t.startsWith('mat') ? +t[3] : 1)

/** Both stages after `preprocess`, with less between them. `centred`: a dot is told what lies
 *  under the part of it that a triangle covers. */
export function leaner(
  vertex: string,
  fragment: string,
  centred = false,
): [vertex: string, fragment: string] {
  const span = bodyAt(vertex),
    seen = bodyAt(fragment)
  if (!span || !seen) return [vertex, fragment]
  const elsewhere = vertex.slice(0, span[0]) + vertex.slice(span[1])
  if (/\breturn\b/.test(vertex.slice(...span))) return [vertex, fragment]

  // ---- What there is
  const outs: Out[] = []
  const passing = /(?<=^|[;}\n])(\s*)((?:flat|smooth|centroid)\s+)?(in|out)\s+(\w+)\s+([^;(){}]+);/g
  for (const [, , how = '', way, t, names] of head(vertex).matchAll(passing))
    for (const n of way === 'out' ? names.split(',') : []) {
      const [, name, many] = n.trim().match(/^(\w+)\s*(?:\[\s*(\d+)\s*\])?$/) ?? []
      if (name) outs.push({ name, type: t, how: how.trim(), count: +(many ?? 1), array: !!many })
    }
  const uniforms = new Map<string, string>()
  for (const [text, t, names] of head(vertex).matchAll(/\buniform\s+(\w+)\s+([^;{]+);/g))
    if (!/sampler/.test(t))
      for (const n of names.split(','))
        uniforms.set(n.trim().replace(/\W.*/s, ''), `uniform ${t} ${n.trim()};`)
  // Where a finish chooses between parts by numbers of the whole draw, every statement counts
  // by itself, and is kept together with what it depends on.
  const list: string[] = [],
    under: string[] = []
  const still = (condition: string) =>
    (condition.match(/[A-Za-z_]\w*/g) ?? []).every(
      (word) =>
        uniforms.has(word) && !RegExp(`\\b(?:in|out)?\\s*\\w+\\s+${word}\\s*[,)]`).test(elsewhere),
    )
  const lay = (body: string, on: string) => {
    for (const s of statementsOf(body)) {
      const inside = conditionOf(s)
      if (inside && still(inside.condition)) {
        // The brackets stay where they were, with nothing in them that is read.
        list.push(inside.start)
        under.push(on)
        lay(inside.body, on ? `(${on})&&(${inside.condition})` : inside.condition)
        list.push('}')
        under.push(on)
      } else {
        list.push(s)
        under.push(on)
      }
    }
  }
  lay(vertex.slice(...span), '')
  /** Functions besides `main` that write a name, or call one that does. */
  const writers = (name: string) => {
    const found = new Set<string>()
    const parts = [...elsewhere.matchAll(/\b(\w+)\s*\([^;{}()]*\)\s*\{/g)].map((m) => {
      let to = m.index + m[0].length
      for (let deep = 1; deep && to < elsewhere.length; to++)
        deep += elsewhere[to] === '{' ? 1 : elsewhere[to] === '}' ? -1 : 0
      return [m[1], elsewhere.slice(m.index + m[0].length, to), m[0]] as const
    })
    for (let more = true; more;) {
      more = false
      for (const [fn, body] of parts)
        if (!found.has(fn) && (writes(name).test(body) || [...found].some((f) => calls(body, f)))) {
          found.add(fn)
          more = true
        }
    }
    for (const [fn, , top] of parts) if (/\b(?:in)?out\b/.test(top)) handing.add(fn)
    return found
  }
  const handing = new Set<string>()
  const calls = (text: string, fn: string) => RegExp(`\\b${fn}\\s*\\(`).test(text)
  const changes = new Map<string, number[]>()
  /** The statements that write a name. */
  const changesOf = (name: string) => {
    let found = changes.get(name)
    if (!found) {
      const by = writers(name),
        write = writes(name),
        // Declared without a value, it has none yet.
        word = RegExp(`\\b${name}\\b`)
      found = []
      list.forEach((s, i) => {
        if (
          write.test(s) ||
          [...by].some((f) => calls(s, f)) ||
          (word.test(s) && [...handing].some((f) => calls(s, f)))
        )
          found!.push(i)
      })
      changes.set(name, found)
    }
    return found
  }
  const last = (name: string, before: number) => {
    let at = -1
    for (const i of changesOf(name)) if (i < before) at = i
    return at
  }
  /** What a name was last set to, if that was done in one go. */
  const valueOf = (name: string, before: number) => {
    const at = last(name.replace(/\W.*/s, ''), before)
    const m = at < 0 ? null : list[at].match(whole)
    // Set in a part that is not always there, it counts only within that part.
    if (!m || m[1].replace(/\s/g, '') !== name || (under[at] && under[at] !== under[before])) return
    const node = parse(m[2])
    return node && { node, at }
  }
  /** All that a name may be in the end: what it is set to always, and then under conditions. */
  const endsOf = (name: string) => {
    const ends: { node: Node; at: number }[] = []
    for (const at of [...changesOf(name.replace(/\W.*/s, ''))].reverse()) {
      const m = list[at].match(whole)
      if (!m) return []
      if (m[1].replace(/\s/g, '') !== name) {
        // Another one of the same list.
        if (name.endsWith(']') && m[1].endsWith(']')) continue
        return []
      }
      const node = parse(m[2])
      if (!node) return []
      ends.unshift({ node, at })
      if (!under[at]) break
    }
    return ends
  }

  // ---- Places
  // A corner turned by matrices, the last first, each with the statement that set it.
  type Point = { by: string[]; from: string }
  const print = (n: Node, at: number): string => {
    if (n.is === 'number') return String(+n.text || n.text)
    if (n.is === 'name') return `${n.text}@${last(n.text, at)}`
    if (n.is === 'call') return `${n.name}(${n.args.map((a) => print(a, at))})`
    if (n.is === 'member') return `${print(n.of, at)}.${n.field}`
    if (n.is === 'index') return `${print(n.of, at)}[${print(n.at, at)}]`
    if (n.is === 'sign') return `${n.how}${print(n.of, at)}`
    return `(${print(n.a, at)}${n.how}${print(n.b, at)})`
  }
  const matrices = (n: Node, at: number): string[] =>
    n.is === 'sum' && n.how === '*'
      ? [...matrices(n.a, at), ...matrices(n.b, at)]
      : n.is === 'name' && n.text === 'modelViewMatrix'
        ? ['viewMatrix@-1', 'modelMatrix@-1']
        : [print(n, at)]
  // Follows plain copies to where a corner comes from.
  const origin = (n: Node, at: number): string => {
    if (n.is !== 'name') return print(n, at)
    const value = valueOf(n.text, at)
    return value?.node.is === 'name' ? origin(value.node, value.at) : `${n.text}@${last(n.text, at)}`
  }
  const pointOf = (n: Node, at: number): Point | undefined => {
    if (n.is === 'name') {
      const value = valueOf(n.text, at)
      return value && pointOf(value.node, value.at)
    }
    if (n.is === 'call')
      return n.name === 'vec4' &&
        n.args.length === 2 &&
        n.args[1].is === 'number' &&
        +n.args[1].text === 1
        ? { by: [], from: origin(n.args[0], at) }
        : undefined
    if (n.is !== 'sum' || n.how !== '*') return
    // a*b*c*v is read as ((a*b)*c)*v.
    const right = pointOf(n.b, at)
    return right && { by: [...matrices(n.a, at), ...right.by], from: right.from }
  }
  const same = (a?: Point, b?: Point) => !!a && !!b && a.from === b.from && a.by.join() === b.by.join()

  // The place that is drawn, seen from the eye. Something else may still move its depth.
  let eye: Point | undefined,
    seenAt = -1,
    deep = ''
  const drawn = changesOf('gl_Position').filter(
    (i) => !/^\s*(?:if\b[\s\S]*)?gl_Position\s*\.\s*z\s*[-+*/]?=/.test(list[i]),
  )
  if (drawn.length === 1) {
    const node = parse(list[drawn[0]].match(whole)?.[2] ?? '')
    if (
      node?.is === 'sum' &&
      node.how === '*' &&
      node.a.is === 'name' &&
      node.a.text === 'projectionMatrix'
    ) {
      eye = pointOf(node.b, drawn[0])
      deep = `dotDeep=(${list[drawn[0]].slice(list[drawn[0]].indexOf('*') + 1, -1)}).z;`
      seenAt = drawn[0]
    }
  }
  const shifted = changesOf('gl_Position').length > drawn.length
  const world = eye?.by[0] === 'viewMatrix@-1' ? { by: eye.by.slice(1), from: eye.from } : undefined
  if (!uniforms.has('projectionMatrix')) eye = undefined

  // ---- What a dot can work out
  const taken = new Set<string>()
  const plainOut = (name: string) => outs.find((o) => o.name === name && o.how !== 'flat' && !o.array)
  const facing = (() => {
    const at = last('vNormal', list.length)
    const node = plainOut('vNormal') && valueOf('vNormal', list.length)?.node
    return node?.is === 'call' && node.name === 'normalize' && node.args[0].is === 'name'
      ? { of: print(node.args[0], at), text: 'vNormal' }
      : undefined
  })()
  const seenIn = (name: string) => RegExp(`\\b${name}\\b`).test(fragment)
  function work(n: Node, at: number, how: string, bases = false): Told | undefined {
    const still = (text: string, ...from: Told[]): Told => ({
      text,
      needs: new Set(from.flatMap(({ needs }) => [...needs])),
      moves: from.some(({ moves }) => moves),
      base: from.find(({ base }) => base)?.base,
    })
    if (n.is === 'number') return still(n.text)
    // What asks for a spot that the triangle covers is not told the middle of the dot.
    if (n.is !== 'sign' && n.is !== 'member' && n.is !== 'index' && (centred || how !== 'centroid')) {
      const point = eye && pointOf(n, at)
      if (same(point, eye))
        return { text: 'vec4(dotPlace(),1.)', needs: new Set(['place']), moves: true }
      if (same(point, world))
        return { text: 'vec4(dotWorld(),1.)', needs: new Set(['world']), moves: true }
    }
    if (n.is === 'name') {
      if (uniforms.has(n.text) && !changesOf(n.text).length)
        return { text: n.text, needs: new Set([n.text]), moves: false }
      const out = plainOut(n.text)
      // As it leaves, and as the dot gets it.
      if (out && out.how === how && last(n.text, at) === last(n.text, list.length) && seenIn(n.text))
        return { text: n.text, needs: new Set(['out ' + n.text]), moves: true }
      const value = valueOf(n.text, at)
      if (value) {
        const found = work(value.node, value.at, how, bases)
        return found && still(`(${found.text})`, found)
      }
      // Anything else is known at the corner alone.
      if (!bases || last(n.text, at) !== last(n.text, list.length)) return
      const [, t] = elsewhere.match(RegExp(`\\b(vec[234])\\s+${n.text}\\s*;`)) ?? []
      return t
        ? { text: `dot_${n.text}`, needs: new Set(), moves: true, base: `${t} ${n.text}` }
        : undefined
    }
    if (n.is === 'member') {
      const of = work(n.of, at, how, bases)
      return of && (!of.moves || swizzle.test(n.field)) ? still(`${of.text}.${n.field}`, of) : undefined
    }
    if (n.is === 'index') {
      const of = work(n.of, at, how, bases),
        which = work(n.at, at, how, bases)
      return of && which && !of.moves && !which.moves
        ? still(`${of.text}[${which.text}]`, of, which)
        : undefined
    }
    if (n.is === 'sign') {
      const of = work(n.of, at, how, bases)
      return of && still(`(${n.how}${of.text})`, of)
    }
    if (n.is === 'sum') {
      const a = work(n.a, at, how, bases),
        b = work(n.b, at, how, bases)
      if (!a || !b || (a.base && b.base && a.base !== b.base)) return
      if ((n.how === '*' && a.moves && b.moves) || (n.how === '/' && b.moves)) return
      return still(`(${a.text}${n.how}${b.text})`, a, b)
    }
    // A facing that three turns back to the world. The dot has it, as the eye sees it.
    if (
      n.name === 'transformNormalByInverseViewMatrix' &&
      facing &&
      seenIn('vNormal') &&
      print(n.args[0], at) === facing.of &&
      print(n.args[1], at) === 'viewMatrix@-1'
    )
      return {
        text: '(vNormal*mat3(viewMatrix))',
        needs: new Set(['viewMatrix', 'out vNormal']),
        moves: true,
      }
    if (!known.test(n.name)) return
    const args = n.args.map((a) => work(a, at, how, bases))
    if (!args.every((a) => !!a)) return
    if (args.some(({ moves }) => moves) && !/^vec[234]$/.test(n.name)) return
    if (new Set(args.flatMap(({ base }) => base ?? [])).size > 1) return
    return still(`${n.name}(${args.map(({ text }) => text).join()})`, ...args)
  }
  /** How a dot sets it, or nothing if it cannot. */
  function setsOf(out: Out, bases = false) {
    const sets: Set_[] = []
    for (let i = 0; i < out.count; i++) {
      const place = out.name + (out.array ? `[${i}]` : '')
      const ends = endsOf(place)
      if (!ends.length) return
      for (const { node, at } of ends) {
        const told = work(node, at, out.how, bases)
        if (!told) return
        if (needsOf(told).has(out.name)) return
        for (const word of under[at].match(/[A-Za-z_]\w*/g) ?? []) told.needs.add(word)
        sets.push({ ...told, place, on: under[at] })
      }
    }
    return new Set(sets.flatMap(({ base }) => base ?? [])).size > 1 ? undefined : sets
  }
  const needsOf = ({ needs }: Told) => new Set([...needs].map((n) => n.replace('out ', '')))
  const made: { out: Out; told: Set_[] }[] = []
  const unmade: Out[] = []
  const unread = new Set<string>()
  for (const out of outs) {
    if (!seenIn(out.name)) {
      unread.add(out.name)
      continue
    }
    if (out.how === 'flat' || !/^(?:float|vec[234])$/.test(out.type)) continue
    const told = setsOf(out)
    if (told) {
      made.push({ out, told })
      taken.add(out.name)
    } else unmade.push(out)
  }
  // Coordinates of one kind, each stretched and moved in its own way.
  const kinds = new Map<string, { out: Out; told: Set_[] }[]>()
  for (const out of unmade) {
    if (out.array) continue
    const told = setsOf(out, true)
    const base = told?.find(({ base }) => base)?.base
    if (!told || !base) continue
    const key = `${out.how}|${base}`
    kinds.set(key, [...(kinds.get(key) ?? []), { out, told }])
  }
  let sent = '',
    tail = '',
    given = ''
  for (const [key, all] of kinds) {
    const [how, base] = key.split('|'),
      [t, name] = base.split(' ')
    if (all.reduce((n, { out }) => n + wide(out.type), 0) <= wide(t)) continue
    sent += `${how} out ${t} dot_${name};\n`
    given += `${how} in ${t} dot_${name};\n`
    tail += `dot_${name}=${name};`
    for (const one of all) {
      made.push(one)
      taken.add(one.out.name)
    }
  }
  if (!made.length && !unread.size) return [vertex, fragment]

  // ---- The new text
  const needs = new Set(made.flatMap(({ told }) => told.flatMap((x) => [...x.needs])))
  const placed = needs.has('place') || needs.has('world')
  if (placed) needs.add('projectionMatrix')
  if (needs.has('world')) needs.add('viewMatrix').add('cameraPosition')
  let ahead = ''
  for (const name of needs) {
    if (!uniforms.has(name) && name !== 'cameraPosition') continue
    if (RegExp(`\\buniform\\s+\\w+\\s+${name}\\b`).test(fragment)) continue
    const line = uniforms.get(name) ?? 'uniform vec3 cameraPosition;',
      struct = line.split(' ')[1]
    if (!RegExp(`\\bstruct\\s+${struct}\\b`).test(fragment))
      ahead += vertex.match(RegExp(`\\bstruct\\s+${struct}\\s*\\{[^}]*\\}\\s*;`))?.[0] ?? ''
    ahead += line + '\n'
  }
  // A leaf smaller than a dot may miss its middle, where its depth would only be a guess.
  // And a depth that was moved says nothing of the place.
  const told = centred || shifted
  if (placed) {
    ahead +=
      'uniform vec4 dotView;\nvec3 dotPlace_,dotWorld_;\nvec3 dotPlace(){return dotPlace_;}\nvec3 dotWorld(){return dotWorld_;}\n'
    if (told) {
      sent += 'out float dotDeep;\n'
      given += 'in float dotDeep;\n'
      list[seenAt] += deep
    }
  }
  const start = placed
    ? `
  {
    float away=${told ? 'projectionMatrix[2][3]*dotDeep+projectionMatrix[3][3]' : '1./gl_FragCoord.w'};
    dotPlace_.z=${
      told
        ? 'dotDeep'
        : `projectionMatrix[2][3]==0.
      ? (2.*gl_FragCoord.z-1.-projectionMatrix[3][2])/projectionMatrix[2][2]
      : away/projectionMatrix[2][3]`
    };
    vec2 at=((gl_FragCoord.xy-dotView.xy)*dotView.zw-1.)*away-projectionMatrix[2].xy*dotPlace_.z-projectionMatrix[3].xy;
    vec2 across=projectionMatrix[0].xy,up=projectionMatrix[1].xy;
    dotPlace_.xy=vec2(at.x*up.y-at.y*up.x,at.y*across.x-at.x*across.y)/(across.x*up.y-across.y*up.x);
    ${needs.has('world') ? 'dotWorld_=cameraPosition+dotPlace_*mat3(viewMatrix);' : ''}
  }
`
    : ''
  // What is read by another comes first.
  const inTurn: typeof made = []
  const put = (one: (typeof made)[number]) => {
    if (inTurn.includes(one)) return
    for (const { needs } of one.told)
      for (const other of made) if (other !== one && needs.has('out ' + other.out.name)) put(other)
    inTurn.push(one)
  }
  made.forEach(put)
  const sets = inTurn
    .flatMap(({ told }) => told.map(({ place, text, on }) => `${on && `if(${on})`}${place}=${text};\n`))
    .join('')
  const own = (name: string) => taken.has(name) || unread.has(name)
  const loosen = (text: string) =>
    text.replace(passing, (all, gap: string, how = '', way: string, t: string, names: string) => {
      const parts = names.split(',').map((n) => n.trim())
      const [mine, others] = [true, false].map((yes) =>
        parts.filter((n) => own(n.replace(/\W.*/s, '')) === yes),
      )
      if (!mine.length) return all
      return (
        `${gap}${t} ${mine.join()};` + (others.length ? `\n${how}${way} ${t} ${others.join()};` : '')
      )
    })
  const top = vertex.slice(0, span[0])
  // Everything is declared before the first function.
  const newVertex = sent + loosen(top) + list.join('') + tail + loosen(vertex.slice(span[1]))
  const newFragment =
    loosen(fragment.slice(0, seen[0])) +
    start +
    sets +
    fragment.slice(seen[0], seen[1]) +
    loosen(fragment.slice(seen[1]))
  return [newVertex, ahead + given + newFragment]
}
// The text outside of every function and struct.
function head(text: string) {
  let out = ''
  for (let i = 0, deep = 0; i < text.length; i++) {
    if (text[i] === '{') deep++
    if (!deep) out += text[i]
    if (text[i] === '}' && !--deep) out += '}'
  }
  return out
}
