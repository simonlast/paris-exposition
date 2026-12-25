import { deck, galleryAt } from '../../../world/model.ts'

// Three fronts of the northwestern row are baked in one piece, in the frame of Gimel:
// Duranton to its right behind the pier, the white one to its left in the same bay.
const { piers } = galleryAt(-1, -1)
const bay = (index: number) => {
  const j = Math.floor(index / 2),
    width = (piers[j + 1] - piers[j]) / 2
  const z = -(piers[j] + width * ((index % 2) + 0.5))
  return { z, scale: width / 5.75, y: deck(0, z) }
}
const [white, gimel, duranton] = [2, 3, 4].map(bay)
const offset = -0.485
// x, y and scale carry a point of a neighbour into the frame of Gimel, before its offset.
const beside = (b: typeof gimel, own: number) => ({
  scale: b.scale / gimel.scale,
  x: (gimel.z - b.z + own * b.scale) / gimel.scale - offset,
  y: b.y - gimel.y,
})
// The three together are wider than one ordinary stock.
export const gimelScale = 8
export const fronts = {
  gimel: { scale: gimel.scale, offset },
  white: { half: 1.955, ...beside(white, 0.45) },
  duranton: { width: 3.57, high: 3.5, ...beside(duranton, 0) },
  shade: { top: 3.705, drop: 1.17, reach: 0.95, half: 1.827 * 0.955 },
}
