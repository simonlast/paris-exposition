import * as T from 'three'
import { unzip } from '../loading/arrive.ts'
import { softTone, walking } from './air.ts'
import { crownsFile, lightKept } from './name.ts'

// The light on the leaves of every tree, traced ahead (tools/light/air/crowns.py). A small block for each
// tree, in the space of the tree itself, so the wind moves the leaf and not its light. Three numbers of a cell
// are the light a leaf there takes on both its sides, but for the sun's own. The fourth is how much of the sun
// gets past everything but this crown, whose own depth a leaf knows (`beam` in src/plants/treeCrown.ts).
const abreast = 32
/** Where the light lies on the card, and how many cells a block has. */
export const crownLight = {
  crownBlocks: {
    value: new T.Data3DTexture(new Uint8Array(4), 1, 1, 1),
  },
  crownCells: { value: new T.Vector3(1, 1, 1) },
  /** Whether the sun stands where it was traced from. Elsewhere the shadow maps answer for the leaves. */
  crownSun: { value: 1 },
  softTone,
}
crownLight.crownBlocks.value.needsUpdate = true
const blocks = new Map<string, number>()
const boxes = new Map<number, { crownLow: T.IUniform<T.Vector3>; crownSize: T.IUniform<T.Vector3> }>()
let waiting: (() => void)[] | undefined = []
let some = false

/** Calls back once light is there, or at once if it is, and again when that of further trees has come. */
export function whenCrownsLit(then: () => void) {
  waiting?.push(then)
  if (some) then()
}

/** What a leaf of this form asks the light with. */
export function crownUniforms(form: number) {
  if (!boxes.has(form))
    boxes.set(form, {
      crownLow: { value: new T.Vector3() },
      crownSize: { value: new T.Vector3(1, 1, 1) },
    })
  return { ...crownLight, ...boxes.get(form)!, walking }
}

/** The number of a tree's block, from 1, or 0 for one whose light is not there. */
export function litBlock(x: number, z: number) {
  // The tracer had these places as short floats, so the last centimetre may differ.
  for (const dx of [0, -1, 1])
    for (const dz of [0, -1, 1]) {
      const found = blocks.get(Math.round(x * 100) + dx + ',' + (Math.round(z * 100) + dz))
      if (found) return found
    }
  return 0
}

/** The file: how many trees and forms, and the cells along each side. The name and the box of each form. The
 * place of each tree in centimetres. Then each of the four numbers for all cells of all trees. The highest bit
 * of the first word says that the first and the third are told as what they are more than the second
 * (`crownParts` in tools/packedFiles.mjs). With `into`, the trees of this file follow the first `from` there. */
export function readCrowns(file: ArrayBuffer, total?: number, from = 0, into?: Uint8Array<ArrayBuffer>) {
  const [first, forms, x, y, z] = new Int32Array(file, 0, 5)
  const trees = first & 0x7fffffff,
    less = first < 0
  let at = 20
  const names = new Int32Array(file, at, forms)
  const sides = new Float32Array(file, (at += 4 * forms), 6 * forms)
  const places = new Int32Array(file, (at += 24 * forms), 2 * trees)
  const cells = new Uint8Array(file, (at += 8 * trees), 4 * trees * x * y * z)
  const size = [abreast * z, Math.ceil((total ?? trees) / abreast) * y, x]
  const all = into ?? new Uint8Array(4 * size[0] * size[1] * size[2])
  const each = trees * x * y * z
  for (let i = from, n = 0; i < from + trees; i++)
    for (let a = 0; a < x; a++)
      for (let b = 0; b < y; b++)
        for (let c = 0; c < z; c++, n++) {
          const to =
            4 * ((a * size[1] + Math.floor(i / abreast) * y + b) * size[0] + (i % abreast) * z + c)
          for (let k = 0; k < 4; k++) all[to + k] = cells[k * each + n]
          if (!less) continue
          all[to] += all[to + 1]
          all[to + 2] += all[to + 1]
        }
  return { cells: [x, y, z], size, all, places, names, sides }
}

/** With `parts`, what the entrance shows comes first, and the others after `rest`. That is not waited for. */
export async function loadCrownLight(parts: CrownPart[] = [], rest?: Promise<unknown>) {
  if (!lightKept) return
  const [first, ...others] = parts.length ? parts : [{ url: crownsFile, trees: 0 }]
  const total = parts.reduce((sum, { trees }) => sum + trees, 0) || undefined
  const { cells, size, all, places, names, sides } = readCrowns((await unzip(first.url)).buffer, total)
  const map = new T.Data3DTexture(all, size[0], size[1], size[2])
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  crownLight.crownBlocks.value.dispose()
  crownLight.crownBlocks.value = map
  crownLight.crownCells.value.fromArray(cells)
  const number = (places: Int32Array, from: number) => {
    for (let i = 0; i < places.length / 2; i++)
      blocks.set(places[2 * i] + ',' + places[2 * i + 1], from + i + 1)
  }
  number(places, 0)
  names.forEach((form, i) => {
    const { crownLow, crownSize } = crownUniforms(form)
    crownLow.value.fromArray(sides, 6 * i)
    crownSize.value.fromArray(sides, 6 * i + 3).sub(crownLow.value)
  })
  const tell = () => {
    some = true
    for (const then of waiting ?? []) then()
    window.dispatchEvent(new Event('picture'))
  }
  tell()
  const further = async () => {
    let from = first.trees
    for (const { url, trees } of others) {
      number(readCrowns((await unzip(url)).buffer, total, from, all).places, from)
      from += trees
      map.needsUpdate = true
      tell()
    }
    waiting = undefined
  }
  const came = Promise.resolve(others.length ? rest : undefined)
    .then(further)
    .catch((error) => console.warn('No light on the leaves of further trees', error))
  if (!rest) await came
}
/** A file with the light of some trees, and of how many. */
export type CrownPart = { url: string; trees: number }

/** What the block of a tree has at `p`, in the space of that tree. */
export const crownCellsGLSL = `
uniform highp sampler3D crownBlocks;
uniform vec3 crownCells,crownLow,crownSize;
vec4 crownCellsAt(vec3 p,float block){
  vec3 at=clamp((p-crownLow)/crownSize*crownCells,vec3(.5),crownCells-.5);
  float i=block-1.;
  at.yz+=vec2(floor(i/${abreast}.)*crownCells.y,mod(i,${abreast}.)*crownCells.z);
  return textureLod(crownBlocks,at.zyx/vec3(textureSize(crownBlocks,0)),0.);
}
`
/** For the vertex of a leaf: the light at `p`, in the space of tree number `block`, as logarithms. The
 * sun is -1 where only the maps know it, and -2 where there is no traced light at all. */
export const crownLightGLSL = `
${crownCellsGLSL}
uniform float walking,crownSun;
vec4 crownLit(vec3 p,float block){
  if(block<1.||walking<.5) return vec4(0.,0.,0.,-2.);
  vec4 got=crownCellsAt(p,block);
  return vec4(got.rgb*12.-9.,crownSun>0.?got.a:-1.);
}
`
