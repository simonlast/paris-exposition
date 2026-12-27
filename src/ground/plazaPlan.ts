// The avenue between the two palaces, behind the Porte d'honneur. Everything
// here is read from the air photograph A-144_0025 of 24 May 1925, laid flat on
// the ground with tools/airCamera.py and moved 1.2 m east, which sets the steps
// of the Petit Palais on Girault's plan. Good to about half a metre.
export type Spot = [x: number, z: number]
export const axis = 0.35
export const across = (line: Spot[]): Spot[] => line.map(([x, z]): Spot => [2 * axis - x, z]).reverse()

// The rose bed beside the avenue: a mown rim, a broad band of roses and a small lawn in the
// middle. The air photograph gives the outline and the edge of the middle, where a white line ran
// in May. The standards are read from the photograph from the steps of the Petit Palais
// (pc-esplanade-gate) and from print 361426 of the Canadian Centre for Architecture: two rows
// at the southern end, a few more along the south, and a group at the western tip.
export const roseLawn: Spot[] = [
  [14.5, -231.7],
  [31.2, -231.7],
  [31.2, -212.7],
  [24.7, -212.7],
  [14.5, -222.2],
]
export const roseMiddle: Spot[] = [
  [17.6, -228.9],
  [28.2, -228.9],
  [28.2, -215.7],
  [26.6, -216.2],
  [21.2, -222],
  [17.6, -224.3],
]
export const standards: Spot[] = [
  [29.75, -221.4],
  [29.75, -220.6],
  [29.7, -219.9],
  [29.75, -219.1],
  [29.8, -218.3],
  [29.8, -217.5],
  [29.9, -216.7],
  [29.75, -215.6],
  [29.8, -214.8],
  [29.7, -213.9],
  [28.8, -219.8],
  [28.7, -218.5],
  [28.7, -217.4],
  [28.7, -216.3],
  [28.6, -215],
  [28.5, -213.8],
  [27.6, -213.9],
  [27, -214],
  [26.3, -213.9],
  [25.8, -214.2],
  [25.4, -213.6],
  [25.1, -214.6],
  [24.5, -215.1],
  [21, -218.2],
  [18.9, -219.9],
  [18.5, -220.6],
  [18.4, -221.4],
  [18.1, -220.5],
  [17.8, -221.6],
  [17.4, -221.2],
]
export const northLawn: Spot[] = [
  [14.2, -335.7],
  [30.2, -335.7],
  [31, -313.7],
  [28.2, -311.7],
  [25.7, -308.7],
  [24.7, -304.7],
  [16.2, -304.7],
  [16.2, -306.7],
  [14.2, -306.7],
]
export const wingBed: Spot[] = [
  [35.8, -333.7],
  [40.2, -333.7],
  [43.2, -318],
  [43.2, -284],
  [38.4, -284],
  [38.2, -291],
  [36.2, -296.7],
]
// The end of the avenue, read from A-144_0024 and A-144_0029. The two agree to a
// quarter of a metre. Kerbs and trees are in tools/parisCity.py. The lawn on the
// east has a path cut into it, and shrubs at its south end.
export const cornerLawn: Spot[] = [
  [14, -341.6],
  [14, -371.4],
  [14.7, -373.8],
  [16.5, -375.6],
  [22, -378.6],
  [27, -380.4],
  [28.6, -380],
  [29.6, -378.8],
  [32.2, -374],
  [34.4, -369.6],
  [39, -363.6],
  [44.2, -357],
  [45.4, -355],
  [33.4, -352],
  [30, -352.4],
  [30, -343.6],
  [28, -343],
  [28, -341.6],
]
export const sideLawn: Spot[] = [
  [35, -351.8],
  [46, -354],
  [49.6, -348.4],
  [49.8, -346.6],
  [48.6, -345.6],
  [42, -343.4],
  [35, -343.2],
]
export const westLawn: Spot[] = [
  [-14, -359],
  [-14, -373.6],
  [-15.2, -376.4],
  [-18, -379.8],
  [-24, -384],
  [-29, -386],
  [-34, -386.2],
  [-38, -385],
  [-40, -381.4],
  [-38.4, -377.6],
  [-31, -367.4],
  [-28, -359],
]
// Rings of white bedding on both lawns. The western one is planted inside too.
export const rings: { at: Spot; r: number }[] = [
  { at: [21.4, -368], r: 3.95 },
  { at: [-22, -370.6], r: 3.95 },
]
// White posts on both corners, 8.5 m tall by their lean in the two photographs,
// and lamps of 4.5 to 5 m on the island, the refuges and the eastern corner.
export const farMasts: Spot[] = [
  [10.7, -373.3],
  [-13.4, -374],
]
export const farLamps: Spot[] = [
  [10.4, -392.9],
  [-20, -404],
  [-11, -426.2],
  [18, -414.4],
  [-10.5, -441.6],
  [28, -426.4],
  [36, -392.6],
  [46, -403.9],
]
// Shrubbery under the southern wing. It steps out towards the avenue.
export const shrubbery: Spot[] = [
  [37.7, -254.7],
  [45.2, -254.7],
  [45.2, -206],
  [34.8, -206],
  [34.8, -232.7],
  [37.7, -232.7],
]
// The low wooden fence before the shrubbery, post by post (CCA 361426): seven bays of 1.34 m,
// read on the ground. It goes on to the shrubs at both ends.
export const boxFence: Spot[] = [
  [35.2, -208.45],
  [33.9, -208.62],
  ...Array.from({ length: 13 }, (_, i): Spot => [32.61 + 0.18 * i, -208.8 - 1.328 * i]),
]
// Mouths of the paved forecourts, where taxis wait, and the lamps at their ends.
export const lamps: Spot[] = [
  [11.6, -243.8],
  [11.6, -291.7],
  [10.9, -329.7],
]
export const smallLamps: Spot[] = [
  [36.6, -240.7],
  [35.2, -297.5],
  [35.2, -320],
]

// The visitor cannot push through the shrubbery or a lamp.
export function plazaHit(x: number, z: number, r: number) {
  if (x > (z > -232.7 ? 34.8 : 37.7) - r + 0.3 && x < 45.2 && z > -254.7 - r && z < -206) return true
  if (z > -225 - r && z < -208.8 + r && x > 32.62 - 0.135 * (z + 208.9) - r && x < 45.2) return true
  return (
    [...lamps, ...farMasts].some(([a, b]) => Math.hypot(x - a, z - b) < 0.3 + r) ||
    [...smallLamps, ...farLamps].some(([a, b]) => Math.hypot(x - a, z - b) < 0.12 + r)
  )
}
