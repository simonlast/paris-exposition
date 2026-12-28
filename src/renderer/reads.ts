// How a finish reads its pictures, found in the text of its shader.
import * as T from 'three'
import { whole } from '../marquetry/blend.ts'

export const slots = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'bumpMap',
  'aoMap',
  'emissiveMap',
] as const
export type Slot = (typeof slots)[number]
/** The slot whose coordinates are used, and how many times over. */
export type Read = { by: Slot; times: number }
export type Reads = {
  /** How a slot or a picture of the finish's own is read, or nothing if that cannot be told. */
  how: (name: string) => Read[] | undefined
  /** Pictures that the finish brings itself, and by what name it reads them, if it tells. */
  others: Map<T.Texture, string | undefined>
}
type Code = { vertexShader: string; fragmentShader: string }

const varying = (slot: Slot) =>
  slot === 'map' ? 'vMapUv' : `v${slot[0].toUpperCase()}${slot.slice(1)}Uv`
const plain = (text: string) =>
  whole(text)
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, '')

// The text up to the bracket that closes the one before it.
function closed(text: string, from: number) {
  let deep = 1,
    at = from
  for (; at < text.length && deep; at++) {
    if (text[at] === '(' || text[at] === '{') deep++
    if (text[at] === ')' || text[at] === '}') deep--
  }
  return text.slice(from, at - 1)
}
// Without the functions that call one of their own arguments by this name. Looked for from the argument
// on: from the name of the function on, every word of the text would be one to try.
export function without(text: string, name: string) {
  const own = new RegExp(`sampler\\w*\\s+${name}\\b[^(){}]*\\)\\s*\\{`, 'g')
  for (let found = own.exec(text); found; found = own.exec(text)) {
    let open = found.index - 1
    while (open >= 0 && !'(){}'.includes(text[open])) open--
    let from = open
    while (/\s/.test(text[from - 1] ?? '')) from--
    const end = from
    while (/\w/.test(text[from - 1] ?? '')) from--
    if (text[open] !== '(' || from === end) continue
    const start = found.index + found[0].length
    text = text.slice(0, from) + text.slice(start + closed(text, start).length + 1)
    own.lastIndex = from
  }
  return text
}
const number = /^\.?\d[\d.]*$/
// How many times over a coordinate is read: a varying, times or over numbers, with
// anything small and fixed added.
function timesOf(text: string): Read | undefined {
  const [first, ...more] = text.replace(/\s+/g, '').split(/(?=[*/+-])/)
  const by = slots.find((slot) => varying(slot) === first)
  if (!by) return
  let times = 1,
    added = false
  for (const part of more) {
    const rest = part.slice(1)
    if (part[0] === '+' || part[0] === '-') {
      if (!/^(dSTd[xy]|vec2\([-\d.,]*\)?|\.?\d[\d.]*)/.test(rest)) return
      added = true
    } else if (added || !number.test(rest)) return
    else times *= part[0] === '*' ? +rest : 1 / +rest
  }
  return { by, times }
}

// Coordinates that a finish makes itself.
function own(vertex: string, fragment: string, name: string) {
  const set = [...vertex.matchAll(new RegExp(`\\b${name}(?:\\.\\w+)?\\s*([-+*/]?)=([^;]*);`, 'g'))]
  return (
    /#define\s+uv\b|\b(?:vec2|vec3)\s+uv\s*=/.test(vertex) ||
    set.some(([, how, what]) => how !== '+' && !/^\s*\(\s*\w+Transform\s*\*\s*vec3\(/.test(what)) ||
    new RegExp(`\\b${name}(?:\\.\\w+)?\\s*[-+*/]?=[^=]`).test(fragment)
  )
}
// Hundreds of finishes share a few dozen texts. Yet each writes its own copy of some 70 KB, so
// they are let go too, and written again should anybody still ask.
export function forgetTexts() {
  texts.clear()
  for (const forget of written) forget()
  written.clear()
}
const written = new Set<() => void>()
/** What two texts tell together, worked out once for every slot that is asked for. */
type Known = { vertex: string; fragment: string; slots: Map<string, Read[] | undefined> }
const texts = new Map<string, Map<string, Known>>()
function knownOf({ vertexShader, fragmentShader }: Code) {
  let beside = texts.get(vertexShader)
  if (!beside) texts.set(vertexShader, (beside = new Map()))
  let known = beside.get(fragmentShader)
  if (!known) {
    known = { vertex: plain(vertexShader), fragment: plain(fragmentShader), slots: new Map() }
    beside.set(fragmentShader, known)
  }
  return known
}
export function readsOf(code: Code, slot: string): Read[] | undefined {
  const { vertex, fragment, slots } = knownOf(code)
  if (!slots.has(slot)) slots.set(slot, find(vertex, fragment, slot))
  return slots.get(slot)
}
function find(vertex: string, fragment: string, slot: string): Read[] | undefined {
  const named = new RegExp(`\\b${slot}\\b`, 'g')
  if (named.test(vertex)) return
  const text = without(fragment, slot).replace(
    new RegExp(`uniform\\s+(?:\\w+\\s+)?sampler2D\\s+${slot}\\s*;`, 'g'),
    '',
  )
  const list: Read[] = []
  for (const { index } of text.matchAll(named)) {
    const call = /\btexture(?:2D)?\s*\(\s*$/.exec(text.slice(Math.max(0, index - 40), index))
    const rest = /^\s*,/.exec(text.slice(index + slot.length, index + slot.length + 40))
    const read = call && rest && timesOf(closed(text, index + slot.length + rest[0].length))
    if (!read || own(vertex, fragment, varying(read.by))) return
    list.push(read)
  }
  return list
}

const told = new WeakMap<T.Material, Reads>()
export function reads(material: T.Material): Reads {
  let answer = told.get(material)
  if (answer) return answer
  const others: Reads['others'] = new Map()
  const take = (uniforms: Record<string, T.IUniform>) => {
    for (const [name, { value }] of Object.entries(uniforms))
      for (const one of [value].flat())
        if (one instanceof T.Texture)
          // One of a list, or under two names, is not looked for.
          others.set(one, one === value && !others.has(one) ? name : undefined)
  }
  answer = { how: () => undefined, others }
  if (material instanceof T.ShaderMaterial) take(material.uniforms)
  else if (material instanceof T.MeshStandardMaterial) {
    let kept: Code | undefined
    const write = () => {
      const { vertexShader, fragmentShader } = T.ShaderLib.physical
      const shader = { vertexShader, fragmentShader, uniforms: {}, defines: {} }
      material.onBeforeCompile(shader as never, undefined as never)
      written.add(() => (kept = undefined))
      kept = { vertexShader: shader.vertexShader, fragmentShader: shader.fragmentShader }
      return shader
    }
    take(write().uniforms)
    const known = new Map<string, Read[] | undefined>()
    answer.how = (slot) => {
      if (!known.has(slot)) known.set(slot, readsOf(kept ?? write(), slot))
      return known.get(slot)
    }
  }
  told.set(material, answer)
  return answer
}
