// What a part is made of, separate from its paint. The kit places thousands
// of parts by colour alone, so read the usual material from that colour and
// let a builder override it with finish() in kit.ts.
export const finishes = {
  // Hedges, water and anything else without a building finish.
  plain: 0,
  plaster: 1,
  stone: 2,
  timber: 3,
  zinc: 4,
  slate: 5,
  window: 6,
  paint: 7,
  gilt: 8,
  shopfront: 9,
  // Smooth white plaster a few months old, with no panel joints.
  coat: 10,
  // Polished white marble with grey veins. A darker paint has a net of cracks.
  marble: 11,
  // Large cast plates of staff on a timber frame, jointed and washed by hand.
  staff: 12,
  // White cast cement and staff with the pores, joints and rain of a scan.
  cast: 13,
  // The dark heart of a hedge or a clipped ball, seen between the leaves that stand before it.
  leaves: 14,
} as const
export type Finish = keyof typeof finishes

const named = new Map<number, Finish>([
  [0xe3cba8, 'stone'],
  [0x9f9079, 'stone'],
  [0xd69938, 'gilt'],
  [0x385259, 'window'],
  [0x4e5048, 'shopfront'],
  [0x526570, 'zinc'],
  [0x505865, 'slate'],
  // The Ganterie. A47096S and A47967S show one even white.
  [0xefe9dc, 'coat'],
  [0xf3efe5, 'coat'],
  [0xf7f3ea, 'coat'],
  [0xd8d2c5, 'coat'],
  // Place Clichy, one smooth pale coat with no joints and no blotches, from the
  // beams of its gallery to the pavilions (A45571X, A45499S).
  [0xf5f2ec, 'coat'],
  [0xf8f5ef, 'coat'],
  [0xcfcbc0, 'coat'],
  // La Maîtrise: stairs, columns and parapets, then the backs of the porches.
  [0xf0ece2, 'marble'],
  [0xcfc6b4, 'marble'],
  // The dark hall behind its open door. Any gloss would catch the low sun.
  [0x0b0a08, 'coat'],
  // Belgium. La Construction moderne calls its walls large plates of staff on
  // a timber frame, with no imitation of stone.
  [0xd8d3cb, 'staff'],
  [0xe1ddd6, 'staff'],
  [0xcac5bc, 'staff'],
  [0xa19d97, 'stone'],
  // The curtain wall of La Maîtrise shares its former cream.
  [0xe2dac9, 'staff'],
])

export function classify(color: number): Finish {
  const known = named.get(color)
  if (known) return known
  const r = (color >> 16) / 255,
    g = ((color >> 8) & 255) / 255,
    b = (color & 255) / 255
  const hi = Math.max(r, g, b),
    lo = Math.min(r, g, b)
  const light = (hi + lo) / 2
  const chroma = hi - lo
  // Leaves, turf and hedges belong to the planting.
  if (g === hi && g > b * 1.12 && g > r * 1.04) return 'plain'
  if (light > 0.6) return chroma < 0.3 ? 'plaster' : 'paint'
  if (r > b * 1.25 && r >= g) {
    if (light < 0.4) return 'timber'
    return chroma < 0.24 ? 'stone' : 'paint'
  }
  if (b >= r && chroma < 0.16 && light > 0.25) return 'zinc'
  if (chroma < 0.08 && light > 0.4) return 'stone'
  return 'paint'
}

// The finish travels in the fraction below 1/4096 of the instance's red. It
// needs no attribute of its own, so batches still share one geometry, and any
// other material that reads the colour sees no visible change.
export const steps = 4096
export function tag(red: number, finish: Finish, box: boolean) {
  const code = finishes[finish] + (box ? 16 : 0)
  return (Math.floor(red * steps) + (code + 0.5) / 32) / steps
}
export function readTag(red: number) {
  const code = Math.floor(((red * steps) % 1) * 32)
  return { finish: code % 16, box: code >= 16 }
}
