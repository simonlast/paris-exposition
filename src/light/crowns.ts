import * as T from 'three'
import { unzip } from '../loading/arrive.ts'
import { fineUniforms } from '../renderer/fine.ts'
import { surfacesName, crownsFile } from './name.ts'

// The light on the leaves of every tree, traced ahead (tools/light/surfaces/crowns.py). A small block for each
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
}
crownLight.crownBlocks.value.needsUpdate = true
const blocks = new Map<string, number>()
const boxes = new Map<number, { crownLow: T.IUniform<T.Vector3>; crownSize: T.IUniform<T.Vector3> }>()
let waiting: (() => void)[] | undefined = []

/** Calls back once the light is there, or at once if it is. */
export const whenCrownsLit = (then: () => void) => void (waiting ? waiting.push(then) : then())

/** What a leaf of this form asks the light with. */
export function crownUniforms(form: number) {
  if (!boxes.has(form))
    boxes.set(form, {
      crownLow: { value: new T.Vector3() },
      crownSize: { value: new T.Vector3(1, 1, 1) },
    })
  return { ...crownLight, ...boxes.get(form)!, fineOn: fineUniforms.fineOn }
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
 * place of each tree in centimetres. Then each of the four numbers for all cells of all trees. */
export function readCrowns(file: ArrayBuffer) {
  const [trees, forms, x, y, z] = new Int32Array(file, 0, 5)
  let at = 20
  const names = new Int32Array(file, at, forms)
  const sides = new Float32Array(file, (at += 4 * forms), 6 * forms)
  const places = new Int32Array(file, (at += 24 * forms), 2 * trees)
  const cells = new Uint8Array(file, (at += 8 * trees), 4 * trees * x * y * z)
  const size = [abreast * z, Math.ceil(trees / abreast) * y, x]
  const all = new Uint8Array(4 * size[0] * size[1] * size[2])
  const each = trees * x * y * z
  for (let i = 0, from = 0; i < trees; i++)
    for (let a = 0; a < x; a++)
      for (let b = 0; b < y; b++)
        for (let c = 0; c < z; c++, from++) {
          const to =
            4 * ((a * size[1] + Math.floor(i / abreast) * y + b) * size[0] + (i % abreast) * z + c)
          for (let k = 0; k < 4; k++) all[to + k] = cells[k * each + from]
        }
  return { cells: [x, y, z], size, all, places, names, sides }
}

export async function loadCrownLight() {
  if (!surfacesName) return
  const { cells, size, all, places, names, sides } = readCrowns((await unzip(crownsFile)).buffer)
  const map = new T.Data3DTexture(all, size[0], size[1], size[2])
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  crownLight.crownBlocks.value.dispose()
  crownLight.crownBlocks.value = map
  crownLight.crownCells.value.fromArray(cells)
  for (let i = 0; i < places.length / 2; i++) blocks.set(places[2 * i] + ',' + places[2 * i + 1], i + 1)
  names.forEach((form, i) => {
    const { crownLow, crownSize } = crownUniforms(form)
    crownLow.value.fromArray(sides, 6 * i)
    crownSize.value.fromArray(sides, 6 * i + 3).sub(crownLow.value)
  })
  for (const then of waiting ?? []) then()
  waiting = undefined
  window.dispatchEvent(new Event('picture'))
}

/** For the vertex of a leaf: the light at `p`, in the space of tree number `block`, as logarithms, or a sun of -1. */
export const crownLightGLSL = `
uniform highp sampler3D crownBlocks;
uniform vec3 crownCells,crownLow,crownSize;
uniform float fineOn;
vec4 crownLit(vec3 p,float block){
  if(block<1.||fineOn<.5) return vec4(0.,0.,0.,-1.);
  vec3 at=clamp((p-crownLow)/crownSize*crownCells,vec3(.5),crownCells-.5);
  float i=block-1.;
  at.yz+=vec2(floor(i/${abreast}.)*crownCells.y,mod(i,${abreast}.)*crownCells.z);
  vec4 got=textureLod(crownBlocks,at.zyx/vec3(textureSize(crownBlocks,0)),0.);
  return vec4(got.rgb*12.-9.,got.a);
}
`
