import * as T from 'three'

// Carve a local field of heights using tapered ribs and planar cuts. Coordinates
// follow the half-panel traced on A47195, measured down from the cornice.
// Heights are lengths in millimetres, never the brightness of the photograph.
type Point = [number, number]
export function carving(kind: 'panel' | 'scroll' | 'repeat' = 'panel') {
  const floral = kind !== 'panel'
  const repeat = kind === 'repeat',
    pointed = kind === 'scroll',
    symmetric = kind === 'panel' || pointed
  const [nx, ny, w, h] = {
    panel: [360, 226, 570, 356],
    scroll: [64, 74, 162, 428],
    repeat: [96, 96, 480, 480],
  }[kind]
  const depth = new Float32Array((nx + 1) * (ny + 1))
  function stroke(points: Point[], width: number, rise: number, base = 0, taper = false) {
    const path = new T.SplineCurve(points.map(([x, y]) => new T.Vector2(x, y)))
    const n = Math.max(6, Math.ceil(path.getLength() / 2))
    const at = path.getPoints(n)
    for (let j = 0; j < n; j++) {
      const a = at[j],
        b = at[j + 1],
        dx = b.x - a.x,
        dy = b.y - a.y
      const r = width * (taper ? 0.075 + 0.925 * Math.sin((Math.PI * (j + 0.5)) / n) ** 0.7 : 1)
      for (
        let y = Math.max(0, Math.floor(((a.y - r - 2) * ny) / h));
        y <= Math.min(ny, ((a.y + r + 2) * ny) / h);
        y++
      ) {
        for (
          let x = Math.max(0, Math.floor(((a.x - r - 2) * nx) / w));
          x <= Math.min(!symmetric ? nx : nx / 2 + 1, ((a.x + r + 2) * nx) / w);
          x++
        ) {
          const u = (x * w) / nx - a.x,
            v = (y * h) / ny - a.y,
            k = Math.max(0, Math.min(1, (u * dx + v * dy) / (dx * dx + dy * dy || 1)))
          const f = 1 - ((u - dx * k) ** 2 + (v - dy * k) ** 2) / (r * r)
          if (f > 0) {
            const i = y * (nx + 1) + x
            const z = base + rise * (floral ? Math.sqrt(f) : f)
            // A negative cut sinks a channel into a completed raised surface.
            depth[i] = rise < 0 ? Math.min(depth[i], z) : Math.max(depth[i], z)
          }
        }
      }
    }
  }
  function plane(points: Point[], z: number, slope: number, bow = 0, skew = 0, root = points[0][1]) {
    const lo = Math.min(...points.map((p) => p[1]))
    const hi = Math.max(...points.map((p) => p[1]))
    for (let y = Math.max(0, Math.ceil((lo * ny) / h)); y <= Math.min(ny, (hi * ny) / h); y++) {
      const v = (h * y) / ny,
        hits: number[] = []
      points.forEach(([a, b], i) => {
        const [c, d] = points[(i + 1) % points.length]
        if (b > v !== d > v) hits.push(a + ((v - b) * (c - a)) / (d - b))
      })
      hits.sort((a, b) => a - b)
      for (let j = 0; j < hits.length; j += 2) {
        for (
          let x = Math.ceil((hits[j] * nx) / w);
          x <= Math.min(!symmetric ? nx : nx / 2, (nx * hits[j + 1]) / w);
          x++
        ) {
          const i = y * (nx + 1) + x
          const t = ((x * w) / nx - hits[j]) / (hits[j + 1] - hits[j] || 1)
          depth[i] = Math.max(
            depth[i],
            z + slope * (v - root) + 4 * bow * t * (1 - t) + skew * (t - 0.5),
          )
        }
      }
    }
  }
  function flower(x: number, y: number, r: number) {
    for (let j = 0; j < 8; j++) {
      const t = (j * Math.PI) / 4
      stroke(
        [
          [x, y],
          [x + 0.49 * r * Math.cos(t + 0.25), y + 0.49 * r * Math.sin(t + 0.25)],
          [x + r * Math.cos(t), y + r * Math.sin(t)],
        ],
        r * 0.24,
        59,
        12,
        true,
      )
    }
    stroke(
      [
        [x - 3, y],
        [x + 3, y],
      ],
      r * 0.24,
      55,
      40,
    )
  }
  if (repeat) {
    // One square of the repeating cast, traced by hand after rectifying A47154.
    // Asymmetric. The large rolled leaf is followed by two oblique folded leaves.
    const cut = (width: number, rise: number, ...points: Point[]) => stroke(points, width, rise, 4)
    const blade = (width: number, rise: number, ...points: Point[]) =>
      stroke(points, width, rise, 5, true)
    const curl = (x: number, y: number, r: number) => {
      cut(
        r * 0.38,
        38,
        [x - r, y + r * 0.7],
        [x - r * 0.9, y - r * 0.4],
        [x, y - r],
        [x + r * 0.8, y - r * 0.5],
        [x + r, y + r * 0.42],
        [x + r * 0.35, y + r * 0.9],
        [x - r * 0.3, y + r * 0.41],
      )
    }
    plane(
      [
        [52, 148],
        [82, 67],
        [147, 42],
        [212, 62],
        [242, 142],
        [207, 198],
        [105, 224],
      ],
      12,
      0.046,
    )
    cut(
      18,
      42,
      [87, 219],
      [61, 176],
      [62, 110],
      [91, 65],
      [151, 44],
      [210, 66],
      [240, 124],
      [215, 179],
      [141, 193],
      [111, 171],
      [120, 116],
      [171, 106],
      [182, 141],
      [164, 158],
      [148, 144],
    )
    blade(13, 33, [71, 188], [80, 103], [114, 81], [164, 69], [204, 98], [211, 137], [188, 169])
    blade(21, 47, [67, 155], [88, 215], [147, 242], [216, 218], [272, 185])
    cut(12, 35, [208, 451], [207, 392], [200, 330], [177, 274], [144, 240])
    blade(22, 30, [212, 402], [168, 344], [88, 314], [19, 248])
    blade(19, 40, [192, 305], [138, 281], [83, 246], [56, 204])
    blade(18, 34, [203, 431], [117, 405], [65, 376], [10, 374])
    blade(17, 33, [198, 396], [94, 368], [40, 327], [14, 287])
    cut(14, 42, [220, 242], [266, 217], [302, 169], [307, 94])
    blade(33, 51, [264, 85], [356, 106], [432, 156], [456, 213], [388, 247], [319, 203])
    for (let k = 0; k < 3; k++) {
      blade(14, 39, [305 + 31 * k, 96], [331 + 31 * k, 154], [378 + 23 * k, 192], [416 + 14 * k, 188])
      blade(15, 46, [190, 327 + 33 * k], [243, 243 + 39 * k], [292, 234 + 35 * k], [353, 258 + 27 * k])
    }
    blade(22, 38, [452, 216], [401, 274], [373, 314], [357, 374])
    blade(16, 46, [450, 301], [419, 334], [385, 393], [345, 400])
    cut(15, 41, [240, 360], [285, 326], [326, 338], [333, 374], [309, 389], [285, 378], [301, 363])
    cut(18, 44, [213, 466], [231, 418], [265, 399], [308, 409], [344, 446], [319, 461])
    for (const [x, y, r] of [
      [39, 98, 21],
      [29, 259, 16],
      [150, 341, 17],
      [137, 38, 24],
      [262, 109, 20],
      [126, 228, 18],
      [384, 42, 30],
      [421, 277, 20],
      [413, 427, 26],
      [192, 115, 15],
    ])
      curl(x, y, r)
  } else if (floral) {
    // A47154. A pointed, concave-bottomed palmette on the double-bay pier.
    const line = (width: number, rise: number, ...points: Point[]) => stroke(points, width, rise, 6)
    const blade = (width: number, rise: number, ...points: Point[]) =>
      stroke(points, width, rise, 6, true)
    line(4, 36, [6, 6], [6, 291], [37, 310], [63, 342], [81, 408])
    line(4, 37, [6, 6], [37, 19], [80, 23])
    line(5, 32, [81, 407], [81, 306], [81, 243], [76, 207], [81, 153], [81, 25])
    blade(8, 50, [74, 212], [66, 155], [54, 91], [35, 50], [9, 8])
    blade(7, 45, [58, 181], [45, 101], [14, 38])
    blade(7, 46, [51, 180], [38, 124], [10, 84])
    blade(7, 41, [40, 161], [25, 137], [11, 115])
    blade(6, 38, [24, 185], [14, 162], [8, 148])
    blade(8, 48, [75, 188], [68, 113], [66, 48], [79, 21])
    line(
      5,
      35,
      [82, 362],
      [64, 278],
      [20, 238],
      [11, 200],
      [31, 175],
      [59, 178],
      [71, 204],
      [56, 228],
      [33, 222],
      [27, 202],
      [40, 193],
      [51, 203],
    )
    line(
      6,
      45,
      [78, 338],
      [61, 270],
      [33, 246],
      [10, 255],
      [12, 284],
      [37, 301],
      [56, 283],
      [45, 266],
      [31, 270],
      [33, 279],
    )
    blade(7, 40, [75, 316], [62, 255], [69, 227], [77, 216])
    blade(6, 41, [73, 344], [43, 309], [14, 291])
    line(5, 45, [66, 154], [73, 141], [81, 147], [77, 159])
  } else {
    // A47195, rectified half-panel. Sharp cut-offs, round returns and
    // descending lips share one bedding. z values estimate overlap order.
    // A transverse camber bows the section, skew turns the outer facets.
    function cut(z: number, fall: number, bow: number, skew: number, ...p: Point[]) {
      const ys = p.map((v) => v[1]),
        lo = Math.min(...ys)
      plane(p, z, fall / (Math.max(...ys) - lo), bow, skew, lo)
    }
    const ridge = (width: number, rise: number, base: number, ...p: Point[]) =>
      stroke(p, width, rise, base)
    const tip = (width: number, rise: number, base: number, ...p: Point[]) =>
      stroke(p, width, rise, base, true)
    // Upper surround. Broad flutes terminate at separate square ledges.
    cut(18, 0, 0, 0, [0, 0], [104, 0], [141, 58], [147, 203], [116, 185], [86, 175], [55, 212], [0, 213])
    cut(42, 0, 0, 0, [3, 0], [22, 0], [18, 24], [8, 29], [10, 100], [3, 145])
    for (let i = 0; i < 3; i++) ridge(4, 17, 27, [31 + i * 13, 6], [34 + i * 12, 37], [37 + i * 9, 60])
    cut(
      40,
      5,
      8,
      0,
      [40, 61],
      [47, 47],
      [53, 47],
      [59, 35],
      [71, 50],
      [98, 54],
      [118, 40],
      [143, 65],
      [132, 83],
      [101, 63],
    )
    cut(57, 82, 2, 0, [64, 111], [100, 69], [132, 111])
    cut(
      37,
      0,
      17,
      0,
      [57, 105],
      [72, 91],
      [99, 68],
      [119, 79],
      [132, 95],
      [137, 182],
      [112, 189],
      [60, 185],
    )
    for (let i = 0; i < 3; i++) {
      ridge(2.4, 22, 47, [61, 131 + 6 * i], [72, 122 + 6 * i], [82, 114 + 6 * i])
      ridge(2.5, 25, 46, [133, 116 + 6 * i], [120, 124 + 6 * i])
    }
    cut(61, -11, -14, -21, [66, 146], [84, 125], [113, 138], [103, 186], [75, 177])
    cut(63, 13, 13, 0, [73, 152], [89, 155], [103, 172], [103, 188], [93, 177], [78, 174], [66, 181])
    cut(79, 11, 7, 0, [69, 150], [75, 140], [86, 134], [101, 145], [95, 153], [79, 154])
    for (let i = 1; i >= 0; i--) {
      const x = 84 - i * 5,
        y = 115 + i * 5
      cut(
        110 - 28 * i,
        -7,
        27,
        11,
        [x, y],
        [x + 20, y + 5],
        [x + 35, y + 15],
        [x + 43, y + 29],
        [x + 48, y + 63],
        [x + 42, y + 46],
        [x + 30, y + 41],
        [x + 20, y + 32],
        [x + 9, y + 27],
        [x + 3, y + 19],
      )
    }
    // Adjoining quarter ellipses. Use one shared edge at each flute.
    function edgeAt(i: number): Point[] {
      return Array.from({ length: 10 }, (_, j) => {
        const a = (Math.PI * j) / 18
        return [84 - (82 - 12.8 * i) * Math.cos(a), 128 - (80 - 3 * i) * Math.sin(a)]
      })
    }
    for (let i = 0; i < 5; i++) {
      const y = [218, 208, 188, 169, 211][i]
      cut(52 + i * 9, 3, 23, 12, [2 + 12.8 * i, y], ...edgeAt(i), ...edgeAt(i + 1).reverse(), [
        2 + 12.8 * (i + 1),
        y,
      ])
    }
    cut(
      66,
      -6,
      14,
      0,
      [83, 49],
      [108, 53],
      [129, 69],
      [139, 87],
      [142, 105],
      [134, 96],
      [125, 79],
      [105, 66],
      [83, 63],
    )
    ridge(2.8, 52, 42, [35, 63], [64, 54], [91, 53], [120, 65], [136, 85], [139, 128], [138, 199])
    for (const [x, y] of [
      [27, 205],
      [76, 212],
      [125, 190],
      [166, 142],
      [220, 212],
    ]) {
      cut(54, 33, 0, 0, [x - 12, y], [x, y - 16], [x + 12, y])
    }
    // Triangular spine behind the central arc. Shallow chevrons and
    // angled ridges are visible, the top is lost behind the cornice.
    cut(43, 13, 12, 14, [207, 209], [249, 113], [285, 40], [286, 210])
    for (let i = 0; i < 3; i++) ridge(2, 21, 33, [235 + i * 6, 95 - i * 7], [250 + i * 6, 85 - i * 7])
    cut(58, 1, 9, 0, [256, 100], [266, 82], [279, 61], [286, 42], [286, 161], [276, 153], [261, 129])
    cut(64, 7, 7, 0, [230, 191], [241, 151], [258, 134], [266, 153], [270, 175])
    for (let i = 0; i < 3; i++) ridge(2.2, 33, 58, [254 + i * 11, 191], [261 + i * 11, 207])
    // Three overhanging lips on a split fold. There is no pyramidal cap here.
    cut(21, 11, 12, 0, [184, 52], [254, 27], [285, 32], [285, 212], [195, 211], [148, 158])
    for (let i = 0; i < 2; i++)
      ridge(2.2, 13, 29, [172, 80 + i * 15], [211, 56 + i * 15], [251, 31 + i * 15])
    for (let i = 0; i < 3; i++) ridge(2, 18, 37, [218 + 6 * i, 81], [232 + 6 * i, 94])
    cut(
      37,
      23,
      10,
      0,
      [174, 149],
      [203, 110],
      [220, 127],
      [211, 164],
      [205, 196],
      [179, 186],
      [159, 167],
    )
    cut(62, 13, 11, -13, [159, 165], [183, 142], [198, 147], [206, 193], [183, 182])
    cut(91, 10, 0, 30, [168, 139], [193, 144], [207, 190], [177, 167])
    cut(90, 3, 7, -14, [206, 125], [216, 140], [209, 174], [205, 185], [201, 154])
    for (let i = 2; i >= 0; i--) {
      const y = 95 + 9 * i
      cut(
        91 - 22 * i,
        26,
        9,
        0,
        [169, y + 25],
        [181, y + 13],
        [195, y + 5],
        [205, y],
        [218, y + 2],
        [233, y + 9],
        [245, y + 17],
        [234, y + 20],
        [220, y + 19],
        [209, y + 15],
        [204, y + 11],
        [197, y + 18],
        [185, y + 23],
      )
    }
    // Lower cap, faceted curl and nested cuts along the outer turn.
    cut(22, 3, 11, 0, [2, 219], [85, 196], [136, 243], [128, 300], [96, 356], [4, 355])
    cut(
      49,
      12,
      15,
      0,
      [3, 217],
      [69, 218],
      [45, 230],
      [34, 250],
      [32, 281],
      [57, 301],
      [77, 310],
      [65, 328],
      [43, 324],
      [19, 300],
      [9, 278],
    )
    cut(54, 12, 10, 0, [22, 315], [54, 294], [93, 295], [113, 323], [97, 347], [78, 354], [55, 354])
    for (let i = 0; i < 2; i++) {
      const x = 9 + i * 12
      cut(
        73 + 11 * i,
        14,
        9,
        0,
        [x + 35, 222],
        [x + 8, 244],
        [x, 269],
        [x + 6, 288],
        [x + 30, 305],
        [x + 36, 297],
        [x + 17, 284],
        [x + 13, 270],
        [x + 20, 246],
      )
      ridge(4, 33, 39, [x, 316], [x + 10, 320], [x + 21, 338], [x + 37, 353])
    }
    cut(87, 16, 4, 0, [47, 319], [67, 310], [75, 302], [94, 315], [102, 325], [86, 343], [68, 345])
    cut(88, 8, 8, 0, [46, 298], [62, 283], [96, 285], [75, 311], [54, 306])
    for (const [x, y] of [
      [67, 314],
      [79, 317],
      [76, 306],
      [71, 323],
    ])
      cut(132, -31, 0, 0, [x - 6, y - 4], [x + 4, y - 3], [x + 4, y + 3], [x - 3, y + 3])
    cut(
      72,
      14,
      7,
      0,
      [38, 322],
      [46, 329],
      [56, 345],
      [78, 349],
      [95, 345],
      [109, 329],
      [100, 346],
      [80, 354],
      [56, 354],
      [42, 339],
    )
    cut(101, 3, 4, 0, [24, 282], [38, 270], [90, 268], [95, 288], [78, 297], [55, 305], [39, 298])
    cut(
      112,
      12,
      6,
      0,
      [20, 290],
      [37, 291],
      [55, 299],
      [74, 291],
      [91, 288],
      [74, 301],
      [56, 308],
      [31, 302],
    )
    cut(74, 70, 3, 0, [34, 285], [75, 226], [111, 285])
    for (let i = 0; i < 3; i++) ridge(3, 16, 88, [30 + 7 * i, 297 + 3 * i], [35 + 7 * i, 304 + 3 * i])
    // The high stem and the volute that laps the lower cap.
    cut(51, 5, 20, 0, [127, 207], [147, 136], [152, 179], [164, 219], [177, 285], [166, 356], [135, 356])
    cut(
      44,
      10,
      18,
      0,
      [100, 32],
      [130, 39],
      [149, 62],
      [160, 93],
      [143, 154],
      [140, 214],
      [132, 208],
      [132, 98],
      [122, 68],
    )
    cut(
      50,
      4,
      30,
      -39,
      [169, 25],
      [175, 41],
      [175, 63],
      [168, 91],
      [151, 121],
      [136, 163],
      [134, 215],
      [132, 168],
      [137, 126],
      [149, 101],
      [162, 68],
    )
    tip(3.9, 60, 49, [143, 39], [150, 56], [157, 79], [155, 97], [145, 122])
    tip(2.9, 55, 48, [167, 37], [160, 69], [150, 107], [139, 137], [136, 175])
    cut(102, 12, 11, -7, [133, 204], [141, 137], [153, 177], [143, 186])
    cut(94, 6, 17, 29, [137, 209], [157, 185], [162, 206], [153, 225])
    cut(
      64,
      3,
      38,
      -15,
      [138, 210],
      [154, 224],
      [162, 244],
      [174, 278],
      [179, 356],
      [158, 356],
      [161, 298],
      [157, 265],
      [151, 252],
      [138, 252],
    )
    cut(102, 2, 7, 0, [139, 252], [154, 252], [156, 267], [151, 256])
    cut(85, 14, 15, 0, [154, 222], [165, 236], [168, 253], [151, 246], [143, 242])
    tip(4, 54, 43, [153, 357], [153, 312], [156, 285], [152, 258], [140, 247])
    cut(
      98,
      7,
      18,
      0,
      [139, 246],
      [156, 254],
      [161, 275],
      [160, 289],
      [155, 286],
      [153, 269],
      [147, 259],
      [138, 258],
    )
    cut(
      74,
      -11,
      26,
      0,
      [131, 247],
      [142, 252],
      [149, 270],
      [148, 303],
      [140, 355],
      [132, 355],
      [136, 333],
      [130, 313],
    )
    cut(
      56,
      -8,
      19,
      0,
      [129, 240],
      [140, 254],
      [142, 274],
      [140, 296],
      [135, 326],
      [128, 347],
      [126, 355],
      [118, 355],
      [124, 310],
    )
    cut(
      97,
      -5,
      20,
      -19,
      [127, 272],
      [136, 263],
      [144, 272],
      [142, 302],
      [139, 331],
      [124, 314],
      [121, 295],
    )
    for (let i = 0; i < 3; i++)
      ridge(
        2.7,
        70,
        60 - 19 * i,
        [107, 214],
        [106, 207],
        [114, 200],
        [125, 204],
        [124, 214],
        [110, 218 + i * 5],
        [124, 216 + i * 5],
        [136, 200 + i * 5],
      )
    tip(4, 58, 44, [113, 230], [126, 224], [136, 207], [136, 159])
    cut(99, 14, 10, 0, [126, 241], [141, 218], [154, 240], [132, 237])
    cut(
      113,
      26,
      11,
      0,
      [46, 222],
      [64, 216],
      [84, 218],
      [105, 225],
      [136, 250],
      [114, 247],
      [91, 237],
      [75, 226],
    )
    // Paired bottom loops, interrupted outer ribs and a faceted inset.
    cut(
      40,
      4,
      7,
      0,
      [182, 356],
      [182, 252],
      [200, 216],
      [233, 211],
      [271, 213],
      [285, 231],
      [285, 317],
      [260, 356],
    )
    // Inclined oval rising from a short pair of stepped shelves.
    cut(74, -11, 14, 0, [215, 278], [224, 229], [251, 216], [268, 224], [260, 250], [245, 266])
    cut(78, 25, 15, 4, [225, 258], [229, 241], [244, 222], [259, 223], [258, 243], [244, 256])
    tip(4.3, 66, 58, [223, 258], [236, 257], [252, 245], [257, 222])
    tip(3.4, 49, 57, [223, 261], [241, 265], [258, 255], [260, 236])
    cut(80, 26, 0, 0, [224, 265], [261, 267], [265, 279], [229, 281])
    cut(91, 32, 0, 0, [228, 277], [262, 278], [265, 288], [230, 290])
    for (let i = 0; i < 3; i++)
      ridge(
        5,
        33 + i * 8,
        50,
        [186 + 15 * i, 357],
        [188 + 14 * i, 309],
        [198 + 12 * i, 257],
        [214 + 9 * i, 227],
        [238 + i * 5, 214],
        [261, 215 + i * 2],
        [277, 231 + i * 4],
        [282 - i * 6, 291],
      )
    for (let i = 0; i < 7; i++) {
      const x = 201 - 2.5 * i + 0.2 * i * i,
        y = 258 + i * 14
      cut(68, 15, 7, 0, [x - 7, y], [x + 8, y], [x + 7, y + 10], [x - 8, y + 10])
    }
    cut(
      58,
      4,
      12,
      0,
      [215, 258],
      [220, 229],
      [243, 214],
      [266, 220],
      [274, 231],
      [275, 285],
      [270, 306],
      [264, 316],
      [267, 290],
      [262, 266],
      [249, 261],
    )
    tip(4, 52, 61, [267, 236], [270, 251], [268, 272], [270, 292], [267, 301], [259, 309])
    // The two lower rolls turn under and overlap at a recessed eye.
    tip(16, 85, 27, [234, 293], [234, 308], [243, 320], [255, 324], [277, 322])
    tip(9, 79, 47, [284, 340], [282, 321], [276, 305], [265, 300], [255, 305], [249, 314])
    tip(4, 71, 53, [238, 299], [240, 312], [256, 317], [271, 321])
    ridge(4.6, 40, 23, [250, 361], [262, 337], [268, 333], [274, 335], [285, 342])

    // The grooves cut through overlapping facets. Their projections are
    // visible in A47195 but the depth and section are estimates.
    tip(5.2, -82, 138, [222, 245], [231, 231], [244, 224], [255, 224])
    tip(4.3, -78, 138, [225, 259], [239, 261], [256, 252], [262, 236])
    tip(3.8, -79, 138, [229, 276], [246, 279], [264, 277])
    tip(4.6, -70, 138, [228, 296], [233, 313], [247, 320], [271, 323])
    tip(8.4, -98, 138, [252, 317], [261, 313], [272, 314], [279, 325])
    // A47195. A second, shorter lobe turns below each broad outer
    // fold. Preserve the short horizontal shelf it overlaps.
    tip(3.6, -56, 146, [86, 119], [92, 133], [104, 144], [114, 152], [128, 160])
    tip(3.9, -65, 123, [80, 124], [84, 139], [94, 146], [105, 150])
    tip(4.8, -65, 112, [74, 150], [85, 154], [97, 151], [104, 149])
    tip(4.4, -66, 119, [73, 151], [79, 164], [89, 173])
    // A47195. Short descending flutes just below the three lips.
    tip(4.6, 52, 41, [205, 125], [213, 135], [219, 146])
    tip(5, 45, 37, [212, 127], [221, 137], [230, 154])
    tip(4.5, 39, 30, [221, 131], [229, 138], [238, 149])
    // A lower facet rolls back on itself before meeting the point.
    tip(4.5, 55, 44, [161, 163], [173, 170], [183, 182], [197, 188], [205, 191])
    tip(4.6, -66, 131, [169, 159], [178, 168], [189, 179], [204, 189])
    tip(5.2, -80, 125, [164, 169], [174, 181], [191, 189], [207, 194])
    // The outer scroll turns back beneath the lower cap.
    tip(3.9, -82, 142, [23, 287], [46, 293], [57, 298], [71, 292], [96, 285])
    tip(3.5, -82, 142, [16, 292], [32, 302], [54, 309], [75, 304], [91, 295])
    tip(4.1, -96, 142, [49, 313], [58, 328], [69, 341], [86, 339], [103, 321])
    // Short interrupted runs under the V.
    for (const [x, y, dy] of [
      [26, 301, 5],
      [36, 307, 4],
      [46, 311, 3],
      [70, 310, -4],
      [81, 305, -6],
    ])
      cut(114, 12, 7, 0, [x, y], [x + 9, y + dy], [x + 7, y + dy + 6], [x - 2, y + 6])
  }
  const geo = new T.PlaneGeometry(1, 1, nx, ny)
  const pos = geo.attributes.position
  // Folded panels read only color.x, including through both transitions.
  // Standalone scrolls and the repeating arch source still use RGB.
  const channels = floral ? 3 : 1
  const colors = new T.BufferAttribute(new Float32Array(pos.count * channels), channels)
  if (symmetric)
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i < nx / 2; i++) depth[j * (nx + 1) + nx - i] = depth[j * (nx + 1) + i]
  if (kind === 'panel') {
    stroke(
      [
        [249, 179],
        [258, 176],
        [268, 179],
        [275, 183],
      ],
      2.7,
      32,
      59,
      true,
    )
    stroke(
      [
        [244, 184],
        [251, 181],
        [263, 181],
        [275, 186],
      ],
      2.8,
      34,
      57,
      true,
    )
    // The swept lip starts almost level, then turns up on the right.
    // Blend the shoulder into the underlying field without a second, mirrored crest.
    for (let x = Math.ceil((242 * nx) / w); x <= (330 * nx) / w; x++) {
      const t = ((x * w) / nx - 242) / 88
      const lip = 197.8 - 31 * t * t * (0.48 + 0.52 * t)
      const taper = Math.min(1, 15 * t, 10 * (1 - t))
      for (let y = Math.ceil(((lip - 18) * ny) / h); y <= (lip * ny) / h + 0.5; y++) {
        const i = y * (nx + 1) + x
        const dy = lip - (y * h) / ny
        const f = Math.min(1, 1 - dy / 18)
        const coverage = Math.min(1, 0.5 + (dy * ny) / h)
        depth[i] += (126 - depth[i]) * f * f * taper * coverage
      }
    }
  }
  if (repeat) {
    // Filter the cast before sampling on the inclined grids. Keep all four edges periodic.
    const kernel = [20, 15, 6, 1]
    const tmp = new Float32Array(depth.length)
    const at = (x: number, y: number) => ((x + nx) % nx) + ((y + ny) % ny) * (nx + 1)
    for (const horizontal of [true, false]) {
      tmp.set(depth)
      for (let y = 0; y <= ny; y++)
        for (let x = 0; x <= nx; x++) {
          let z = 0
          for (let j = -3; j <= 3; j++)
            z += tmp[horizontal ? at(x + j, y) : at(x, y + j)] * kernel[Math.abs(j)]
          depth[x + y * (nx + 1)] = z / 64
        }
    }
  }
  // The edge of an isolated cast sees open space. The repeated panel
  // sees the adjacent tile, skipping the duplicated endpoint on each axis.
  // Compute the sample offsets once per row/column, outside the inner loop.
  const taps = [1, 3, 6, 12, 24]
  function neighbours(size: number, stride: number) {
    return Array.from({ length: size + 1 }, (_, u) =>
      [-1, 1].map((sign) =>
        taps.map((k) => {
          const v = u + k * sign
          if (repeat) return (((v + size) % size) - u) * stride
          return v < 0 || v > size ? 0 : (v - u) * stride
        }),
      ),
    )
  }
  const across = neighbours(nx, 1),
    down = neighbours(ny, nx + 1)
  // Physical dimensions of a typical cast, in millimetres.
  const sx = repeat || pointed ? 960 : 2754
  const sy = repeat ? 980 : pointed ? 2804 : 1730
  const widths = taps.map((k) => 1 / (18 + (k * sx) / nx))
  const heights = taps.map((k) => 1 / (18 + (k * sy) / ny))
  for (let i = 0; i < pos.count; i++) {
    const x = i % (nx + 1),
      y = Math.floor(i / (nx + 1))
    let shade = 0,
      z = depth[i] * 4
    for (let axis = 0; axis < 2; axis++) {
      const row = axis === 0 ? across[x] : down[y]
      const weights = axis === 0 ? widths : heights
      for (let side = 0; side < 2; side++) {
        const offset = row[side]
        z += depth[i + offset[0]]
        let horizon = 0
        for (let t = 0; t < taps.length; t++)
          horizon = Math.max(horizon, (depth[i + offset[t]] - depth[i]) * weights[t])
        shade += Math.min(1, horizon)
      }
    }
    const edge = repeat ? 2 : Math.min(x, y, nx - x, ny - y)
    pos.setZ(i, (z / 8 + 2) * (floral ? 0.001 : 0.00074) * Math.min(edge * 0.6, 1))
    if (pointed) {
      const u = Math.abs((x * 2) / nx - 1),
        v = (h * y) / ny
      const dist = Math.min(v - 19 * (1 - u * u), 292 + 116 * (1 - Math.sqrt(2 * u - u * u)) - v)
      pos.setZ(i, pos.getZ(i) * Math.min(1, Math.max(0, 0.6 + dist * 0.1)))
    }
    const recess = repeat ? 0.246 : pointed ? 0.21 : floral ? 0.145 : 0.096
    const ao = (1 - recess * shade) * (repeat || pointed ? 1 : 0.76 + 0.24 * Math.min(1, edge * 0.33))
    if (floral) colors.setXYZ(i, ao, ao, ao)
    else colors.setX(i, ao)
  }
  geo.setAttribute('color', colors)
  geo.computeVertexNormals()
  return geo
}
