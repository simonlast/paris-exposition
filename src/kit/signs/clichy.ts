import { arc, type Form } from './pen.ts'
import { dot, letter, strip } from './sticks.ts'
import type { Sign } from './relief.ts'

// The Place Clichy shop. Tall letters of one thin round-ended strip stand off
// the plaster. Every edge is read from A45499S, straightened on the wall
// at 300 pixels per metre, and written down here as those pixels.
type Mark = [letter: string, left: number, right?: number]
const cap = 0.362,
  thick = 0.019
const metres = (px: number) => px / 300 - 2
function row(foot: number, marks: Mark[]): Form[] {
  return marks.flatMap(([c, l, r]) => {
    const x = metres(l)
    // A colon spread to the top and foot of the line parts the plain uprights.
    if (c === ':') return [foot + 0.012, foot + cap - 0.012].map((y) => dot([x, y], 0.017))
    if (r === undefined) return letter('I', x - thick / 2, x + thick / 2, foot, cap, thick)
    return letter(c, x, metres(r), foot, cap, thick)
  })
}
const feet = [0.99, 0.57, 0.13]
// prettier-ignore
const corner: Mark[][] = [
  [['I', 172], [':', 199], ['I', 228], ['T', 272, 305], ['O', 315, 350], ['I', 370], ['L', 390, 424],
    ['E', 442, 475], ['T', 487, 522], ['T', 542, 577], ['E', 592, 625], ['S', 639, 674], ['M', 714, 750],
    ['O', 766, 804], ['D', 819, 854], ['E', 870, 902], ['S', 916, 950], ['I', 986], [':', 1005], ['I', 1024]],
  [['I', 175], ['A', 196, 230], ['R', 243, 277], ['T', 285, 320], ['I', 338], ['C', 358, 394],
    ['L', 410, 444], ['E', 460, 492], ['S', 509, 544], ['D', 581, 616], ['E', 633, 666], ['S', 693, 727],
    ['P', 747, 781], ['O', 799, 835], ['R', 859, 893], ['T', 903, 937], ['S', 949, 984], ['I', 1024]],
  [['I', 177], [':', 202], ['I', 228], [':', 255], ['I', 282], ['A', 325, 359], ['M', 373, 412],
    ['E', 427, 461], ['U', 476, 514], ['B', 527, 563], ['L', 579, 613], ['E', 628, 661], ['M', 677, 716],
    ['E', 734, 767], ['N', 782, 820], ['T', 833, 869], ['I', 905], [':', 935], ['I', 965], [':', 994], ['I', 1024]],
]
// prettier-ignore
const front: Mark[][] = [
  [['I', 202], [':', 231], ['I', 262], ['T', 316, 351], ['A', 357, 391], ['P', 405, 440], ['I', 458],
    ['S', 479, 514], ['D', 550, 584], ['O', 610, 646], ['R', 664, 698], ['I', 716], ['E', 735, 769],
    ['N', 783, 820], ['T', 833, 868], ['I', 918], [':', 947], ['I', 978]],
  [['I', 205], [':', 224], ['I', 243], [':', 263], ['I', 283], ['A', 315, 348], ['M', 365, 404],
    ['E', 414, 447], ['U', 461, 499], ['B', 514, 548], ['L', 562, 596], ['E', 610, 646], ['M', 661, 698],
    ['E', 712, 744], ['N', 759, 797], ['T', 806, 841], ['I', 886], [':', 910], ['I', 935], [':', 957], ['I', 980]],
  [['L', 203, 238], ['A', 252, 288], ['M', 322, 359], ['A', 372, 407], ['I', 421], ['S', 438, 474],
    ['O', 487, 523], ['N', 532, 570], ['D', 614, 650], ['E', 667, 699], ['S', 714, 749], ['T', 803, 836],
    ['A', 837, 866], ['P', 883, 918], ['I', 936], ['S', 952, 986]],
]
// Towards the gallery the last line ends in ÇAIS, and two uprights end the line
// above it (A47098). The pillars hide the rest: the first word and the two upper
// lines are taken from the south front. Inferred.
// prettier-ignore
const north: Mark[][] = [
  front[0],
  front[1],
  [['I', 203], [':', 226], ['I', 249], ['T', 279, 312], ['A', 318, 351], ['P', 364, 398], ['I', 415], ['S', 433, 467],
    ['F', 505, 537], ['R', 552, 586], ['A', 598, 632], ['N', 646, 683], ['Ç', 698, 733], ['A', 744, 778], ['I', 794],
    ['S', 811, 845], ['I', 913], [':', 945], ['I', 978]],
]
const lines = (rows: Mark[][]) => rows.flatMap((marks, i) => row(feet[i], marks))

export type ClichyFace = 'corner' | 'front' | 'north' | 'east' | 'west' | 'door'
export function clichySign(face: ClichyFace): () => Sign {
  return () => {
    // Flat strips held just off the plaster: thin from the side, with a shadow about two
    // thirds of a stroke away, as on the sunlit front in A45499S.
    const raised = { depth: 0.01, gap: 0.0065 }
    if (face === 'corner') return { ...raised, forms: lines(corner) }
    if (face === 'front') return { ...raised, forms: lines(front) }
    if (face === 'north') return { ...raised, forms: lines(north) }
    if (face === 'east') {
      // Edges in pixels of A45571X, 81 to the metre along the wall. The name sits
      // a little north of the middle of the raised part.
      // prettier-ignore
      const name: Mark[][] = [
        [['P', 650, 661], ['L', 664, 674], ['A', 678, 688], ['C', 691.5, 701], ['E', 705, 714]],
        [['C', 650, 660.5], ['L', 663.5, 673], ['I', 676, 678.2], ['C', 681, 690.5], ['H', 693.5, 702], ['Y', 705, 714]],
      ]
      const x = (px: number) => (px - 682) / 82
      return {
        ...raised,
        forms: name.flatMap((marks, i) =>
          marks.flatMap(([c, l, r]) => letter(c, x(l), x(r!), [0.485, 0.06][i], 0.36, 0.021, 0.46)),
        ),
      }
    }
    if (face === 'door') {
      // One line over the door, read between the piers in A45590.
      let at = -0.92
      return {
        depth: 0.012,
        gap: 0.004,
        forms: [...'PLACE CLICHY'].flatMap((c) => {
          const l = at,
            wide = c === 'I' ? 0.024 : c === ' ' ? 0.07 : 0.115
          at += wide + 0.055
          return c === ' ' ? [] : letter(c, l, l + wide, 0, 0.19, 0.024, 0.46)
        }),
      }
    }
    // The ring measures half a metre in A45590.
    const t = 0.044,
      k = 1.22
    const at = (x: number, y: number, rx: number, ry: number, from: number, to: number, n: number) =>
      arc(x * k, y * k, rx * k, ry * k, from, to, n)
    return {
      ...raised,
      forms: [
        [at(0, 0, 0.206, 0.206, 0, 360, 40).slice(1), at(0, 0, 0.17, 0.17, 360, 0, 40).slice(1)],
        ...strip(at(-0.012, -0.008, 0.088, 0.135, 62, 298, 26), t),
        ...strip(
          [
            [0.012, -0.185 * k],
            [0.012, 0.19 * k],
          ],
          t,
        ),
        ...strip(at(0.01, 0.085, 0.076, 0.082, -90, 90, 14), t),
      ],
    }
  }
}
