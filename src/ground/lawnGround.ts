import baked from '../baked/lawns.json' with { type: 'json' }

// Every lawn a visitor can step onto: how high the turf stands, and where a bed, a
// hedge, a trunk or a bench is in the way. tools/lawns.mjs reads it off the
// finished scene. The rim of a lawn, 60 cm wide, leads down to the walk.
const { rise } = baked
const side = 32
const key = (i: number, j: number) => (i + 512) * 1024 + j + 512
// Each square holds 0 off the lawns, else one more than twice the level, plus one
// where a visitor has room.
type Baked = { cell: number; tiles: unknown }
export function squares({ cell, tiles }: Baked) {
  const unpacked = new Map(
    Object.entries(tiles as Record<string, [number, string]>).map(([name, [low, runs]]) => {
      const [i, j] = name.split(',').map(Number)
      const cells = new Uint8Array(side * side),
        text = atob(runs)
      let at = 0
      for (let k = 0; k < text.length; k += 2)
        cells.fill(text.charCodeAt(k), at, (at += text.charCodeAt(k + 1)))
      return [key(i, j), { low, cells }]
    }),
  )
  return (x: number, z: number) => {
    const i = Math.floor(x / cell),
      j = Math.floor(z / cell)
    const tile = unpacked.get(key(i >> 5, j >> 5))
    const code = tile ? tile.cells[(j & 31) * side + (i & 31)] : 0
    return { code, low: tile?.low ?? 0 }
  }
}
const look = squares(baked)
// Undefined off the lawns, where other rules hold.
export function lawnRoom(x: number, z: number) {
  const { code } = look(x, z)
  return code ? code % 2 === 0 : undefined
}
export function lawnHeight(x: number, z: number) {
  const { code, low } = look(x, z)
  return code ? (low + ((code - 1) >> 1)) * rise : undefined
}
