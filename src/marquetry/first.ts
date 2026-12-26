// What the first view needs, in one file. The card tells what it lacks picture by picture, as
// each step of a shape only shows once the simpler one is there. A visitor starts where all
// others start, so the build can find that out and write it down (tools/makeFirst.mjs): the
// steps of each shape, and their bytes, what is missed most first. The blocks of the library would
// be twice as many, as they hold other steps too.

/** The steps that are needed of each shape, by where its head lies in the library. */
export type Steps = Map<number, number[]>
/** For each step of a shape the part of the file it lies in and where it begins there. */
export type Lies = { part: number[]; from: number[] }
/**
 * What is needed, and where the file has it. A step that lies in part -1 is not in there, nor is one
 * whose part comes after the last. Those are missed least, and come once all that is there has.
 */
export type Known = { steps: Steps; lies?: Map<number, Lies> }
/** A step with its bytes. */
export type Cutting = { where: number; step: number; bytes: Uint8Array }

/**
 * `cuttings` go into the file in the order in which they are given, `size` bytes or more in a part.
 * Once the parts have `most` bytes the others stay out.
 */
export function writeFirst(
  steps: Steps,
  cuttings: Cutting[],
  pack: (bytes: Uint8Array) => Uint8Array,
  size = 2 ** 15,
  most = Infinity,
) {
  const lies = new Map(
    [...steps].map(([where, some]): [number, Lies] => [
      where,
      { part: some.map(() => -1), from: some.map(() => 0) },
    ]),
  )
  const parts: Uint8Array[] = []
  let open: Uint8Array[] = [],
    long = 0,
    packed = 0,
    // How many parts there would be.
    many = 0
  const close = () => {
    if (long) {
      if (packed < most) packed += parts[parts.push(pack(joined(open, long))) - 1].length
      many++
    }
    open = []
    long = 0
  }
  for (const { where, step, bytes } of cuttings) {
    const i = steps.get(where)!.indexOf(step)
    const { part, from } = lies.get(where)!
    part[i] = many
    from[i] = long
    open.push(bytes)
    long += bytes.length
    if (long >= size) close()
  }
  close()
  const told = {
    steps: [...steps].map(([where, some]) => [where, some, lies.get(where)]),
    parts: parts.map(({ length }) => length),
  }
  const text = new TextEncoder().encode(JSON.stringify(told))
  const begin = new Uint8Array(4)
  new DataView(begin.buffer).setUint32(0, text.length, true)
  const all = [begin, text, ...parts]
  return joined(
    all,
    all.reduce((sum, { length }) => sum + length, 0),
  )
}
function joined(some: Uint8Array[], long: number) {
  const all = new Uint8Array(long)
  let at = 0
  for (const bytes of some) {
    all.set(bytes, at)
    at += bytes.length
  }
  return all
}

/** What a file with the first view's needs hands out while it still comes. */
export type Coming = Required<Known> & {
  /** Ends once the last part is there, or the file broke off. */
  whole: Promise<void>
  /** A packed part, once it is there, or nothing if the file broke off before it. */
  part(i: number): Promise<Uint8Array<ArrayBuffer> | undefined> | undefined
}

type Line = ReadableStream<Uint8Array<ArrayBuffer>>
/** Reads such a file as it comes, so that the first steps needn't wait for the last. */
export async function readFirst(stream: Line, patience?: number): Promise<Coming> {
  type Told = { steps: [where: number, steps: number[], lies: Lies][]; parts: number[] }
  const {
    told: { steps },
    whole,
    part,
  } = await readParts<Told>(stream, patience)
  return {
    steps: new Map(steps.map(([where, some]) => [where, some])),
    lies: new Map(steps.map(([where, , lies]) => [where, lies])),
    whole,
    part,
  }
}

/**
 * Any file that tells first which parts it has, and then has them one behind the other. Gives up on
 * a line that is silent for `patience` milliseconds.
 */
export async function readParts<Told extends { parts: number[] }>(
  stream: Line,
  patience = 20_000,
  /** What it tells may be packed. */
  unpack: (bytes: Uint8Array<ArrayBuffer>) => Uint8Array | Promise<Uint8Array> = (bytes) => bytes,
) {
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
  const told: Told = JSON.parse(new TextDecoder().decode(await unpack(await next(long))))
  const { parts } = told
  const order = parts.map((size) => {
    let done = (_?: Uint8Array<ArrayBuffer>) => {}
    const bytes = new Promise<Uint8Array<ArrayBuffer> | undefined>((give) => (done = give))
    return { size, bytes, done }
  })
  const whole = (async () => {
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
  return { told, whole, part: (i: number) => order[i]?.bytes }
}
