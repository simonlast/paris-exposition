// The foam of water that falls hard, as one picture that repeats every `wide` metres.
//
// Red is a raft of bubbles seen from above: the closer to 1, the longer that spot holds before
// the raft tears open, so a threshold on it goes from closed foam to lace to single threads.
// Green is how high the foam stands, for light and shade on it. Blue is a cloud of bubbles
// under water.
export const froth = { size: 512, wide: 0.8 }

const hash = (x: number, y: number, n: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(n, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const ease = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// Bubbles that touch: how far a spot lies from the wall between the two nearest, 0 on it, and
// from the middle of its own. `across` of them stand side by side in the picture.
function bubbles(u: number, v: number, across: number, n: number): [wall: number, middle: number] {
  const x = u * across,
    y = v * across,
    i = Math.floor(x),
    j = Math.floor(y)
  let near = 9,
    next = 9
  for (let b = j - 1; b <= j + 1; b++)
    for (let a = i - 1; a <= i + 1; a++) {
      const p = (a + across) % across,
        q = (b + across) % across,
        // Bubbles of very different size lie beside each other.
        big = 0.62 * hash(p, q, n + 7) ** 3,
        d = Math.hypot(a + hash(p, q, n) - x, b + hash(p, q, n + 3) - y) - big
      if (d < near) [near, next] = [d, near]
      else if (d < next) next = d
    }
  return [next - near, near]
}
function cloud(u: number, v: number, across: number, n: number) {
  let sum = 0,
    much = 0.5
  for (let k = across, o = 0; o < 5; o++, k *= 2, much *= 0.55) {
    const x = u * k,
      y = v * k,
      i = Math.floor(x),
      j = Math.floor(y),
      s = ease(0, 1, x - i),
      t = ease(0, 1, y - j),
      at = (a: number, b: number) => hash((i + a) % k, (j + b) % k, n + o)
    sum +=
      much *
      ((at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t - 0.5)
  }
  return sum
}
export function frothPicture({ size } = froth) {
  const out = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = i / size,
        v = j / size
      // Eddies draw the raft out, so its holes are never round.
      const a = u + 0.05 * cloud(u, v, 3, 40) + 1,
        b = v + 0.05 * cloud(u, v, 3, 60) + 1,
        [holes] = bubbles(a % 1, b % 1, 9, 1),
        [lace] = bubbles(a % 1, b % 1, 24, 2),
        [fine, dome] = bubbles(u, v, 70, 3),
        patch = cloud(u, v, 4, 20)
      const raft =
        0.36 * ease(0.5, 0.02, holes) + 0.27 * ease(0.5, 0.03, lace) + 0.27 * ease(0.45, 0, fine) + 0.17
      out.set(
        [
          255 * Math.min(1, Math.max(0, raft + 0.75 * patch)),
          255 * Math.min(1, Math.max(0, 0.5 + 0.8 * patch + 0.25 * (0.5 - dome) + 0.2 * (0.3 - lace))),
          255 * Math.min(1, Math.max(0, 0.5 + 1.1 * cloud(u, v, 3, 80))),
          255,
        ],
        (j * size + i) * 4,
      )
    }
  return out
}
