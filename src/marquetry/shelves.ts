import { across } from './sheet.ts'

// The store of shapes stands in a few pictures of the same size, its shelves. A card gives a picture all
// of its memory as soon as anything is written into it, so in one large picture a small scene costs as
// much as the largest. A shelf that nothing lies on yet costs nothing. A texel has one number for all of
// them: whoever reads takes the shelf from its row.

/** The rows of a shelf. */
export const tall = 4096
/** How many there are at the most. All shaders name so many pictures. */
export const shelves = 4
const names = (name: string) => Array.from({ length: shelves }, (_, i) => name + (i || ''))
/** What the pictures are called in a shader: the name itself, and with 1, 2 and 3 behind it. */
export const shelfNames = names
const last = shelves - 1

/** `uvec4 read(int at)` for GLSL, from pictures that go by `shelfNames(name)`. */
export const shelfRead = (read: string, name: string) =>
  `uvec4 ${read}(int at){ivec2 to=ivec2(at%${across},at/${across}%${tall});int shelf=at/${across * tall};` +
  names(name)
    .map((one, i) => (i < last ? `if(shelf==${i})` : '') + `return texelFetch(${one},to,0);`)
    .join('') +
  '}'

/** `fn heldAt(at:u32)->vec4u` for WGSL. The first picture has the first binding, the others follow the second. */
export const heldAt = (first: number, others: number) =>
  names('held')
    .map((one, i) => `@group(0) @binding(${i ? others + i - 1 : first}) var ${one}:texture_2d<u32>;\n`)
    .join('') +
  `fn heldAt(at:u32)->vec4u{let to=vec2u(at%${across}u,at/${across}u%${tall}u);let shelf=at/${across * tall}u;` +
  names('held')
    .map((one, i) => (i < last ? `if(shelf==${i}u)` : '') + `{return textureLoad(${one},to,0);}`)
    .join('') +
  '}'
