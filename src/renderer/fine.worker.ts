import { abreast } from './rows.ts'
import { shafts } from './shafts.ts'

// Reads the light of one square and lays it out in the rows that go to the card (fine.ts).
export type FineSquare = {
  at: number[]
  tiles: number
  edges: number
  /** The lowest layer of blocks that holds anything, and how many there are. */
  ground: number
  high: number
  index: Uint32Array
  light: Uint8Array
  hue: Uint8Array
  edge: Uint8Array
}
type Ask = { at: number[]; url: string; row: number }

/** One channel of a picture that is grey. */
async function grey(bytes: Uint8Array) {
  const picture = await createImageBitmap(new Blob([bytes as BlobPart], { type: 'image/webp' }), {
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  })
  const { width, height } = picture
  const paper = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })!
  paper.drawImage(picture, 0, 0)
  picture.close()
  return { width, height, data: paper.getImageData(0, 0, width, height).data }
}

async function read({ at, url, row }: Ask): Promise<FineSquare> {
  const response = await fetch(url)
  if (!response.ok) throw Error(`${response.status}`)
  const file = await response.arrayBuffer()
  const [tiles, edges, ground, high, ...sizes] = new Uint32Array(file, 0, 9)
  let from = 36
  const parts = sizes.map((size) => new Uint8Array(file, (from += size) - size, size))
  const [numbers, bright, sun, small, sharp] = await Promise.all([
    unpacked(parts[0]),
    grey(parts[1]),
    grey(parts[2]),
    grey(parts[3]),
    edges ? grey(parts[4]) : undefined,
  ])
  const index = new Uint32Array(Math.ceil(numbers.length / 4 / row) * row * 4)
  index.set(numbers)
  // In the file tiles stand 512 to a row, on the card two such rows are one: 8 x 8 spots of two numbers.
  const laid = (
    all: Awaited<ReturnType<typeof grey>>,
    size: number,
    wide: number,
    channels: number,
    out: Uint8Array,
    first = 0,
    count = 1,
  ) => {
    // Red, blue and two directions: four pictures below each other become four numbers.
    const each = all.height / count
    for (let i = 0; i < count; i++)
      for (let y = 0; y < each; y++) {
        const row = Math.floor(y / size)
        const start = ((row >> 1) * size + (y % size)) * wide + ((row % 2) * wide) / 2
        for (
          let x = 0, a = (i * each + y) * all.width * 4, b = start * channels + first + i;
          x < all.width;
          x++, a += 4, b += channels
        )
          out[b] = all.data[a]
      }
    return out
  }
  const lines = Math.ceil(tiles / abreast)
  const light = new Uint8Array(lines * 128 * abreast)
  laid(bright, 8, 8 * abreast, 2, light)
  laid(sun, 8, 8 * abreast, 2, light, 1)
  const hue = laid(small, 4, 4 * abreast, 4, new Uint8Array(lines * 64 * abreast), 0, 4)
  const edge = sharp
    ? laid(sharp, 32, 8 * abreast, 4, new Uint8Array(Math.ceil(edges / abreast) * 1024 * abreast), 0, 4)
    : new Uint8Array()
  return { at, tiles, edges, ground, high, index, light, hue, edge }
}

async function unpacked(bytes: Uint8Array) {
  const raw = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint32Array(await new Response(raw).arrayBuffer())
}

async function air({ url }: Ask) {
  const response = await fetch(url)
  if (!response.ok) throw Error(`${response.status}`)
  const raw = response.body!.pipeThrough(new DecompressionStream('gzip'))
  return shafts(new Uint8Array(await new Response(raw).arrayBuffer()))
}

onmessage = async ({ data }: MessageEvent<Ask>) => {
  try {
    if (data.at[0] === 3) {
      const all = await air(data).catch(() => air(data))
      return postMessage({ at: data.at, air: all }, { transfer: [all.buffer] })
    }
    const square = await read(data).catch(() => read(data))
    const { index, light, hue, edge } = square
    postMessage(square, { transfer: [index.buffer, light.buffer, hue.buffer, edge.buffer] })
  } catch (error) {
    postMessage({ at: data.at, failed: `${data.url}: ${error}` })
  }
}
