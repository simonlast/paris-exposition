import { beyond } from '../world/fair.ts'

// Metres outside the fair, drawn once as a small soft map. The outline has
// sharp corners. Averaging it over a few cells keeps them from showing.
export const size = 128,
  span = 3200,
  middle = [-230, 100]
// Farther out all is haze.
export const reach = 600
export function hazeMap() {
  const raw = new Float32Array(size * size)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const away = beyond(
        middle[0] + ((i + 0.5) / size - 0.5) * span,
        middle[1] + ((j + 0.5) / size - 0.5) * span,
      )
      raw[j * size + i] = 1 - Math.exp(-away / reach)
    }
  const data = new Uint8Array(size * size)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      let sum = 0,
        weight = 0
      for (let v = -2; v <= 2; v++)
        for (let u = -2; u <= 2; u++) {
          const x = Math.min(size - 1, Math.max(0, i + u)),
            y = Math.min(size - 1, Math.max(0, j + v))
          const w = 1 / (1 + u * u + v * v)
          sum += raw[y * size + x] * w
          weight += w
        }
      data[j * size + i] = Math.round((sum / weight) * 255)
    }
  return data
}
