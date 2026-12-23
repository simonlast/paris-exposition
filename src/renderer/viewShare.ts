/**
 * How many pixels a frame draws along each side, next to those shown. Below one, the
 * picture is put together from the last frames, each shifted by a part of a pixel. Only
 * where the card is spoken to directly (?gpu&share=0.7), and never for a photograph.
 */
export const viewShare = () => {
  if (typeof location === 'undefined') return 1
  const query = new URLSearchParams(location.search)
  const share = Number(query.get('share'))
  return query.has('gpu') && share >= 0.05 && share < 1 ? share : 1
}

/** How many samples a pixel of the view takes. ?gpu&samples=1 is there to measure what soft
 *  edges cost. Leaves then lose their see-through parts. */
export const viewSamples = () =>
  typeof location !== 'undefined' &&
  ['gpu', 'samples'].every((name) => new URLSearchParams(location.search).has(name))
    ? 1
    : 4

/** Shifts that fill a pixel evenly, however many of them have been drawn (Halton 2, 3). */
export function shiftOf(frame: number): [number, number] {
  const part = (base: number) => {
    let sum = 0
    for (let n = (frame % 32) + 1, f = 1 / base; n; n = Math.floor(n / base), f /= base)
      sum += (n % base) * f
    return sum - 0.5
  }
  return [part(2), part(3)]
}
