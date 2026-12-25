import * as T from 'three'

// How much of the walk's sun gets past everything else to the leaves of each tree. A leaf knows
// its own crown (`beam` in src/plants/treeCrown.ts). What stands outside it, other crowns and buildings,
// changes slowly from leaf to leaf, so a small block for each tree says it, in the space of the
// tree itself: the wind moves the leaf and not its light. tools/light/fine/crowns.py traces it.
export const crownGrid = [12, 10, 12]
/** The block reaches this much past the crown, whose leaves sway and hang out. */
const past = [1.15, 1.1, 1.15]
const abreast = 32
const [across, up, deep] = crownGrid

export const crownSun = {
  value: new T.Data3DTexture(new Uint8Array([255]), 1, 1, 1) as T.Data3DTexture,
}
crownSun.value.format = T.RedFormat
crownSun.value.needsUpdate = true
const blocks = new Map<string, number>()
let told: (() => void)[] | undefined = []

/** The number of a tree's block, from 1, or 0 while it is not known. */
export function crownBlock(x: number, z: number) {
  // The tracer had these places as short floats, so the last centimetre may differ.
  for (const dx of [0, -1, 1])
    for (const dz of [0, -1, 1]) {
      const found = blocks.get(Math.round(x * 100) + dx + ',' + (Math.round(z * 100) + dz))
      if (found) return found
    }
  return 0
}
/** Calls back once the blocks are there, or at once if they are. */
export const whenCrowns = (then: () => void) => void (told ? told.push(then) : then())

/** The file: how many trees, two numbers for the place of each, in centimetres, then the blocks. */
export async function loadCrowns(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw Error(`${url}: ${response.status}`)
  const raw = response.body!.pipeThrough(new DecompressionStream('gzip'))
  const file = await new Response(raw).arrayBuffer()
  const [many] = new Int32Array(file, 0, 1)
  const at = new Int32Array(file, 4, 2 * many)
  const cells = new Uint8Array(file, 4 + 8 * many)
  const size = [abreast * deep, Math.ceil(many / abreast) * up, across]
  const all = new Uint8Array(size[0] * size[1] * size[2])
  for (let i = 0, from = 0; i < many; i++) {
    blocks.set(at[2 * i] + ',' + at[2 * i + 1], i + 1)
    for (let x = 0; x < across; x++)
      for (let y = 0; y < up; y++, from += deep)
        all.set(
          cells.subarray(from, from + deep),
          (x * size[1] + Math.floor(i / abreast) * up + y) * size[0] + (i % abreast) * deep,
        )
  }
  const map = new T.Data3DTexture(all, size[0], size[1], size[2])
  map.format = T.RedFormat
  map.magFilter = map.minFilter = T.LinearFilter
  map.unpackAlignment = 1
  map.needsUpdate = true
  crownSun.value.dispose()
  crownSun.value = map
  for (const then of told ?? []) then()
  told = undefined
  window.dispatchEvent(new Event('picture'))
}

/** For the vertex of a leaf: the sun at `p`, in the space of tree number `block`, or -1. */
export const crownSunGLSL = `
uniform highp sampler3D crownSun;
uniform float fineOn;
float sunOutside(vec3 p,float block){
  if(block<1.||fineOn<.5) return -1.;
  vec3 cells=vec3(${across}.,${up}.,${deep}.);
  vec3 at=(p-vec3(0.,crown.x,0.))/(crown.yzy*vec3(${past.map((v) => v.toFixed(3))}))*.5+.5;
  at=clamp(at*cells,vec3(.5),cells-.5);
  float i=block-1.;
  at.yz+=vec2(floor(i/${abreast}.)*${up}.,mod(i,${abreast}.)*${deep}.);
  return textureLod(crownSun,at.zyx/vec3(textureSize(crownSun,0)),0.).r;
}
`
