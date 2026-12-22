// Buildings of the Cours Albert Ier, traced from plates IX and XI of the
// official plans. Each plate has its own frame in metres: x runs east and z
// south to the river, almost along the site's own axes. The outlines are good
// to about 0.2 m. The frames are tied to the river wall and the bridges on the
// survey photographs of the IGN, to about a metre. See docs/places/positions.md.
// Plain data, no three.js.
export type Point = readonly [x: number, z: number]
export const frames = {
  IX: { x: -389.9, z: -63.4, bearing: -5.54 },
  XI: { x: -645, z: -22.35, bearing: -6.05 },
} as const
export type Plate = keyof typeof frames
export interface Plot {
  name: string
  plate: Plate
  outline: readonly Point[]
}
const plot = (name: string, plate: Plate, ...outline: Point[]): Plot => ({ name, plate, outline })
export const plots = {
  Q120: plot('Cimetière', 'IX', [20.9, -10.9], [50.2, -10.9], [50.2, -4.4], [48.8, -2.6], [44.9, -2.6], [44.9, -1.9], [25.9, -1.9], [25.9, -2.9], [22.6, -2.9], [20.9, -4.6]),
  E: plot('Église', 'IX', [32.5, 2.1], [37.9, 2.1], [37.9, 5.3], [39, 5.3], [39, 6.4], [40, 6.4], [40, 7.6], [41.2, 7.6], [42.1, 8.6], [42.1, 11.9], [41, 12.9], [40, 12.9], [40, 13.9], [39, 13.9], [39, 15], [38.1, 15], [38.1, 16.2], [32.5, 16.2], [32.5, 15], [31.6, 15], [31.6, 13.9], [30.5, 13.9], [30.5, 12.8], [29.4, 12.8], [28.4, 11.8], [28.4, 8.6], [29.4, 7.6], [30.4, 7.6], [30.4, 6.4], [31.4, 6.4], [31.4, 5.3], [32.5, 5.3]),
  A120: plot('Maison du marbrier', 'IX', [45, 2.1], [53.4, 2.4], [53.4, 4.6], [49.6, 6.7], [45, 6.9]),
  B120: plot('Bazar des Magasins réunis', 'IX', [52.9, 14], [54.4, 15.8], [54.4, 21.3], [51.9, 21.3], [51.5, 22.1], [49.2, 22.1], [46.5, 20.3], [46.5, 18.4]),
  C120: plot('Pharmacie', 'IX', [54.5, 15.8], [66.4, 15.8], [66.4, 21.9], [61.9, 21.9], [61.9, 21.4], [54.5, 21.4]),
  D120: plot('Poste médical', 'IX', [56.5, 11.3], [58.4, 13.3], [58.1, 15.8], [54.5, 15.8], [52.9, 14]),
  DD120: plot('Maison du sabotier', 'IX', [59.2, 9.1], [65.8, 9.1], [65.8, 15.8], [58.1, 15.8], [58.4, 13.3], [56.5, 11.3]),
  R120: plot('Express-bar', 'IX', [52.4, -7.2], [55.4, -7.2], [55.4, -2.6], [52.4, -2.6]),
  E120: plot('Maison de Tous', 'IX', [7.4, 4.5], [18, 4.5], [18, 11.8], [19.8, 13.5], [19.8, 16.9], [7.4, 16.9]),
  F120: plot('Mairie', 'IX', [-3.7, 5.2], [7.3, 4.7], [7.3, 16.9], [-3.7, 17.4]),
  G120: plot('Maison du tisserand', 'IX', [-3.8, 5.2], [-5.7, 5.4], [-9.5, 8.1], [-10.3, 9.9], [-12.6, 9.9], [-12.6, 16.3], [-3.7, 16.6]),
  H120: plot('Maison bourgeoise', 'IX', [-21.3, 9.9], [-20.9, 8.2], [-17.6, 8.2], [-14.4, 8.2], [-13.9, 9.9], [-12.6, 9.9], [-12.6, 17.3], [-21.3, 17.3]),
  I120: plot('Auberge La Potée lorraine', 'IX', [-30.9, 2.7], [-23.3, 2.7], [-23.3, 10], [-21.3, 10], [-21.3, 17.4], [-30.9, 17.7]),
  J120: plot('Boulangerie Au Pain de France', 'IX', [-39.3, 2.7], [-31.2, 2.4], [-31.2, 14.1], [-36.7, 14.1], [-36.7, 10], [-39.3, 10]),
  A124: plot('Maison de Bretagne', 'IX', [-58.1, 3.8], [-41.3, 3.4], [-41.3, 2.7], [-39.3, 2.7], [-39.3, 14.6], [-42.8, 18.1], [-54.6, 18.2], [-58, 14.9]),
  N120: plot('Poissonnerie', 'IX', [9.2, -4.6], [15.5, -4.6], [15.5, -2.2], [9.2, -2.2]),
  L120: plot('Groupe sanitaire', 'IX', [-23.7, -8.2], [-17.2, -8.2], [-17.2, -5.1], [-23.7, -5.1]),
  K120: plot('Transformateurs', 'IX', [-55.4, -6.5], [-52.7, -6.5], [-52.7, -3.7], [-55.4, -3.7]),
  S120: plot('Boutique de brodeuse', 'IX', [-40.9, -9.8], [-35.3, -9.8], [-34.9, -8], [-41.2, -8]),
  // The plate has these two numbers the other way round, see research/atlas/transformer.md.
  A136A: plot('Transformateurs électriques', 'IX', [-52.1, 27.6], [-47.9, 27.6], [-47.9, 31.8], [-52.1, 31.8]),
  A136: plot('Pavillon Carde', 'IX', [-43.7, 29.1], [-30.3, 29.1], [-30.3, 38.7], [-43.7, 38.7]),
  A134: plot('Bar du village', 'IX', [-25.8, 30.2], [-22.8, 30.2], [-22.8, 32.5], [-20.4, 32.5], [-19, 33.9], [-19, 35.8], [-20.4, 37.1], [-25.8, 37.1]),
  A132: plot('École', 'IX', [-9.1, 28.2], [4.3, 28.2], [4.3, 37.5], [-9.1, 37.8]),
  A130: plot('Pavillon Albert Picha', 'IX', [5.2, 31.4], [8, 31.4], [8, 37.4], [5.2, 37.4]),
  A128: plot('Restaurant du village', 'IX', [31.3, 27.5], [53, 27.5], [53, 39.5], [31.3, 39.5]),
  A140: plot('Pavillon de l’Horticulture', 'IX', [-131.9, 0.5], [-71.1, -0.4], [-70.9, 20.4], [-131.7, 21.2]),
  A140bis: plot('Serre Cochu', 'IX', [-90.6, 30.7], [-81.2, 30.7], [-81.2, 31.9], [-78.4, 31.9], [-78.4, 34.7], [-81, 34.7], [-81, 36.1], [-90.6, 36.1]),
  A142: plot('Pavillon de l’Afrique du Nord', 'XI', [59.7, -12.1], [116.8, -12.3], [116.8, 1.3], [59.8, 1.5]),
  A142bis: plot('Souks', 'XI', [71, 14.4], [74.6, 14.4], [74.6, 19.3], [102.1, 19.1], [102.1, 14.3], [105.6, 14.3], [105.6, 23], [102.1, 23], [102.1, 26.2], [74.6, 26.2], [74.6, 23.2], [71, 23.2]),
  A146: plot('Pavillon de l’Afrique française', 'XI', [24.8, -11.8], [37, -11.5], [37, -9], [44.75, -9], [44.75, -4.35], [45.7, -4.35], [45.6, 4.3], [44.3, 4.3], [44.3, 8.4], [37, 8.3], [37, 10.8], [24.7, 10.8], [24.7, 8.3], [22, 5.3], [19.1, 5.3], [19.1, -6.6], [22, -6.6], [24.8, -9.4]),
  A150: plot('Pavillon de l’Asie française', 'XI', [-31.2, -13.2], [-25.8, -13.2], [-19.6, -12.5], [-17.8, -12.7], [-12.2, -12.9], [-12.2, -7.4], [-8.4, -7.4], [-8.4, 7.1], [-12.2, 7.1], [-12.2, 12.7], [-19.6, 13.2], [-31.2, 12.5], [-31.2, 7.1], [-34.2, 6.8], [-34.2, -7.6], [-31.2, -7.6]),
  A148: plot('Pavillon de l’Art colonial', 'XI', [-8.6, 16.9], [2, 16.9], [2, 9.2], [8.3, 9.2], [8.3, 17.1], [18.7, 17.1], [18.7, 28.5], [8.3, 28.5], [6.9, 30.5], [3.3, 30.5], [1.8, 28.5], [-8.6, 28.5]),
  A150bis: plot('Maison isotherme', 'XI', [-61.5, 13.3], [-49.5, 13.3], [-49.5, 24], [-63.1, 24]),
}
export type Building = keyof typeof plots

export function toSite(plate: Plate, x: number, z: number): Point {
  const f = frames[plate],
    a = (f.bearing * Math.PI) / 180
  return [f.x + x * Math.cos(a) - z * Math.sin(a), f.z + x * Math.sin(a) + z * Math.cos(a)]
}
export function toPlate(plate: Plate, x: number, z: number): Point {
  const f = frames[plate],
    a = (f.bearing * Math.PI) / 180,
    u = x - f.x,
    v = z - f.z
  return [u * Math.cos(a) + v * Math.sin(a), v * Math.cos(a) - u * Math.sin(a)]
}
