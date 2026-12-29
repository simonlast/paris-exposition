// Makes programs that stand in for several while a card that has never seen the fair makes
// those (src/marquetry/stands.ts). It takes finished texts, so whoever wrote a finish need not
// know of it, and each keeps its own sums: a number says whose are done.
import { statements } from '../../src/marquetry/blend.ts'
import { leaner } from '../../src/marquetry/dots.ts'
import { preprocess, toVulkan } from '../../src/marquetry/glsl.ts'
import { standKind } from '../../src/marquetry/stands.ts'
import { add, blendOf, fitted, parts, renamed, reworded, write } from './lay.ts'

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
const passes = /(^|;)(\s*)((?:flat|centroid|smooth)\s+)?(in|out)\s+(?=\w+\s+\w[\w\s,[\]]*;)/gm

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
  const lines = oneEach(statements(text, new Map(), new Set()).map(tidied))
  // An attribute that nobody reads would take a place all the same.
  const words = new Map()
  for (const line of lines)
    for (const word of line.match(/[A-Za-z_]\w*/g) ?? []) words.set(word, (words.get(word) ?? 0) + 1)
  return lines.filter((line) => words.get(/^attribute \w+ (\w+)/.exec(line)?.[1]) !== 1)
}
/**
 * Gives every picture a name that nothing else has: where a number of one finish goes by the name
 * of a picture of another, nobody could tell them apart (glsl.ts).
 */
const asPicture = (name) => name + 'Picture'
function withPictures(lines, names) {
  let deep = 0,
    own = new Set()
  // What a function is given goes by its own name there.
  const given = lines.map((line) => {
    if (!deep) own = new Set([...line.matchAll(/\bsampler\w+ (\w+)[,)]/g)].map(([, name]) => name))
    deep += (line.match(/\{/g)?.length ?? 0) - (line.match(/\}/g)?.length ?? 0)
    return own
  })
  return reworded(lines, (word, i) => (names.has(word) && !given[i].has(word) ? asPicture(word) : word))
}
const count = (lines, what) => lines.filter((line) => what.test(line)).length
/** Pictures in the dots, numbers from corner to dot, and attributes. */
const roomOf = (v, f) => [
  count(f, /^uniform .*sampler/),
  count(f, /^(?:\w+ )*varying /),
  // A matrix takes a place for each of its columns.
  v.reduce(
    (sum, line) =>
      sum +
      (/^attribute (?:mat([234]))?/
        .exec(line)
        ?.slice(1)
        .map((n) => +(n ?? 1))[0] ?? 0),
    0,
  ),
]
// A card has at least so much of each.
const roomy = [16, 26, 16]

/**
 * `programs`: the texts of each and the names of its shaders. The dots of one that stands in for
 * several have at most `longest` letters, as all wait for the longest, and at most `most`
 * statements differ from one to the next.
 */
export function together(programs, { longest = 150000, most = 700 } = {}) {
  const known = new Map()
  for (const { named, vertex, fragment } of programs) {
    if (known.has(named) || /^[ \t]*#define FINISH_AT_CORNERS\b/m.test(vertex + '\n' + fragment))
      continue
    if (/\blayout\s*\(\s*std140/.test(vertex + fragment)) continue
    // What must be the same for all: where a dot is asked, and what it writes to.
    const centroid = /^\s*#pragma centroid\b/m.test(vertex + '\n' + fragment)
    const [corners, dots] = leaner(written(vertex), written(fragment), centroid)
    const both = [statementsOf(corners, true), statementsOf(dots, false)]
    const pictures = new Set(
      both.flat().flatMap((line) => /^uniform \w*sampler\w+ (\w+)/.exec(line)?.[1] ?? []),
    )
    const [v, f] = both.map((lines) => withPictures(lines, pictures))
    // A dot whose depth some say for themselves would have none with the others.
    const deep = f.some((line) => /\bgl_FragDepth\b/.test(line))
    // Near is 1 where a camera's matrix is seen to place the corners (`turning` in glsl.ts), and
    // far off that only holds if it is so for all.
    const { stages, reflection } = toVulkan(vertex, fragment)
    const turns = stages[0].includes('bool sees=')
    // Whoever asks which draw of a list it is can't be drawn one by one, with only what shows.
    const place = [
      centroid,
      deep,
      turns,
      reflection.lists,
      ...f.filter((line) => /^(?:layout\([^)]*\) ?)?out /.test(line)),
    ].join()
    known.set(named, { named, pictures, v, f, place, centroid, room: roomOf(v, f) })
  }
  const list = []
  // The plainest first, and each beside those that it adds least to.
  for (const one of [...known.values()].sort((a, b) => a.f.length - b.f.length)) {
    const { v, f, place, centroid, room, named, pictures } = one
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
      const kinds = [...at.kinds, { named, pictures, called, room }]
      const needs = roomOf(texts[0].split('\n'), texts[1].split('\n'))
      if (needs.some((n, i) => n > (i === 2 ? 16 : Math.max(roomy[i], ...kinds.map((k) => k.room[i])))))
        continue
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
        kinds: [{ named, pictures, called: new Map(), room }],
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
          kinds.map(({ named, pictures, called }, kind) => {
            const all = new Map(called)
            for (const name of pictures) {
              const own = asPicture(name)
              all.set(name, all.get(own) ?? own)
              all.delete(own)
            }
            all.set('joinedKind', all.get('ownKind') ?? 'ownKind')
            return [named, [kind, Object.fromEntries(all)]]
          }),
        ),
      }
    })
}
