/// <reference types="vite/client" />

// Files of finished shapes, and the numbers of the jobs in each. Empty while
// developing. See tools/shapes.mjs.
declare module 'virtual:shapes' {
  const files: { url: string; jobs: number[] }[]
  export default files
  // Files of the full version of large shapes, by place, and for each shape how far
  // its light version strays (src/renderer/later.ts) and the balls it stands in.
  export const later: {
    url: string
    shapes: { error: number; far: number; balls: [number, number, number, number][] }[]
  }[]
}

// The light versions of all statues, from tools/statues.mjs. Empty while developing.
declare module 'virtual:statues' {
  const url: string
  export default url
}

// Small versions of all large pictures behind each other, from tools/smallPictures.mjs.
// For each: where it starts, its length, how often it was halved, the full width and
// height, and whether it was averaged as colour. Those of which the gate needs
// less are tiny there, and what follows tells the same three of the small one in the file `more`. Empty while developing.
declare module 'virtual:small-pictures' {
  export const url: string
  export const more: string
  export const places: Record<string, number[]>
}

// The view all round from the entrance, from tools/makeOutlook.mjs: ahead, right, behind, left, up
// and down, and all six small in one. Empty where nobody made it. With `way`, how far away all is
// in them, and the same from places further on.
declare module 'virtual:outlook' {
  export const faces: string[]
  export const small: string
  export const way: import('../loading/outlook.worker').Way | undefined
}

// The grown trees, from tools/packedFiles.mjs. In a build without their wood, which is in `whole`.
declare module 'virtual:trees' {
  const url: string
  export const whole: string | undefined
  export default url
}

// The light on the leaves in two files, from tools/packedFiles.mjs, or nothing while developing.
declare module 'virtual:crowns' {
  const parts: import('../light/crowns').CrownPart[]
  export default parts
}

// The volume of bounced light, from tools/packedFiles.mjs: what the gate needs, and in a build
// the slices of rooms further off in more files, with those that the first has softened (`soft`). Each
// of these tells the ground that it lights, `around`: from x and z to x and z.
declare module 'virtual:bounce' {
  type Run = [from: number, to: number]
  type Around = [x: number, z: number, toX: number, toZ: number]
  type Far = { url: string; runs: Run[]; around: Around }
  const parts: [{ url: string; runs?: Run[]; soft?: Run[] }, ...Far[]]
  export default parts
}

// All shapes in pieces (src/marquetry/library.ts), from tools/library.mjs. Empty unless
// the site is built with MARQUETRY=1.
declare module 'virtual:library' {
  const urls: string[]
  export default urls
  // The files of finished shapes for a page that draws from those, without the numbers
  // that only their pieces need.
  export const shapes: { url: string; jobs: number[] }[]
  // The large shadow map in squares (src/renderer/shadow.ts), from tools/makeShade.mjs.
  export const shade: string[]
  /** A rough picture of all of them in one file (tools/roughShade.mjs), or an empty string. */
  export const roughShade: string
  /** The file of translated shaders, or nothing. */
  export const shaders: string
  /** The same for what only photographs need. It comes after the opening. */
  export const later: string
  /** What the view from the entrance needs, in one file (src/marquetry/first.ts), or an empty string. */
  export const first: string
  /** What gives all shapes their outline, in one such file, or an empty string. */
  export const outlines: string
  /** Where a list tells what the view needs (src/marquetry/places.ts). */
  export const places: import('../marquetry/places').Place[]
  /** What they show, each piece once for all of them (src/marquetry/commons.ts): what no list
   * names lies there too, in the last files, and has an index of its own. */
  export const commons: [index: string, files: string[], rest?: string] | undefined
  /** The names of pictures that it needs in full. */
  export const pictures: string[]
  /** Those that hang only on what nobody sees from there. */
  export const covered: string[]
  /** The other half of the first file, if that is only the early one (src/marquetry/halves.ts), or an empty string. */
  export const half: string
}
