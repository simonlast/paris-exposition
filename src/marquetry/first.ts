// What the first view needs, in one file. The card tells what it lacks picture by picture, as
// each step of a shape only shows once the simpler one is there. A visitor starts where all
// others start, so the build can find that out and write it down (tools/makeFirst.mjs): the
// steps of each shape, and the packed blocks of the library that hold them.

/** The steps that are needed of each shape, by where its head lies in the library. */
export type Steps = Map<number, number[]>
/** A packed block, by its file and its number there. */
export type Block = [file: number, block: number, bytes: Uint8Array]

export function writeFirst(steps: Steps, blocks: Block[]) {
  const told = {
    steps: [...steps],
    blocks: blocks.map(([file, block, { length }]) => [file, block, length]),
  }
  const text = new TextEncoder().encode(JSON.stringify(told))
  const all = new Uint8Array(blocks.reduce((sum, [, , { length }]) => sum + length, 4 + text.length))
  new DataView(all.buffer).setUint32(0, text.length, true)
  all.set(text, 4)
  let at = 4 + text.length
  for (const [, , bytes] of blocks) {
    all.set(bytes, at)
    at += bytes.length
  }
  return all
}

export function readFirst(bytes: Uint8Array<ArrayBuffer>) {
  const long = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true)
  const told = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + long)))
  const blocks = new Map<string, Uint8Array<ArrayBuffer>>()
  let at = 4 + long
  for (const [file, block, size] of told.blocks as number[][])
    blocks.set(`${file} ${block}`, bytes.subarray(at, (at += size)))
  return { steps: new Map(told.steps) as Steps, blocks }
}
