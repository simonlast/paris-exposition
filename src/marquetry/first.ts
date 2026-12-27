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

/** What a file with the first view's needs hands out while it still comes. */
export type Coming = {
  steps: Steps
  /**
   * A packed block, once it is there, or nothing if the file has it not or broke off before it.
   * It is handed out once: whoever took it keeps it.
   */
  take(file: number, block: number): Promise<Uint8Array<ArrayBuffer> | undefined> | undefined
}

/**
 * Reads such a file as it comes, so that the first steps needn't wait for the last. Gives up on a
 * line that is silent for `patience` milliseconds.
 */
export async function readFirst(
  stream: ReadableStream<Uint8Array<ArrayBuffer>>,
  patience = 20_000,
): Promise<Coming> {
  const reader = stream.getReader()
  let rest = new Uint8Array(0)
  async function more() {
    let timer: ReturnType<typeof setTimeout> | undefined
    const silent = new Promise<never>((_, fail) => {
      timer = setTimeout(() => fail(Error('The line is silent')), patience)
    })
    try {
      const { done, value } = await Promise.race([reader.read(), silent])
      if (done) throw Error('The file ended early')
      return value
    } finally {
      clearTimeout(timer)
    }
  }
  /** The next so many bytes, in an array of their own. */
  async function next(size: number) {
    const out = new Uint8Array(size)
    for (let at = 0; ;) {
      const some = rest.subarray(0, size - at)
      out.set(some, at)
      rest = rest.subarray(some.length)
      at += some.length
      if (at === size) return out
      rest = await more()
    }
  }
  const [long] = new Uint32Array((await next(4)).buffer)
  const told = JSON.parse(new TextDecoder().decode(await next(long)))
  type Packed = Uint8Array<ArrayBuffer> | undefined
  const blocks = new Map<string, Promise<Packed>>()
  const order = (told.blocks as number[][]).map(([file, block, size]) => {
    let done = (_: Packed) => {}
    blocks.set(`${file} ${block}`, new Promise<Packed>((give) => (done = give)))
    return { size, done }
  })
  void (async () => {
    let broken = false
    for (const { size, done } of order)
      done(
        broken
          ? undefined
          : await next(size).catch((error) => {
              broken = true
              console.warn(`The first view comes block by block: ${error}`)
              reader.cancel().catch(() => {})
              return undefined
            }),
      )
  })()
  return {
    steps: new Map(told.steps),
    take(file, block) {
      const name = `${file} ${block}`
      const found = blocks.get(name)
      blocks.delete(name)
      return found
    },
  }
}
