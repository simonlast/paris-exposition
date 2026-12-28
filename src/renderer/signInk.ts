/** The outlines of all letters in dots of the drawing. A form is several outlines, and the inner ones are holes. */
export type Outlines = {
  wide: number
  high: number
  /** Across and down, one corner after the other. */
  corners: Float64Array<ArrayBuffer>
  /** How many corners each outline has, below nought for the last one of a form. */
  counts: Int32Array<ArrayBuffer>
}

/** Draws them white on black. One byte a dot. */
export function ink({ wide, high, corners, counts }: Outlines) {
  const canvas =
    typeof OffscreenCanvas === 'undefined'
      ? Object.assign(document.createElement('canvas'), { width: wide, height: high })
      : new OffscreenCanvas(wide, high)
  const c = canvas.getContext('2d', { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D
  c.fillRect(0, 0, wide, high)
  c.fillStyle = '#fff'
  let at = 0
  c.beginPath()
  for (const count of counts) {
    for (let i = 0; i < Math.abs(count); i++, at += 2)
      i ? c.lineTo(corners[at], corners[at + 1]) : c.moveTo(corners[at], corners[at + 1])
    c.closePath()
    if (count > 0) continue
    c.fill('evenodd')
    c.beginPath()
  }
  const rgba = c.getImageData(0, 0, wide, high).data,
    dots = new Uint8Array(wide * high)
  for (let i = 0; i < dots.length; i++) dots[i] = rgba[4 * i]
  return dots
}
