import * as T from 'three'
import {
  across,
  cells,
  deep,
  high,
  long,
  low,
  past,
  span,
  step,
  told,
  up,
  type Growth,
} from './crowding.ts'
export { coverOf, growth, type Growth, type Stand } from './crowding.ts'

// Trees that stand close share their room. Every form was grown alone, and two of them side by
// side would have their boughs in each other: four times the leaves of a real grove hung over the
// ground, and no sky showed through. So a crown gives way where a neighbour has the better claim,
// and grows thin in its shade, a spray here and a gap there. The top and the outside stay as they
// are, and so does all of a tree that stands alone.
//
// A block of numbers for each tree says how well it grows where, in the space of the tree before
// it bends. The page, its worker and the card read the same blocks, so that near and far, in a
// mirror and in the light of a lamp the same leaves are missing.

/**
 * From where to where leaves grow from half to their full size, and the twigs that hold them. Below
 * that there are none, as anything smaller would be a hair that flickers.
 */
const leafy = [-0.02, 0.04],
  woody = [-0.09, -0.03],
  /** Boughs from this radius on stay, with nothing on them. */
  bough = [0.016, 0.034]

/** Both numbers in one, as the card has them: the block, and behind the point the share. */
export const blockWithShare = (of: number, share: number) => of && of + Math.min(0.99, share)

const growthAt = (
  blocks: ArrayLike<number>,
  block: number,
  radius: number,
  x: number,
  y: number,
  z: number,
) => (told(blocks, block, radius, x, y, z) / 255 - 0.5) * span
/**
 * How large a leaf there grows, from 0 to 1. The card works it out again (growthGLSL), a little less
 * exactly. What it may still show is not 0 here.
 */
export function leafGrowth(
  blocks: ArrayLike<number>,
  block: number,
  radius: number,
  x: number,
  y: number,
  z: number,
) {
  if (!block) return 1
  const grows = growthAt(blocks, block, radius, x, y, z)
  return grows < leafy[0] - 0.003 ? 0 : 0.5 + 0.5 * step(leafy[0], leafy[1], grows)
}
/** The same for wood of this radius. */
export function woodGrowth(radius: number, ...at: Parameters<typeof told>) {
  if (!at[1] || radius > bough[1]) return 1
  const grows = growthAt(...at),
    left = grows < woody[0] ? 0 : 0.5 + 0.5 * step(woody[0], woody[1], grows)
  return Math.max(left, step(bough[0], bough[1], radius))
}

/** How much light or sky gets in where the trees around have thinned a crown. */
export const letThroughGLSL = `float letThrough(float light,float block){ return block<1.?light:pow(max(light,1e-4),sqrt(fract(block))); }`
/** The blocks as the card has them, side by side: so many in a row. */
const abreast = 64
export const crownGrowth = { value: new T.Data3DTexture(new Uint8Array([255]), 1, 1, 1) }
crownGrowth.value.format = T.RedFormat
crownGrowth.value.needsUpdate = true
export function showGrowth({ blocks }: Growth) {
  const many = blocks.length / long
  if (!many) return
  const size = [abreast * deep, Math.ceil(many / abreast) * up, across]
  const all = new Uint8Array(size[0] * size[1] * size[2])
  for (let n = 0, from = 0; n < many; n++)
    for (let i = 0; i < across; i++)
      for (let j = 0; j < up; j++, from += deep)
        all.set(
          blocks.subarray(from, from + deep),
          (i * size[1] + Math.floor(n / abreast) * up + j) * size[0] + (n % abreast) * deep,
        )
  const map = new T.Data3DTexture(all, size[0], size[1], size[2])
  map.format = T.RedFormat
  map.magFilter = map.minFilter = T.LinearFilter
  map.unpackAlignment = 1
  map.needsUpdate = true
  // As worked out, for the tracer (tools/exportFair.js).
  map.userData.blocks = blocks
  crownGrowth.value.dispose()
  crownGrowth.value = map
}
const float = (v: number) => v.toFixed(4)
/** For the vertices of a tree whose form as grown is `radius` wide. `p` is a place before it bends. */
export const growthGLSL = `
uniform highp sampler3D crownGrowth;
float growthAt(vec3 p,float block,float radius){
  vec3 cells=vec3(${across}.,${up}.,${deep}.);
  vec3 at=vec3(p.x/(${float(2 * past)}*radius)+.5,(p.y-${float(low)})/${float(high - low)},p.z/(${float(2 * past)}*radius)+.5);
  at=clamp(at*cells,vec3(.5),cells-.5);
  float i=floor(block)-1.;
  at.yz+=vec2(floor(i/${abreast}.)*${up}.,mod(i,${abreast}.)*${deep}.);
  return (textureLod(crownGrowth,at.zyx/vec3(textureSize(crownGrowth,0)),0.).r-.5)*${float(span)};
}
// Light that got past some leaves of a whole crown gets past fewer of them now. Most of a leaf's
// shade comes from its own spray, which stays whole, so it is the root of the share that counts.
${letThroughGLSL}
float leafGrowth(vec3 p,float block,float radius){
  if(block<1.) return 1.;
  float grows=growthAt(p,block,radius);
  return grows<${float(leafy[0])}?0.:.5+.5*smoothstep(${leafy.map(float)},grows);
}
float woodGrowth(float thick,vec3 p,float block,float radius){
  if(block<1.||thick>${float(bough[1])}) return 1.;
  float grows=growthAt(p,block,radius);
  return max(grows<${float(woody[0])}?0.:.5+.5*smoothstep(${woody.map(float)},grows),smoothstep(${bough.map(float)},thick));
}
`
