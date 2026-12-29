import type { Eye, Mark } from './eye.ts'
import type { Written } from './numbers.ts'

// The view from the entrance as the card was told it when the site was built, in small files
// (tools/entrance/pack.mjs). A worker draws it from them while the page puts the fair together.

/** Where the bytes of a part lie: in which group, from where on, and how many. */
type Place = [group: number, from: number, many: number]
/** Part of a buffer, or of one step of a picture. */
/** One that is `late` goes over what the others have put there. */
export type Raw = { id: number; in: Place; how?: Written; bytes?: number; late?: boolean } & (
  | { at: number; mip?: undefined }
  | {
      at?: undefined
      mip: number
      z: number
      y: number
      row: number
      size: [number, number]
      x?: number
    }
)
/** A picture that a file of the site decodes to, from the row `y` on. Its smaller steps are made from it. */
export type Pictured = {
  id: number
  z: number
  size: [number, number]
  file: number
  y: number
  flip: number
}
/** A square of the large shadow map, which is a file of the site. */
export type Square = { id: number; square: number; x: number; y: number; size: number }
/** The rows of a table that say where each copy stands, as the list of the copies does too. */
export type Placed = { id: number; copies: number }
export type Put = Raw | Pictured | Square | Placed

/** A thing on the card, and how it was asked for. */
export type Thing = { kind: string; how: string; by?: number; args?: any[]; cmds?: Command[] }
export type Command = [name: string, args: any[], inner?: Command[]]
export type Entrance = {
  features: string[]
  limits: Record<string, number>
  canvas: {
    width: number
    height: number
    format: GPUTextureFormat
    usage: number
    alphaMode: GPUCanvasAlphaMode
  }
  objects: Record<string, Thing>
  /** In which order they were made. */
  order: number[]
  /** What the card is told for one picture. */
  frame: [name: string, args: any[]][]
  /** Where each run of numbers lies among those of the picture. */
  places: [from: number, many: number][]
  /** Whose eye it is, and which numbers hang on it. */
  lens: { eye: Eye; before?: Eye['view']; marks: Mark[] }
  /** Pictures that are read in the next one: what was drawn, and where it is looked for. */
  last: [drawn: number, read: number][]
  /**
   * How far one saw in the picture before, by which the card tells what is hidden. The page finds that out
   * otherwise in the picture that was written down, so it is made here from the depth of the scene.
   */
  far?: { id: number; depth: number }
  puts: Put[]
  files: string[]
  /** Parts of one file, or files of their own. */
  groups: [from: number, many: number, name?: string][]
  /** The file of what the card is told in numbers, if it has a name of its own. */
  numbers?: string
}
export type Work =
  | { group: number; url: string; part?: [from: number, many: number]; puts: Raw[] }
  | { file: number; url: string; puts: Pictured[] }
  | { square: Square; url: string }
export type Done =
  { bytes: Uint8Array<ArrayBuffer>[]; puts: Raw[] } | { map: ImageBitmap; puts: Pictured[] }
