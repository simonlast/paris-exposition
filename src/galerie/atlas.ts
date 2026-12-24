import { bay, field } from './scrolls.ts'
// Tiles of the gallery chart: left, top, width, height in pixels, and pixels a
// metre where that differs from the fascia's own 2048 across one bay.
export const atlas = {
  width: 2048,
  height: 1024,
  fascia: [0, 0, 2048, 634],
  // Bare trellis, nine studs by fifteen rows.
  strip: [0, 656, 256, 344, 2048 / bay],
  square: [288, 656, 256, 256, 640],
  // White, for parts coloured by their vertices: flat, and fluted like a petal.
  plain: [576, 656, 32, 32, 1],
  petal: [640, 656, 128, 256, 1],
  // One leaf, laid out flat from root to tip. It is drawn smallest of all, so it lies well apart.
  leaf: [1536, 696, 144, 288, 1],
  mosaic: [800, 656, 368, 368, 368 / (bay / 4)],
}
const { width, height } = atlas
export type Tile = 'strip' | 'square' | 'plain' | 'petal' | 'leaf' | 'mosaic'
// Texture coordinates of a point given as shares of a tile, up from its foot.
export function spot(tile: Tile, a: number, b: number): [number, number] {
  const [x, y, w, h] = atlas[tile]
  return [(x + 0.5 + a * (w - 1)) / width, 1 - (y + 0.5 + (1 - b) * (h - 1)) / height]
}
const scale = width / bay
export const chart = (u: number, y: number): [number, number] => [
  u / bay,
  1 - ((field.high - y) * scale) / height,
]
