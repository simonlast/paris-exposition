// How much of each plant's flowers and leaves can still be seen at its lighter
// levels, against the level drawn close up. Counted on a small picture from
// three sides and a little above, so that hidden petals do not count.
//
//   node tools/plants/coverage.mjs [--write] [species …]
//
// With --write it corrects src/plants/plantSwell.json, which makes up for what a level
// loses. Run it two or three times, until the shares hold near 1.
import { readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'

const write = process.argv.includes('--write')
const want = process.argv.slice(2).filter((a) => a !== '--write')
const server = await createServer({ logLevel: 'silent', server: { middlewareMode: true, hmr: false, watch: null } })
const { nursery, raisePlants, habit } = await server.ssrLoadModule('/src/plants/bedding.ts')
const shapes = raisePlants()
const cell = 0.003,
  size = 700
function seen(g) {
  const p = g.attributes.position.array,
    data = g.attributes.data.array,
    index = g.index.array
  const count = [0, 0]
  for (const turn of [0, 2.1, 4.2]) {
    const c = Math.cos(turn),
      s = Math.sin(turn),
      ce = Math.cos(0.45),
      se = Math.sin(0.45)
    const depth = new Float32Array(size * size).fill(-1e9),
      kind = new Uint8Array(size * size)
    const at = (i) => {
      const x = p[3 * i] * c - p[3 * i + 2] * s,
        z = p[3 * i] * s + p[3 * i + 2] * c,
        y = p[3 * i + 1]
      return [x / cell + size / 2, (y * ce - z * se) / cell + size / 3, y * se + z * ce]
    }
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, d] = [at(index[t]), at(index[t + 1]), at(index[t + 2])]
      const area = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])
      if (Math.abs(area) < 1e-9) continue
      const petal = Math.round(data[4 * index[t] + 2] / 32) === 3 ? 1 : 2
      const range = (k) => [Math.max(0, Math.ceil(Math.min(a[k], b[k], d[k]))), Math.min(size - 1, Math.floor(Math.max(a[k], b[k], d[k])))]
      const [x0, x1] = range(0),
        [y0, y1] = range(1)
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const v = ((x - a[0]) * (d[1] - a[1]) - (y - a[1]) * (d[0] - a[0])) / area,
            w = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / area
          if (v < 0 || w < 0 || v + w > 1) continue
          const z = a[2] + v * (b[2] - a[2]) + w * (d[2] - a[2])
          if (z > depth[y * size + x]) {
            depth[y * size + x] = z
            kind[y * size + x] = petal
          }
        }
    }
    for (const k of kind) if (k) count[k - 1]++
  }
  return count
}
const plants = {}
nursery.forEach(({ kind, level }, i) => {
  if (habit(kind) || (want.length && !want.includes(kind)) || level.fine || /sward|rough|crumbs/.test(kind)) return
  const sum = ((plants[kind] ??= {})[level.name.slice(3) || 'near'] ??= [0, 0])
  seen(shapes[i]).forEach((n, k) => (sum[k] += n))
})
for (const [kind, { near, ...levels }] of Object.entries(plants))
  console.log(
    kind.padEnd(13),
    Object.entries(levels)
      .map(([name, [petals, leaves]]) => `${name} ${near[0] ? 'flowers ' + (petals / near[0]).toFixed(2) + ' ' : ''}leaves ${(leaves / near[1]).toFixed(2)}`)
      .join(' | '),
  )
if (write) {
  const path = 'src/plants/plantSwell.json',
    table = JSON.parse(readFileSync(path, 'utf8'))
  for (const [kind, { near, ...levels }] of Object.entries(plants))
    for (const [name, got] of Object.entries(levels)) {
      const key = kind + ' · ' + name
      const old = table[key] ?? [1, 1]
      // Fluffy heads such as ageratum look fuller than they count, so nothing
      // shrinks but the climbing rose, whose far level showed 15 times too much.
      // Leaves hide each other, so only a real loss is made up.
      const next = [0, 1].map((k) => {
        const share = near[k] ? got[k] / near[k] : 1
        if (!share || (k && share > 0.85 && old[1] === 1)) return old[k]
        return +Math.min(k ? 1.5 : 2.6, Math.max(k || kind !== 'pillarRose' ? 1 : 0.4, old[k] * share ** -0.5)).toFixed(2)
      })
      if (next.some((v) => v !== 1)) table[key] = next
    }
  writeFileSync(path, '{\n' + Object.entries(table).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n')
}
await server.close()
process.exit(0)
