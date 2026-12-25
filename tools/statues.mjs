// The light versions of all statues in one file, made with every build from
// public/sculpture. The site opens with these and fetches the full ones later.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const padded = (bytes) => Buffer.concat([bytes, Buffer.alloc(-bytes.length & 3)])

// The same file without its full shape. See decodeCast in src/kit/sculpture.ts.
export function lightCast(data) {
  const [count, faces, farCount, farFaces] = [8, 12, 16, 20].map((i) => data.readUInt32LE(i))
  const four = (n) => (n + 3) & ~3
  const full =
    four(6 * count) + four(4 * count) + four(3 * count) + four(faces * (count > 65535 ? 4 : 2))
  const head = Buffer.from(data.subarray(0, 24))
  head.writeUInt32LE(0, 8)
  head.writeUInt32LE(0, 12)
  const light = data.subarray(24 + full)
  if (
    light.length !==
    four(6 * farCount) + four(3 * farCount) + four(farFaces * (farCount > 65535 ? 4 : 2))
  )
    throw Error('A statue file has an unexpected length')
  return Buffer.concat([head, light])
}

export function lightStatues(root) {
  const folder = join(root, 'public/sculpture')
  const parts = []
  for (const file of readdirSync(folder).sort()) {
    if (!file.endsWith('.bin')) continue
    const data = readFileSync(join(folder, file))
    if (data.readUInt32BE(0) !== 0x53435532) continue
    const name = padded(Buffer.from(file.slice(0, -4)))
    const light = lightCast(data)
    const sizes = Buffer.alloc(8)
    sizes.writeUInt32LE(name.length, 0)
    sizes.writeUInt32LE(light.length, 4)
    parts.push(sizes, name, light)
  }
  return Buffer.concat(parts)
}

// Gives src/kit/sculpture.ts the address in a build, and none while developing.
export function statues() {
  const name = 'virtual:statues'
  let root, building
  return {
    name: 'light-statues',
    configResolved(config) {
      root = config.root
      building = config.command === 'build'
    },
    resolveId: (id) => (id === name ? '\0' + name : undefined),
    load(id) {
      if (id !== '\0' + name) return
      if (!building) return `export default ''`
      const folder = join(root, 'node_modules/.cache/statues')
      mkdirSync(folder, { recursive: true })
      const path = join(folder, 'statues.bin')
      writeFileSync(path, gzipSync(lightStatues(root), { level: 9 }))
      return `export { default } from ${JSON.stringify(path + '?url&no-inline')}`
    },
  }
}
