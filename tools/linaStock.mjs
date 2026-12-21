import { readFileSync } from 'node:fs'
import { decodePalette } from '../src/palette.ts'

// Use the same packed display as the browser in offline bakes and ray tests.
export const linaStock = decodePalette(
  new Uint8Array(readFileSync(new URL('../src/lina.bin', import.meta.url))).buffer,
)
