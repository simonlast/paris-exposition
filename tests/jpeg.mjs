import { readFileSync } from 'node:fs'

// Pixel size from the frame header, skipping any thumbnail in the metadata.
export function sizeOf(path) {
  const bytes = readFileSync(path)
  let i = 2
  while (![0xffc0, 0xffc1, 0xffc2].includes(bytes.readUInt16BE(i))) i += 2 + bytes.readUInt16BE(i + 2)
  return [bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)]
}
