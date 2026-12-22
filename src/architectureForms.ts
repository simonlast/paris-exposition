import * as T from 'three'
import { loadDisplay } from './gantDisplay.ts'
import { reliefTemplate } from './kit.ts'
import { loadCeiling } from './south/laliqueCeiling.ts'

// Fixed catalogue of expensive, immutable kit shapes. All retain
// their original draw groups, vertex order, precision and per-face seams.
export const forms = [
  ['primavera-entry', '', 'uv'],
  ['boat-arch', 'Amours arch', 'uv'],
  ['amours-trough-1', 'amours-trough', 'uv'],
  ['amours-trough1', 'amours-trough', 'uv'],
  ['delices-skin', 'Délices paint', 'finish'],
  ['delices-net', 'Délices net', 'wire'],
  ['primavera-vent', '', 'uv'],
  ['primavera-void', '', 'uv'],
  ['boat-hull', '', 'uv'],
  ['maumejean-head', '', 'uv'],
  ['maumejean-sash', '', 'uv'],
  ['japan-gable', '', 'uv'],
  ['amours-net', 'amours-net', 'wire'],
  ['boat-bow', 'Poiret bow', 'deck'],
  ['delices-cords', 'Délices cords', 'tube'],
  ['poiret-arm', 'Poiret arm', 'tube'],
  ['boat-line0.15', '', 'tube'],
] as const

export function decodeForms(data: ArrayBuffer) {
  const words = new Uint32Array(data)
  let i = 0
  if (words[i++] !== 0x314d5246) throw Error('Unknown architecture pack')
  const result = new Map<string, T.BufferGeometry>()
  for (const [key, name, chart] of forms) {
    const n = words[i++],
      indices = words[i++],
      groups = words[i++]
    const indexed = chart === 'finish' || chart === 'tube'
    if (!n || groups > n || indices % 3 || indexed !== !!indices)
      throw Error('Invalid architecture form ' + key)
    const g = new T.BufferGeometry()
    g.name = name
    for (let j = 0; j < groups; j++) g.addGroup(words[i++], words[i++], words[i++])
    const floats = (label: string, size: number) => {
      g.setAttribute(label, new T.BufferAttribute(new Float32Array(data, i * 4, n * size), size))
      i += n * size
    }
    floats('position', 3)
    if (chart === 'uv') floats('uv', 2)
    floats('normal', 3)
    if (chart === 'tube') floats('uv', 2)
    if (chart === 'deck') {
      floats('uv', 2)
      g.setAttribute('color', new T.BufferAttribute(new Uint8Array(data, i * 4, n * 3), 3, true))
      i += Math.ceil((n * 3) / 4)
    }
    if (chart === 'wire') floats('wire', 4)
    if (chart === 'finish') {
      g.setAttribute('finish', new T.BufferAttribute(new Uint8Array(data, i * 4, n), 1))
      i += Math.ceil(n / 4)
    }
    if (indices) {
      g.setIndex(new T.BufferAttribute(new Uint16Array(data, i * 4, indices), 1))
      i += Math.ceil(indices / 2)
    }
    if (key === 'primavera-entry') g.computeBoundingBox()
    result.set(key, g)
  }
  if (i !== words.length) throw Error('Trailing data in architecture pack')
  return result
}

// The procedural builders remain authoritative for research and generation.
// A missing or invalid asset must reject the normal startup path.
export async function loadForms() {
  const [response] = await Promise.all([
    fetch(new URL('./architecture.bin', import.meta.url)),
    loadDisplay(),
    loadCeiling(),
  ])
  if (!response.ok || !response.body) throw Error('Cannot load architecture pack')
  const bytes = await new Response(
    response.body.pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer()
  for (const [key, shape] of decodeForms(bytes)) reliefTemplate(key, shape)
}
