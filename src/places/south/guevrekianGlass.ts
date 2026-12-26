// The panes of the glass ball in Guévrékian's garden, traced from A47133S. Points are read
// from the photograph enlarged twelve times, from its pixel (176, 222). `rim` points lie on
// the outline of the ball. Marks are pieces of other glass within a pane, back to front.
type Point = readonly [x: number, y: number]
type Mark = { tone: number; line: Point[] }
const oval = (x: number, y: number, w: number, h: number, from = 0, to = 2 * Math.PI): Point[] =>
  Array.from({ length: 21 }, (_, i) => {
    const a = from + ((to - from) * i) / 21
    return [x + w * Math.cos(a), y + h * Math.sin(a)]
  })
const at = (x: number, y: number) => ({ at: [x, y] as Point, rim: false })
const rim = (x: number, y: number) => ({ at: [x, y] as Point, rim: true })
const nodes: Record<string, { at: Point; rim: boolean }> = {
  a: at(505, 378),
  b: at(760, 465),
  c: at(605, 595),
  d: at(420, 660),
  e: at(180, 660),
  f: at(185, 965),
  g: at(400, 970),
  h: at(620, 890),
  i: at(840, 785),
  j: at(1025, 615),
  k: at(1170, 392),
  l: at(905, 250),
  m: at(640, 172),
  o: at(270, 372),
  q: at(1025, 1010),
  r: at(1240, 820),
  s: at(1390, 585),
  t: at(1200, 215),
  u: at(945, 125),
  v: at(1425, 400),
  w: at(1510, 780),
  x: at(1390, 1005),
  y: at(1195, 1240),
  z: at(735, 1170),
  A: at(460, 1240),
  B: at(260, 1215),
  C: at(860, 1385),
  D: at(610, 1440),
  E: at(225, 595),
  R0: rim(145, 435),
  R1: rim(270, 250),
  R2: rim(420, 160),
  R3: rim(560, 90),
  R4: rim(790, 40),
  R5: rim(960, 45),
  R6: rim(1100, 80),
  R7: rim(1290, 190),
  R8: rim(1440, 330),
  R9: rim(1545, 560),
  S0: rim(1558, 780),
  S1: rim(1545, 960),
  S2: rim(1440, 1190),
  S3: rim(1330, 1320),
  S4: rim(1200, 1420),
  S5: rim(850, 1532),
  S6: rim(560, 1487),
  S7: rim(370, 1390),
  S8: rim(250, 1280),
  S9: rim(100, 1040),
  T0: rim(65, 870),
  T1: rim(90, 600),
}
const lilac = 0xb3a0aa,
  violet = 0x6d586b,
  plum = 0x4d3545,
  milk = 0xf0e9dc,
  cream = 0xcdc4b0,
  grey = 0x9f9792,
  moss = 0x747c74,
  sage = 0xa9b3a1,
  jade = 0x567c70,
  deep = 0x1f3a38
const panes: { of: string[]; tone: number; marks?: Mark[] }[] = [
  { of: ['a', 'b', 'c'], tone: milk },
  {
    of: ['b', 'j', 'i', 'c'],
    tone: lilac,
    marks: [
      {
        tone: milk,
        line: [
          [755, 472],
          [1010, 605],
          [620, 598],
        ],
      },
    ],
  },
  { of: ['c', 'i', 'h'], tone: cream },
  {
    of: ['d', 'c', 'h', 'g'],
    tone: 0x81707f,
    marks: [
      {
        tone: 0xbdb4a2,
        line: [
          [426, 664],
          [600, 602],
          [612, 880],
        ],
      },
    ],
  },
  { of: ['e', 'd', 'g', 'f'], tone: 0x5f4e5e },
  {
    of: ['o', 'a', 'c', 'd', 'e', 'E'],
    tone: grey,
    marks: [
      {
        tone: moss,
        line: [
          [362, 385],
          [440, 480],
          [400, 560],
          [330, 610],
          [250, 585],
          [300, 510],
        ],
      },
      {
        tone: milk,
        line: [
          [275, 385],
          [356, 385],
          [300, 505],
          [225, 580],
          [252, 480],
        ],
      },
      {
        tone: 0xb7aca3,
        line: [
          [430, 470],
          [470, 440],
          [470, 620],
          [425, 640],
        ],
      },
    ],
  },
  {
    of: ['R0', 'o', 'E', 'T1'],
    tone: 0xa89fa4,
    marks: [
      {
        tone: sage,
        line: [
          [130, 530],
          [200, 480],
          [220, 590],
          [110, 595],
        ],
      },
    ],
  },
  {
    of: ['E', 'e', 'f', 'T0', 'T1'],
    tone: 0xc2bd9f,
    marks: [
      {
        tone: lilac,
        line: [
          [100, 610],
          [150, 625],
          [100, 840],
          [72, 860],
        ],
      },
    ],
  },
  {
    of: ['a', 'm', 'l', 'b'],
    tone: 0xc0b5ae,
    marks: [
      {
        tone: milk,
        line: [
          [632, 200],
          [680, 260],
          [570, 390],
          [520, 370],
        ],
      },
      {
        tone: lilac,
        line: [
          [650, 180],
          [890, 250],
          [820, 330],
          [690, 245],
        ],
      },
      { tone: moss, line: oval(695, 330, 112, 80) },
    ],
  },
  {
    of: ['b', 'l', 'k', 'j'],
    tone: 0xa9a6aa,
    marks: [
      {
        tone: 0x94858c,
        line: [
          [905, 262],
          [1000, 305],
          [860, 350],
        ],
      },
      {
        tone: 0xb8a9a8,
        line: [
          [860, 350],
          [1000, 305],
          [1000, 480],
          [930, 550],
          [790, 470],
        ],
      },
      {
        tone: milk,
        line: [
          [850, 400],
          [905, 372],
          [975, 400],
          [1012, 470],
          [1000, 550],
          [950, 560],
          [940, 480],
          [905, 430],
        ],
      },
      {
        tone: 0x7f9cb0,
        line: [
          [1060, 400],
          [1130, 400],
          [1100, 480],
          [1050, 470],
        ],
      },
    ],
  },
  {
    of: ['o', 'R0', 'R1', 'R2', 'm', 'a'],
    tone: 0xcbb3b6,
    marks: [
      {
        tone: 0xaaa893,
        line: [
          [262, 290],
          [340, 240],
          [370, 360],
          [280, 365],
        ],
      },
    ],
  },
  {
    of: ['m', 'R2', 'R3', 'R4', 'u'],
    tone: 0xc3b8bf,
    marks: [
      {
        tone: 0x9f8ca3,
        line: [
          [700, 130],
          [790, 60],
          [900, 110],
          [900, 150],
          [760, 170],
        ],
      },
    ],
  },
  { of: ['m', 'u', 'l'], tone: 0xa794a6 },
  { of: ['u', 'R4', 'R5', 'R6', 't'], tone: 0xb3a6ae },
  {
    of: ['l', 'u', 't', 'k'],
    tone: 0xa8a3ac,
    marks: [
      {
        tone: 0x93728a,
        line: [
          [1040, 210],
          [1150, 230],
          [1160, 360],
          [1120, 340],
        ],
      },
      {
        tone: milk,
        line: [
          [945, 145],
          [1010, 200],
          [1060, 270],
          [1140, 365],
          [920, 245],
        ],
      },
    ],
  },
  {
    of: ['t', 'R6', 'R7', 'R8', 'v'],
    tone: 0xa39fa6,
    marks: [
      {
        tone: 0xe0dbd4,
        line: [
          [1215, 190],
          [1290, 260],
          [1390, 320],
          [1330, 318],
          [1250, 262],
        ],
      },
    ],
  },
  {
    of: ['k', 't', 'v', 's'],
    tone: 0xa3949d,
    marks: [
      {
        tone: 0x8f8187,
        line: [
          [1205, 235],
          [1330, 320],
          [1310, 350],
          [1195, 330],
        ],
      },
    ],
  },
  {
    of: ['j', 'k', 's', 'r'],
    tone: 0x8e8f97,
    marks: [
      {
        tone: 0xcfc6ae,
        line: [
          [1170, 420],
          [1212, 450],
          [1205, 590],
          [1140, 490],
        ],
      },
      {
        tone: 0x55496b,
        line: [
          [1215, 450],
          [1330, 550],
          [1215, 550],
        ],
      },
      {
        tone: 0xd8d2c4,
        line: [
          [1318, 640],
          [1330, 660],
          [1265, 790],
          [1245, 780],
        ],
      },
      { tone: 0x70777a, line: oval(1250, 660, 95, 112) },
      { tone: 0x1f2628, line: oval(1258, 668, 64, 78) },
    ],
  },
  {
    of: ['i', 'j', 'r', 'q'],
    tone: 0xb9b0a4,
    marks: [
      {
        tone: 0x73705f,
        line: [
          [1025, 632],
          [1090, 690],
          [980, 790],
          [860, 775],
        ],
      },
      {
        tone: 0x6f6680,
        line: [
          [1085, 690],
          [1180, 790],
          [1170, 838],
          [1010, 838],
          [1020, 780],
        ],
      },
      {
        tone: 0xa3a084,
        line: [
          [950, 850],
          [1040, 850],
          [1000, 950],
        ],
      },
      {
        tone: 0xc6cdc6,
        line: [
          [1130, 730],
          [1225, 815],
          [1185, 838],
        ],
      },
    ],
  },
  {
    of: ['h', 'i', 'q', 'z'],
    tone: 0x6c5663,
    marks: [
      {
        tone: 0x86707f,
        line: [
          [640, 950],
          [690, 1000],
          [760, 1140],
          [735, 1155],
        ],
      },
    ],
  },
  {
    of: ['q', 'r', 'x', 'y'],
    tone: 0xa0ab9f,
    marks: [
      { tone: jade, line: oval(1240, 1000, 104, 126) },
      { tone: 0xa4a29f, line: oval(1244, 1000, 92, 114) },
      { tone: 0x8f8a93, line: oval(1254, 1005, 62, 78) },
      {
        tone: deep,
        line: [
          [1330, 1080],
          [1345, 1060],
          [1290, 1130],
          [1232, 1185],
          [1235, 1140],
        ],
      },
    ],
  },
  { of: ['r', 's', 'w', 'x'], tone: plum },
  {
    of: ['s', 'v', 'R9', 'S0', 'w'],
    tone: 0x98938f,
    marks: [
      {
        tone: 0xc3beb0,
        line: [
          [1405, 540],
          [1440, 610],
          [1450, 660],
          [1400, 590],
        ],
      },
      {
        tone: 0x77807d,
        line: [
          [1440, 470],
          [1530, 580],
          [1540, 700],
          [1470, 600],
        ],
      },
    ],
  },
  { of: ['v', 'R8', 'R9'], tone: 0xc5c0c0 },
  {
    of: ['x', 'w', 'S0', 'S1', 'S2'],
    tone: jade,
    marks: [
      {
        tone: 0xb8bcae,
        line: [
          [1505, 800],
          [1500, 860],
          [1420, 1080],
          [1398, 1010],
        ],
      },
      {
        tone: 0x284f48,
        line: [
          [1515, 850],
          [1540, 960],
          [1445, 1100],
          [1450, 1000],
        ],
      },
    ],
  },
  {
    of: ['y', 'x', 'S2', 'S3'],
    tone: 0x4a4d57,
    marks: [
      {
        tone: 0x8f8d9c,
        line: [
          [1390, 1190],
          [1395, 1225],
          [1250, 1320],
          [1235, 1295],
        ],
      },
    ],
  },
  {
    of: ['f', 'g', 'A', 'B'],
    tone: 0xb4b8a4,
    marks: [
      {
        tone: 0xc7ada2,
        line: [
          [215, 990],
          [270, 985],
          [330, 1060],
          [400, 1090],
          [410, 1140],
          [350, 1150],
        ],
      },
      {
        tone: 0x674d52,
        line: [
          [232, 1050],
          [280, 1090],
          [305, 1180],
          [262, 1195],
        ],
      },
      {
        tone: 0x4d5f60,
        line: [
          [385, 1180],
          [410, 1160],
          [450, 1162],
          [472, 1190],
          [472, 1212],
          [392, 1212],
        ],
      },
    ],
  },
  {
    of: ['g', 'h', 'z', 'A'],
    tone: 0xaeb09b,
    marks: [
      {
        tone: 0x3d423f,
        line: [
          [490, 970],
          [600, 918],
          [580, 955],
          [540, 985],
        ],
      },
      {
        tone: 0x3f4440,
        line: [
          [485, 1040],
          [530, 1060],
          [560, 1120],
          [610, 1160],
          [700, 1160],
          [660, 1185],
          [580, 1170],
          [520, 1120],
        ],
      },
      {
        tone: 0x8d907f,
        line: [
          [500, 1000],
          [660, 1070],
          [662, 1080],
          [500, 1010],
        ],
      },
    ],
  },
  { of: ['f', 'B', 'S9', 'T0'], tone: jade },
  { of: ['B', 'S7', 'S8', 'S9'], tone: 0x9a9384 },
  { of: ['B', 'A', 'D', 'S6', 'S7'], tone: 0x4a3840 },
  { of: ['A', 'z', 'C', 'D'], tone: 0x4b3a42 },
  { of: ['z', 'q', 'y', 'C'], tone: 0x6a5358 },
  { of: ['D', 'C', 'y', 'S4', 'S5', 'S6'], tone: deep },
  { of: ['y', 'S3', 'S4'], tone: 0x29343a },
]
export const traced = { nodes, panes, across: 747, middle: [811, 784] as Point }
