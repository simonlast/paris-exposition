import places from './places.json' with { type: 'json' }
export { places }
export type Place = (typeof places)[number]
export const rad = Math.PI / 180
export const banks = (x: number) => -x * 0.1
export const deck = (x: number, z: number) =>
  Math.abs(x) < 21 && Math.abs(z) < 70 ? 1.38 * (1 - (z / 70) ** 2) : 0
// Ease the eye down where the footway meets the embankment. The pier
// width and the cambered road end at different lines on the plan.
export function groundHeight(x: number, z: number) {
  const edge = Math.max(0, Math.min(1, (21 - Math.abs(x)) / 1.75, 70 - Math.abs(z)))
  const curb = Math.max(0, Math.min(1, (Math.abs(x) - 6.28) / 0.2))
  return edge * (deck(x, z) + 0.044 + 0.13 * curb)
}
export function inside(p: Place, x: number, z: number, pad = 0.45) {
  const a = p.rot * rad,
    c = Math.cos(a),
    s = Math.sin(a)
  const dx = Math.abs((x - p.x) * c + (z - p.z) * s),
    dz = Math.abs((z - p.z) * c - (x - p.x) * s)
  if (
    p.ref === '76' &&
    p.w > 40 &&
    dx < p.w / 2 + pad &&
    (x - p.x) * c + (z - p.z) * s > p.w / 2 - 12 - pad &&
    dz < 7.5 + pad
  )
    return true
  if (p.kind === 'pomone' || p.kind === 'primavera') {
    const u = p.kind === 'pomone' ? p.x - x : x - p.x
    const r = (u - (z - p.z)) / Math.SQRT2,
      d = Math.abs(u + z - p.z) / Math.SQRT2
    if (p.kind === 'primavera')
      return (
        Math.hypot(dx, dz) < p.w * 0.48 + pad ||
        (r > 0 && Math.hypot(r / (13.1 + pad), d / (6.1 + pad)) < 1)
      )
    return (
      (d < 7.1 + pad && Math.abs(r) < 7.1 + pad) ||
      (d < 10 + pad && Math.abs(r) < 4.25 + pad) ||
      (d < 4.25 + pad && r > -10 - pad && r < 0) ||
      (d < 5.5 + pad && r > 0 && r < 12.2 + pad)
    )
  }
  if (p.kind === 'gate')
    return Math.min(Math.hypot(dx - 9.24, dz - 3.83), Math.hypot(dx - 3.83, dz - 9.24)) < 1.8 + pad
  if (p.kind === 'honour')
    return (Math.abs(dx - 11) < 1.3 + pad || Math.abs(dx - 15) < 1.3 + pad) && dz < 1.3 + pad
  if (p.kind === 'hotel' && Math.hypot(x - p.x - p.w * 0.37, z - p.z) < 4.85 + pad) return true
  if (['octagon', 'pool', 'fountain', 'louvre'].includes(p.kind))
    return Math.hypot(dx, dz) < p.w * 0.48 + pad
  return dx < p.w / 2 + pad && dz < p.d / 2 + pad
}
export function walkable(x: number, z: number) {
  if (
    x < -834 ||
    x > 366 ||
    z > 625 ||
    z < -412 ||
    (z - banks(x) > 146 && Math.abs(x) > 145) ||
    (z < -180 && x < -245) ||
    (z < -280 && x > 185)
  )
    return false
  const river = Math.abs(z - banks(x))
  const apronX = (x - (z - 56) * 0.1) / Math.sqrt(1.01)
  if (apronX > -53.3 && apronX < -24.7 && z > 0 && river < 79) return false
  if (river < 58 && Math.abs(x) > 19.25 && Math.abs(x + 231 + 0.04 * (z - 23)) > 8.45) return false
  if (Math.abs(Math.abs(x) - 24) < 3 && Math.abs(Math.abs(z) - 66) < 3) return false
  if (
    Math.abs(Math.abs(x) - 11.25) < 3.63 &&
    [6.75, 47.25, 52.5, 61.5].some((edge) => Math.abs(Math.abs(z) - edge) < 0.8)
  )
    return false
  const az = Math.abs(z)
  if (
    Math.abs(Math.abs(x) - 11.25) < 3.85 &&
    [9.75, 21.25, 32.75, 44.25, 57].some((p) => Math.abs(az - p) < 1.1)
  )
    return false
  return !places.some((p) => inside(p, x, z))
}
export type View = { x: number; z: number; y: number; yaw: number; pitch: number }
export type Stop = View & { name: string; zone: string; ref: string; photo: string; note: string }
function stop(
  name: string,
  zone: string,
  ref: string,
  photo: string,
  note: string,
  x: number,
  z: number,
  y: number,
  yaw: number,
  pitch: number,
): Stop {
  return { name, zone, ref, photo, note, x, z, y, yaw, pitch }
}
// yaw zero faces the Grand Palais, +90 toward Concorde.
export const stops = [
  stop(
    'Pont Alexandre III',
    'La Seine',
    '61',
    'A73764X',
    'The bridge became a shopping street for the fair. The guide described 44 shops with displays toward both the road and the river. The plan marks the gallery runs. Individual addresses and the number of tenants per bay remain uncertain.',
    70,
    94,
    29,
    -37,
    -11,
  ),
  stop(
    'Rue des Boutiques',
    'Pont Alexandre III',
    '61',
    'A47195',
    'L’Acropole’s three projecting display cases alternate with two recessed doors. The glass panels use motifs from Auguste Léon’s October photograph. The relief and lettering are modeled in depth. Case contents, proportions, colours and location are approximate.',
    3,
    -25.4,
    1.72,
    104,
    13,
  ),
  stop(
    'Pavillon Primavera',
    'Esplanade des Invalides',
    '47',
    'A47102S',
    'The Printemps department store chose a round pavilion with a swelling, textured roof. Its silhouette distinguishes it from the stepped Pomone pavilion across the avenue.',
    0,
    97,
    2,
    -134,
    10,
  ),
  stop(
    'Manufacture de Sèvres',
    'Esplanade des Invalides',
    '37',
    'A45492',
    'Two wings frame a water garden on the great axis of the exhibition. The view past the pool toward the Invalides is a useful test of the reconstructed scale.',
    0,
    239,
    3,
    180,
    3,
  ),
  stop(
    'Hôtel du Collectionneur',
    'Esplanade des Invalides',
    '19',
    'A45494',
    'A curved central salon anchored this showcase for Émile-Jacques Ruhlmann. Compare the model’s stepped white volumes with the photograph. Only the exterior is represented.',
    2,
    305,
    2,
    -123,
    7,
  ),
  stop(
    'Fontaine Lalique',
    'Cour des Métiers',
    '9',
    'A45486',
    'The glass fountain Les Sources de France rose in 17 octagonal tiers. Its 15-metre height is documented by the Musée Lalique. The individual glass figures remain to be modeled.',
    1,
    458,
    2,
    180,
    6,
  ),
  stop(
    'Pavillon de la Pologne',
    'Cours la Reine',
    '66',
    'A45677',
    'The faceted lantern rises above a compact entrance on the Cours la Reine. The tower’s lattice and height are provisional readings of the photographs.',
    202,
    -147,
    2,
    175,
    20,
  ),
  stop(
    'Porte de la Concorde',
    'Cours la Reine',
    'C',
    'A47212S',
    'This eastern entrance gathered a ring of high piers around an open space. The exact pier positions here are inferred from a view taken in October.',
    359,
    -158,
    2,
    -95,
    14,
  ),
  stop(
    'Grand Palais',
    'Rive droite',
    'GP',
    'A46143S',
    'The existing exhibition hall held French and foreign sections. The master plan includes a separate inset for its first floor. The nave is blocked out here as an exterior landmark.',
    -4,
    -224,
    6,
    -67,
    9,
  ),
  stop(
    'Village français',
    'Rive droite',
    '120',
    'A48011',
    'The western grounds continued past the Pont des Invalides. The village is represented by its overall plan envelope. Its lanes and individual buildings await more detailed tracing.',
    -379,
    -78,
    3,
    -145,
    9,
  ),
]
export const dist = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z)
export function approach(p: Place): View {
  const angle = Math.atan2(-p.x, Math.abs(p.x) < 65 ? -p.z : 100 - p.z)
  for (const offset of [12, 6, 2])
    for (let i = 0; i < 40; i++) {
      const a = angle + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI) / 20
      const r =
        Math.min(
          p.w / 2 / Math.abs(Math.sin(a - p.rot * rad)),
          p.d / 2 / Math.abs(Math.cos(a - p.rot * rad)),
        ) + offset
      const x = p.x + r * Math.sin(a),
        z = p.z + r * Math.cos(a)
      if (walkable(x, z)) return { x, z, y: 1.72, yaw: -a / rad, pitch: Math.min(20, p.h * 0.65) }
    }
  throw new Error('Unreachable location: ' + p.name)
}
