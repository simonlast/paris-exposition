// Parts of files, kept from one visit to the next. A browser has a store of its own, but
// there it answers requests for parts of one file one after the other, each a whole journey
// long: 24 parts took 0.7 seconds that take 0.06 side by side. So they are fetched past that
// store and put down here, in one file that only this page can read. Works in a worker only.

/** The part of the browser's file handle that is used, so that a test can stand in for it. */
export type Handle = {
  read(to: Uint8Array, at: { at: number }): number
  write(from: Uint8Array, at: { at: number }): number
  truncate(size: number): void
  getSize(): number
  flush(): void
}

// Each part has a line in a list: a name of 64 bits, where it lies, how long it is, and a sum
// over it. The machine may stop between the two, and then the sum is wrong.
const line = 24
function nameOf(text: string): [number, number] {
  let a = 0xdeadbeef,
    b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return [a >>> 0, b >>> 0]
}
function sumOf(bytes: Uint8Array) {
  let sum = 0x811c9dc5
  for (let i = 0; i < bytes.length; i++) sum = Math.imul(sum ^ bytes[i], 0x01000193)
  return sum >>> 0
}

/** `most` bytes at most. When they are full, all goes and it begins anew. */
export function shelf(parts: Handle, list: Handle, most = 2.5e9) {
  const places = new Map<string, { at: number; size: number; sum: number }>()
  const keyOf = (name: string) => nameOf(name).join()
  let end = 0,
    lines = 0,
    works = true,
    full = false
  function clear() {
    places.clear()
    end = lines = 0
    // The list goes first. Parts without a line are nothing.
    list.truncate(0)
    parts.truncate(0)
  }
  const told = new Uint32Array(Math.floor(list.getSize() / line) * (line / 4))
  list.read(new Uint8Array(told.buffer), { at: 0 })
  const room = parts.getSize()
  for (let i = 0; i < told.length; i += line / 4) {
    const [a, b, low, high, size, sum] = told.subarray(i, i + line / 4)
    const at = low + high * 2 ** 32
    if (size && at + size <= room) places.set([a, b].join(), { at, size, sum })
    end = Math.max(end, at + size)
    lines++
  }
  return {
    /** Whether it still takes parts. */
    open: () => works && !full,
    has: (name: string, size: number) => works && places.get(keyOf(name))?.size === size,
    get(name: string, size: number): Uint8Array<ArrayBuffer> | undefined {
      const place = works ? places.get(keyOf(name)) : undefined
      if (place?.size !== size) return
      const bytes = new Uint8Array(size)
      try {
        if (parts.read(bytes, place) === size && sumOf(bytes) === place.sum) return bytes
      } catch {
        works = false
      }
      places.delete(keyOf(name))
    },
    put(name: string, bytes: Uint8Array) {
      const key = keyOf(name)
      if (!works || full || !bytes.length || places.has(key)) return
      try {
        if (end + bytes.length > most) clear()
        const place = { at: end, size: bytes.length, sum: sumOf(bytes) }
        if (parts.write(bytes, place) !== bytes.length) throw Error('No room')
        const { at, size, sum } = place
        const row = Uint32Array.of(...nameOf(name), at % 2 ** 32, Math.floor(at / 2 ** 32), size, sum)
        list.write(new Uint8Array(row.buffer), { at: lines++ * line })
        end += size
        places.set(key, place)
      } catch {
        // The disk is full, or somebody cleared the store. What is there can still be read.
        full = true
      }
    },
  }
}
export type Shelf = ReturnType<typeof shelf>

/** The one of this site. None where the browser has no such files or another tab holds them. */
export async function openShelf(name: string): Promise<Shelf | undefined> {
  type Sync = FileSystemFileHandle & { createSyncAccessHandle(): Promise<Handle & { close(): void }> }
  const open: { close(): void }[] = []
  try {
    const root = await navigator.storage.getDirectory()
    const folder = await root.getDirectoryHandle(name, { create: true })
    const [parts, list] = await Promise.all(
      ['parts', 'list'].map(async (file) => {
        const handle = await (
          (await folder.getFileHandle(file, { create: true })) as Sync
        ).createSyncAccessHandle()
        open.push(handle)
        return handle
      }),
    )
    return shelf(parts, list)
  } catch {
    for (const handle of open) handle.close()
  }
}
