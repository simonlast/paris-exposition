// Makes programs that stand in for several while a card that has never seen the fair makes
// those (src/marquetry/stands.ts). It takes finished texts, so whoever wrote a finish need not
// know of it, and each keeps its own sums: a number says whose are done.
import { statements } from '../../src/marquetry/blend.ts'
import { leaner } from '../../src/marquetry/dots.ts'
import { preprocess, toVulkan } from '../../src/marquetry/glsl.ts'
import { standKind } from '../../src/marquetry/stands.ts'
import { add, blendOf, fitted, parts, renamed, write } from './lay.ts'

const oneEach = (lines) =>
  lines.flatMap((line) => {
    if (!/^(?:\w+ )*(?:uniform|varying|attribute) [\w ,[\]]*,[\w ,[\]]*;$/.test(line)) return [line]
    const [first, ...more] = parts(line.slice(0, -1))
    const start = first.slice(0, first.lastIndexOf(' ', first.search(/ ?(\[.*)?$/) - 1))
    return [first, ...more.map((name) => `${start} ${name}`)].map((text) => text + ';')
  })
// The same words with the same gaps.
const tidy = (text) =>
  text
    .replace(/\s+/g, ' ')
    .replace(/ ?([(){}[\],;*/<>?:&|!=%^~]) ?/g, '$1')
    .replace(/(?<![-+e]) ?([-+]) ?(?![-+])/g, '$1')
const tidied = (line) =>
  line
    .split('\n')
    .map((part) =>
      tidy(part)
        .replace(/\{$/, ' {')
        .replace(/^else ?/, 'else '),
    )
    .join('\n')
const inStructs = (text, change) => text.replace(/struct\s+\w+\s*\{[^}]*\}/g, change)
const passes = /(^|;)(\s*)((?:flat|centroid|smooth)\s+)?(in|out)\s+(?=\w+\s+\w+\s*(?:\[[^\]]*\]\s*)?;)/gm

const written = (source) =>
  preprocess(source.replace(/^\s*#(?:version|extension)\b.*$/gm, ''), {
    GL_ES: '1',
    __VERSION__: '300',
    MARQUETRY: '1',
    highp: '',
    mediump: '',
    lowp: '',
    ...(/^\s*#extension\s+GL_ANGLE_multi_draw/m.test(source) && { GL_ANGLE_multi_draw: '1' }),
  })
/**
 * A text as statements, with every condition decided and every short name written out. What dots
 * work out by themselves (dots.ts) they do here already, so it is the same for one and for many.
 */
function statementsOf(own, corners) {
  let text = own
    .replace(/\bprecision\s+\w+\s*;/g, '')
    // Those that stand for several finishes already have a number of their own.
    .replace(/\bjoinedKind\b/g, 'ownKind')
    // Newer words for the same.
    .replace(passes, (all, end, gap, kind = '', way) =>
      corners && way === 'in'
        ? `${end}${gap}attribute `
        : !corners && way === 'out'
          ? all
          : `${end}${gap}${kind}varying `,
    )
  // A short name also changed what a structure calls its parts.
  text = inStructs(text, (all) => all.replace(/\bjoinedIn_color\b/g, 'color')).replace(
    /\.joinedIn_color\b/g,
    '.color',
  )
  // The card fills up what a colour lacks, so all of them have four numbers.
  const three = /attribute vec3 color\s*;/
  if (corners && three.test(text))
    text = text
      .replace(three, 'attribute vec4 color;')
      .replace(/struct\s+\w+\s*\{[^}]*\}|(?<![.\w]|attribute vec4 )color\b/g, (all) =>
        all === 'color' ? 'color.xyz' : all,
      )
  return oneEach(statements(text, new Map(), new Set()).map(tidied))
}
const count = (lines, what) => lines.filter((line) => what.test(line)).length
/** Pictures in the dots, numbers from corner to dot, and attributes. */
const roomOf = (v, f) => [
  count(f, /^uniform .*sampler/),
  count(f, /^(?:\w+ )*varying /),
  count(v, /^attribute /),
]
// A card has at least so much of each.
const roomy = [16, 26, 14]

/**
 * `programs`: the texts of each and the names of its shaders. The dots of one that stands in for
 * several have at most `longest` letters, as all wait for the longest, and at most `most`
 * statements differ from one to the next.
 */
export function together(programs, { longest = 110000, most = 400 } = {}) {
  const known = new Map()
  for (const { named, vertex, fragment } of programs) {
    if (known.has(named) || /^[ \t]*#define FINISH_AT_CORNERS\b/m.test(vertex + '\n' + fragment))
      continue
    if (/\blayout\s*\(\s*std140/.test(vertex + fragment)) continue
    // What must be the same for all: where a dot is asked, and what it writes to.
    const centroid = /^\s*#pragma centroid\b/m.test(vertex + '\n' + fragment)
    const [corners, dots] = leaner(written(vertex), written(fragment), centroid)
    const v = statementsOf(corners, true),
      f = statementsOf(dots, false)
    // A dot whose depth some say for themselves would have none with the others.
    const deep = f.some((line) => /\bgl_FragDepth\b/.test(line))
    // Near is 1 where a camera's matrix is seen to place the corners (`turning` in glsl.ts), and
    // far off that only holds if it is so for all.
    const turns = toVulkan(vertex, fragment).stages[0].includes('bool sees=')
    const place = [
      centroid,
      deep,
      turns,
      ...f.filter((line) => /^(?:layout\([^)]*\) ?)?out /.test(line)),
    ].join()
    known.set(named, { named, v, f, place, centroid, room: roomOf(v, f) })
  }
  const list = []
  // The plainest first, and each beside those that it adds least to.
  for (const one of [...known.values()].sort((a, b) => a.f.length - b.f.length)) {
    const { v, f, place, centroid, room, named } = one
    const tops = [...blendOf(v).tops, ...blendOf(f).tops]
    let best
    for (const at of list) {
      if (at.place !== place || at.kinds.length === 30) continue
      const called = fitted([...at.v.tops, ...at.f.tops], tops)
      if (!called) continue
      const beside = (blend, lines) => {
        const own = renamed(lines, called)
        return add(blend, renamed(own, fitted(blend.tops, blendOf(own).tops, true)), most)
      }
      const both = beside(at.v, v),
        dots = both && beside(at.f, f)
      if (!dots) continue
      const texts = [write(both), write(dots)]
      if (!texts[0] || !texts[1] || texts[1].length > longest) continue
      const kinds = [...at.kinds, { named, called, room }]
      const needs = roomOf(texts[0].split('\n'), texts[1].split('\n'))
      if (needs.some((n, i) => n > Math.max(roomy[i], ...kinds.map((k) => k.room[i])))) continue
      const adds = texts[1].length - at.long
      if (!best || adds < best.adds)
        best = { at, adds, to: { v: both, f: dots, kinds, texts, long: texts[1].length } }
    }
    if (best) Object.assign(best.at, best.to)
    else
      list.push({
        place,
        centroid,
        v: blendOf(v),
        f: blendOf(f),
        kinds: [{ named, called: new Map(), room }],
        long: f.join('\n').length,
      })
  }
  return list
    .filter(({ texts }) => texts)
    .map(({ texts: [vertex, fragment], kinds, centroid }) => {
      const head = (more) => `#version 300 es\n${centroid ? '#pragma centroid\n' : ''}${more}\n`
      const text = (own) => own.replace(/\bjoinedKind\b/g, standKind)
      return {
        texts: [
          head('#define varying out\n#define attribute in') + text(vertex),
          head('#pragma leaned\n#define varying in') + text(fragment),
        ],
        for: Object.fromEntries(
          kinds.map(({ named, called }, kind) => {
            const all = new Map(called)
            all.set('joinedKind', all.get('ownKind') ?? 'ownKind')
            return [named, [kind, Object.fromEntries(all)]]
          }),
        ),
      }
    })
}
