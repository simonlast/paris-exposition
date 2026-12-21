// Rectified transom of A47152S, CC0. The corners below are on the
// 2560 × 1900 original, clockwise from top left. A unit is one centimetre.
// 940 741, 1503 709, 1498 1190, 940 1197. The arcs are traced as cubic
// splines. Fill the bounded motifs with cut strips. Where an individual
// piece is below resolution, its angle and size are estimates.
type Line = (
  x: number,
  y: number,
  z: number,
  X: number,
  Y: number,
  Z: number,
  w: number,
  d: number,
  c: number,
) => void
type Path = (points: number[], width: number, z: number, depth: number, color: number) => void

// Layout and survey clients share one set of chart paths. The inscription
// frames remain rectangular stock. The leading follows continuous bends.
export function transom(beam: Line, strip?: Path) {
  const edge = 0xede8df,
    bow = 0xd9d4cb,
    pewter = 0xc7c0b6
  // Heights and centres of the three layers of metal. Leaded panes sit
  // under the frame which in turn supports the applied shop name.
  function path(points: number[], width = 1.9, d = 4, c = pewter) {
    const depth = d === 7 ? 0.076 : d === 10 ? 0.023 : d === 4.25 ? 0.041 : 0.031
    const z = 7 + d * 0.01,
      w = width * 0.01
    if (strip && d !== 10) return strip(points, w, z, depth, c)
    for (let i = 2; i < points.length; i += 2)
      beam(
        points[i - 2] * 0.01 - 2.67,
        8.55 - points[i - 1] * 0.01,
        z,
        points[i] * 0.01 - 2.67,
        8.55 - points[i + 1] * 0.01,
        z,
        w,
        depth,
        c,
      )
  }
  function arc(points: number[], steps: number, stop = steps) {
    const samples = points.slice(0, 2)
    for (let i = 1; i <= Math.ceil(stop); i++) {
      const t = Math.min(i, stop) / steps,
        s = 1 - t
      function at(j: number) {
        return (
          s * s * s * points[j] +
          3 * t * s * s * points[j + 2] +
          3 * t * t * s * points[j + 4] +
          t * t * t * points[j + 6]
        )
      }
      samples.push(at(0), at(1))
    }
    path(samples, 7, 7, bow)
  }
  for (const a of [
    // The low sweep stops at the diagonal (347, 206). Both photographs
    // show the return starting higher, above the narrow upright flutes.
    [19, 435, 10.7, 111.4, 495.9, 103.1, 494.5, 435, 40, 25.3],
    [358, 180.5, 455, 228, 495.9, 307, 494.5, 435, 16],
    [142.5, 214.5, 81.3, -41.8, 550.2, -49.5, 415, 243.5, 42, 30.9],
    // October 52 and 53. Stop at the crossing, then a narrow
    // rising lead separates the two fans on the right of the fork.
    [71, 269, 32, 195.8, 55.8, 113.4, 114.2, 75.2, 23],
    [21, 159.5, 4.8, 102.3, 17.1, 34.1, 70, 0, 16],
    [0, 165.5, 18.9, 159.7, 36.8, 150, 57, 149, 7],
    [0, 313, 18.4, 302.6, 37.3, 293.2, 57, 285.5, 7],
    [445, 71.5, 495.7, 133.7, 477.2, 214.6, 453, 283, 19, 17.6],
    [468, 114, 493, 113, 513, 116, 534, 126, 9],
  ])
    arc(a, a[8], a[9])
  for (const p of [
    [27, 0, 70, 33, 151, 106],
    [70, 33, 100, 9, 119, 0],
    [264, 0, 302, 24],
    [310, 0, 363, 21, 408, 69, 445, 71.5],
    [409, 69, 243, 435],
    // The upper return stops on the rising rail. A second, shorter
    // diagonal forks below it and runs to the jamb above the flutes.
    [463, 241, 515, 265.2],
    [471, 294, 534, 255],
    [493, 280.4, 534, 306],
    [0, 342, 29, 345],
    [272, 191.8, 369, 156.8],
  ])
    path(p, 6.6, 7, bow)
  // Long, fine lines framing the foliage sprays.
  const veins = [
    [2, 62, 21, 85, 28, 135, 39, 154],
    [28, 135, 72, 104, 102, 81],
    [24, 106.3, 55, 102, 65, 132],
    [69.5, 36.7, 32.5, 57, 52, 118],
    [39.5, 79, 97, 57.3],
    [67, 35, 65, 0],
    [103, 63, 142, 6, 155, 0],
    [115, 78, 145, 70.5, 177, 63, 177, 38, 218, 30, 202, 0],
    [145, 0, 169, 7, 191, 4, 218, 30, 245, 0],
    [171.1, 6.7, 219, 10, 242, 21, 285, 0],
    [307.3, 23.1, 344, 7, 363.8, 21.9],
    [28, 156, 17, 191, 0, 193],
    [0, 193, 32, 188, 47, 169, 51.5, 185.4],
    [0, 218, 75, 237, 99, 221, 92, 177, 71, 192, 50, 191],
    [57.1, 153.6, 100, 135, 95.5, 104, 130.9, 95.8, 138, 167, 106, 185, 118.2, 229.6],
    [100, 135, 133, 110, 153.5, 134.3],
    [130.9, 95.8, 148.3, 69.9],
    [80.8, 185, 113, 156, 138, 149],
    [106.8, 189.7, 140, 206],
    [141, 137, 224, 119, 241, 84, 262, 84, 297, 182],
    [137.2, 179.1, 171, 154, 182.2, 128.1],
    [175, 206, 196.2, 125],
    [213, 122, 226, 189],
    [168, 91, 210, 83, 284, 86, 336, 26.2],
    [202, 85, 219, 51, 269.5, 53.5, 296, 24],
    [168, 91, 210.6, 69.3],
    [268.2, 85.8, 321, 86, 400.8, 87],
    // The diagonal borders the right edge of the U, clear of its teeth.
    [321, 86, 371.5, 151.7],
    [306.7, 58.9, 362, 69, 390, 60, 388, 33, 346, 36, 320, 24],
    [384.2, 33.3, 425, 7, 466, 0],
    [403.8, 64.5, 430, 77, 408, 129, 380, 139],
    [430, 70.5, 422.7, 149.6, 421, 167, 398.7, 204.3],
    [425.4, 120, 447, 126, 475.6, 148.5],
    [422.7, 149.6, 451.5, 171.8, 476, 189.5],
    [451.5, 171.8, 446.6, 206, 465, 241.8],
    [399.7, 132, 416, 162, 421, 167],
    [438.7, 162, 411, 214],
    [382, 138, 401, 206],
    [447, 0, 456, 40, 440, 68],
    [481, 0, 477, 53, 493, 82, 466, 109],
    [445, 71.5, 478, 43, 517, 86, 522, 121],
    [505, 0, 534, 36, 507, 50, 500, 98, 517, 119],
    // A47152S and A47153S. Narrow leading borders the three
    // folded groups, with the diagonal passing above both beads.
    [487, 115, 495.2, 137, 507.1, 166.1, 534, 156.5],
    [475, 142.9, 495.2, 137],
    [479.5, 168.2, 500, 149],
    [515, 119, 520.7, 138.1, 534, 135],
    [522.2, 160.7, 506, 257],
    [0, 376, 33, 355, 104, 332, 121, 295, 57.5, 312],
    [96, 251, 149, 256, 160, 215, 222, 225, 268, 188],
    [72.7, 307.6, 89, 252, 149, 256],
    [85.9, 337.9, 97, 296, 172.5, 304.7],
    [159.5, 216.7, 143, 274, 119, 295],
    [193, 220, 170.9, 301],
    [183.5, 254.6, 244, 262, 288, 216, 300, 191],
    [244, 262, 270, 241, 321, 254, 338.4, 202.5],
    [244, 262, 282, 324],
    [282, 324, 315.6, 274.9],
    [305.2, 290.1, 387, 275, 388, 221.4],
    [372, 188, 380, 218.5, 415, 231, 414, 260, 458, 274],
    [415, 231, 415, 218],
    [347, 206, 356, 243, 387, 251],
    [387, 275, 385, 291, 414, 299],
    [454, 273, 447, 323, 464.7, 336],
    [350, 329, 411, 298, 424, 263],
    [374.9, 392.5, 422, 347, 480.1, 383.3],
    [414, 299, 415, 345, 366, 403, 339, 434],
    [486.4, 333.6, 470, 326, 450, 364, 489, 389],
    // A47152S and A47153S. The short return beside E steps down
    // between three small fans, then leans back to the lower rail.
    [464, 252, 469, 303],
    [480, 318, 534, 307.5],
    [510.5, 312, 520, 359, 534, 358.5],
    [486, 342, 515.5, 338],
    [527, 358.5, 512, 435],
    [470, 303, 483, 335],
    [470, 326.9, 490, 395.5],
    [475, 346, 491, 357],
    [0, 364, 44, 347, 61, 331, 54.3, 294.9],
    [52, 340, 74, 316, 64, 373, 20.8, 394.4],
    [73.1, 317, 106, 334, 152, 435],
    [107, 334, 120, 297, 171, 301, 208, 391, 224, 435],
    [187.2, 340.5, 255, 323, 290, 378, 306, 361.5, 341, 340.4, 350, 329],
  ]
  for (const p of veins) path(p, 1.9, 4.25)
  // Pale fine web in the otherwise dark heart of the upper lights.
  for (const p of [
    [215.1, 132.8, 237, 128, 251, 141, 261, 121, 254, 106, 247, 113, 237, 106, 231.8, 102.9],
    [225, 183.8, 241, 163, 262, 162, 251, 141, 228, 149, 216.6, 140.7],
    [246.8, 189.5, 259, 164, 275, 177, 290.8, 164.6],
    [261, 121, 277, 137, 263, 148, 262, 162, 292, 184],
    [239, 130, 247, 113, 251, 141],
    [248, 268.5, 266, 264, 283, 276, 305, 267, 314, 282, 289, 315, 283, 276, 257.7, 247.7],
    [154.1, 299.7, 170, 327, 150, 367, 119.3, 357],
    [190, 345, 170, 327, 115.5, 309.8],
  ])
    path(p, 1.19, 4, 0xaba299)
  // Fine seams where adjacent motifs abut. Short paths through the
  // groups of scales alternate with the slant cuts under each sweep.
  for (const p of [
    [30, 45, 67, 35],
    [29.5, 46.2, 55, 65, 94.3, 59.9],
    [51.1, 115.2, 75, 113, 67.9, 63.3],
    [54.6, 163, 102, 136, 96.3, 109.9],
    [112.4, 156.4, 141, 128, 147.6, 103],
    [212.7, 65.2, 225, 52, 254, 56, 249, 84.6],
    [274, 94, 286, 112, 309, 122, 313, 139, 334, 158, 343.5, 163],
    [285.2, 148.9, 307, 128, 309, 122],
    [296.5, 192.4, 318, 164, 332.8, 167],
    [263.9, 85.7, 274, 94, 255, 108, 281, 143, 255, 176, 249.3, 188.1],
    [230.3, 176.2, 237, 153, 219.8, 131.7],
    [382.3, 128.7, 402, 144, 410.9, 184],
    [392.3, 199, 415, 148, 426.5, 112],
    [0, 224, 41, 243, 72, 236.2],
    [17.3, 303.5, 31, 261, 59.4, 241.7],
    [33.3, 346.8, 74, 329, 49.8, 287.6],
    [60.2, 374.7, 91, 358, 120, 357],
    [83.7, 266.6, 124, 273, 158.1, 221.7],
    [337.4, 228.5, 352.2, 226.5],
    [429.6, 178, 448, 188],
    [419, 199, 447.2, 198],
    [424, 226, 453.8, 220],
    [427, 198.7, 441.5, 245],
    [357.3, 325.1, 374, 314, 391.6, 307.7],
    [386.3, 379, 398, 370, 415, 344.8],
    [471.2, 332.7, 442, 365, 454, 435],
    [148, 298.5, 128, 307, 163, 339, 178.8, 319.9],
    [140.6, 409.2, 180, 372, 142.6, 318.4],
    [262, 291.4, 267, 305, 294.6, 321.2],
    [300.2, 309, 321, 315, 327, 325, 356, 307, 349.1, 282],
    [328, 324, 342, 302, 363, 287, 380, 298, 374.3, 315],
    [309, 289, 342, 302, 354, 281.3],
  ])
    path(p, 1.1, 2.43, 0x75675b)
  // A short pale inset descends across the glass under the fork.
  path([489.5, 282.5, 495.5, 315], 1.9, 4.12)
  // Two wedges are cut with paired insets, beneath the right
  // shoulder of the upper arch and beside the smaller right sweep.
  for (const p of [
    [289, 183, 334, 198, 351, 161],
    [299, 179, 331, 189, 341, 165],
    [465, 254, 476, 281, 515, 266],
    [473, 245, 482, 272, 505, 261],
  ])
    path(p, 1.9, 4.12, 0x514a41)
  // The frame and lower inscription sit in front of the diagonal.
  path([0, 0, 534, 0, 534, 435, 0, 435, 0, 0], 5, 7, edge)
  path([17, 392, 516, 392, 516, 425, 17, 425, 17, 392], 2.4, 10, edge)
  path([168, 325, 366, 325, 366, 384, 168, 384, 168, 325], 2.2, 10, edge)
  path([168, 367, 366, 367], 2, 10, edge)
}

// Radial groups in half-centimetres. Origin at upper left of the rectified
// grille. Centres of the pale triads, outer radii, clockwise sweeps and
// separated teeth. Partial motifs terminate at cames or under an overlap.
// Rows give centre, radius, start/end degrees and estimated tooth
// count. Additional coordinates mark the hub of an observed inner
// fan. A clipped hub (0, 0) has no separately visible bead.
// First value fixes the phase of the facet variation independently
// per group. A final single zero omits the bead and leaves the cup open.
const fans = [
  [15, 1017, 238, 43, 98, 160, 8, 0, 0],
  [33, 119, 105, 40, -14, 10, 4, 0, 0],
  [37, 337, 147, 40, 156, 174, 4, 0, 0],
  [72, 119, 105, 40, 97, 154, 9],
  [81, 145, 153, 39, -19, 74, 8, 145, 154],
  [89, 69, 246, 34, -83, -20, 9],
  [98, 257, 118, 46, -92, 10, 15, 257, 118],
  [113, 319, 12, 60, 1, 103, 14],
  [127, 390, 22, 49, -17, 85, 12],
  [139, 439, 10, 51, 0, 68, 10, 0, 0],
  [149, 509, 20, 43, -17, 82, 12],
  [161, 563, 2, 41, 20, 113, 10, 0, 0],
  [171, 630, 2, 43, 19, 93, 9, 0, 0],
  [180, 886, 42, 55, 67, 218, 17],
  [197, 997, 106, 44, 126, 232, 12],
  [209, 988, 35, 40, 54, 133, 8],
  [217, 977, 196, 39, -105, -17, 9],
  [226, 1014, 179, 48, 1, 100, 13],
  // End the buried rim just clear of the fine seam at (250,76).
  [248, 470, 111, 49, 62, 130, 10, 469, 111],
  [259, 604, 121, 48, 50, 96, 6],
  [278, 830, 149, 53, -115, -43, 9],
  [287, 72, 242, 51, 9, 65, 8, 0, 0],
  [295, 247, 118, 24, 170, 187, 4, 0, 0],
  [299, 232, 222, 41, -27, -6, 4, 0, 0],
  [303, 233, 223, 38, 126, 186, 9, 232, 222],
  [312, 153, 308, 52, 12, 129, 13, 155, 309],
  [325, 234, 364, 46, -63, 33, 11],
  [336, 150, 424, 35, 184, 294, 9],
  [345, 61, 446, 49, 5, 137, 15, 63, 447],
  [360, 91, 467, 55, 3, 69, 8],
  [368, 55, 326, 51, 43, 123, 10, 53, 328],
  [494, 818, 280, 50, 28, 158, 14, 820, 281],
  [508, 898, 212, 44, 113, 214, 11, 892, 213],
  [570, 334, 456, 46, -25, 54, 10],
  [580, 534, 410, 45, 30, 151, 14],
  [594, 622, 457, 47, -85, 14, 11],
  [605, 236, 540, 46, 126, 208, 10],
  [615, 173, 538, 49, -9, 64, 9],
  [624, 125, 625, 52, 37, 129, 12, 125, 624],
  [696, 422, 677, 47, 195, 216, 4, 0],
  [753, 183, 700, 46, -75, 67, 15],
  [768, 179, 752, 54, -157, -25, 17, 176, 752],
  [785, 223, 741, 47, -23, 86, 12, 220, 741],
  [797, 81, 737, 43, -90, -19, 7, 0, 0],
  [804, 33, 748, 53, -74, 65, 14, 35, 748],
  [818, 98, 780, 44, -61, 30, 10],
  [907, 790, 701, 57, -81, 35, 15],
  [922, 779, 716, 54, 49, 162, 16],
  [938, 719, 708, 51, -25, 89, 12],
  [950, 673, 746, 45, 94, 183.3, 11],
  [964, 943, 708, 45, 16, 125, 13],
  [977, 902, 791, 47, 174, 276, 12],
]
// Separate runs of slant-cut leaves. Direction and opening of the two
// edges alternate, with no continuous spine in the photograph.
const sprays = [
  [35, 120, 20, 213, 6],
  [75, 84, 121, 19, 4],
  [186, 319, 278, 251, 8],
  [241, 141, 268, 239, 6],
  [138, 349, 169, 399, 4],
  [239, 328, 138, 418, 7],
  [47, 315, 27, 373, 4],
  // Preserve the later cuts’ facet sequence after tracing the four tips.
  [397, 241, 429, 179, 4, 10],
  // Keep the roll of later sprays after replacing 28 cuts.
  [686, 15, 748, 59, 4, 28],
  [825, 61, 943, 20, 7],
  [950, 164, 1021, 56, 7],
  [805, 76, 871, 146, 4],
  [871, 161, 845, 299, 8],
  [967, 235, 1053, 304, 6],
  [130, 604, 185, 538, 5],

  [537, 475, 613, 433, 5],
]

export function mosaic(
  pos: number[],
  normal: number[],
  colors: number[],
  index: number[],
  kind?: number[],
) {
  // Uniform base colours for pale chips and darker fluted glass.
  // Reflection and scattering across the cut come from its profile.
  // Attribute for the optical shader. 0 plain or opaque, 1 fluted
  // glass including the buried skirt, 2 pale applied ornament.
  function chip() {
    kind?.push(2)
    colors.push(0.492, 0.48, 0.4674)
  }
  function flute() {
    kind?.push(1)
    colors.push(0.127, 0.124, 0.12)
  }
  let n = 0
  // The leading face of each cut is a shallow prism with a real ridge.
  // Its margins turn below the adjacent sheet. Vary the tangent of the
  // cut, rather than baking a white ellipse at the October reflection.
  function stone(x: number, y: number, a: number, w: number, h: number, hand = 1) {
    const c = Math.cos(a),
      s = Math.sin(a),
      k = pos.length / 3
    const roll = 0.23 * Math.cos(++n * 5.42)
    function point(U: number, V: number, z: number, tx: number, ty: number) {
      const u = w * U,
        v = h * V * hand
      ty *= hand
      const length = 1 / Math.hypot(tx, ty, 1)
      pos.push((x + u * c - v * s) / 200 - 2.67, 8.55 - (y + u * s + v * c) / 200, z)
      normal.push((tx * c - ty * s) * length, -(tx * s + ty * c) * length, length)
      chip()
    }
    const base = 7.029,
      cut = 7.048 + 0.001 * Math.sin(n)
    // A47152S. A curved flank finishing at a clipped, raised shoulder.
    // The inner break follows the sweep. Its bright edge belongs to the cut.
    point(-0.55, 0.08, base, -0.58, roll + 0.14)
    point(-0.08, 0.15, base, -0.14, roll + 0.59)
    point(0.48, 0.57, base, 0.25, roll + 0.54)
    point(0.38, -0.31, base, 0.59, roll - 0.17)
    point(-0.04, -0.37, base, -0.24, roll - 0.51)
    if (hand < 0) {
      point(-0.2, -0.03, cut - 0.005, -0.17, roll - 0.16)
      point(0.27, 0.15, cut, 0.14, 0.13 + roll)
      for (const i of [0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 3, 6, 4, 3, 6, 5, 4, 5, 0, 4]) index.push(k + i)
    } else {
      point(0.16, 0.04, cut, -0.01, 0.03 + roll)
      for (const i of [0, 1, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 0, 5]) index.push(k + i)
    }
  }
  function floret(x: number, y: number, edge: number[][]) {
    const k = pos.length / 3
    pos.push(x / 100 - 2.67, 8.55 - y / 100, 7.049)
    normal.push(0, 0, 1)
    chip()
    for (const [X, Y] of edge) {
      const u = (X - x) / 100,
        v = (y - Y) / 100
      const length = Math.hypot(u, v)
      for (const raised of [true, false]) {
        const d = raised ? 1 : 1 + 0.012 / length
        const m = raised ? 0.18 : 0.72
        pos.push(x / 100 - 2.67 + d * u, 8.55 - y / 100 + d * v, raised ? 7.042 : 7.029)
        normal.push((m * u) / length, (m * v) / length, Math.sqrt(1 - m * m))
        chip()
      }
    }
    for (let i = 0; i < edge.length; i++) {
      const a = k + 1 + i * 2,
        b = k + 1 + ((i + 1) % edge.length) * 2
      index.push(k, b, a, a, b, b + 1, a, b + 1, a + 1)
    }
  }
  function bead(x: number, y: number, start: number, end: number, scale = 1) {
    const k = pos.length / 3
    pos.push(x / 200 - 2.67, 8.55 - y / 200, 7.049)
    normal.push(0, 0, 1)
    chip()
    for (let j = 0; j < 6; j++) {
      const a = ((start + end) * Math.PI) / 360 + (j * Math.PI) / 3
      const c = Math.cos(a),
        s = Math.sin(a),
        d = (j % 2 ? 5 : 13) * scale
      pos.push((x + c * d) / 200 - 2.67, 8.55 - (y + s * d) / 200, 7.029)
      normal.push(c * 0.6, -s * 0.6, 0.8)
      chip()
      index.push(k, k + 1 + ((j + 1) % 6), k + 1 + j)
    }
  }
  // The right return and the small cups around the heart have near-parallel
  // teeth. Follow the two ends of each ridge in chart cm instead of
  // turning them towards a common centre. Intermediate edges meet
  // 1 mm inside the glass backing. Ridge depths match the other cuts.
  function comb(
    rows: number[][],
    hub: [number, number],
    side: 1 | -1 = 1,
    lipFrom = rows.length,
    profile: 'crease' | 'shoulder' | 'cup' | 'wave' = 'crease',
    crown?: number[][],
    splitHub = rows.length === 5,
  ) {
    const first = pos.length / 3
    // One pressed return beneath each comb. The continuous dark
    // web falls from the ridges to the bead and seats in the sheet.
    const cup = profile === 'cup' || profile === 'wave'
    // The wave uses a pressed shoulder with the raised cup centre.
    const raised = profile !== 'shoulder'
    const jump = !raised || profile === 'wave' ? 6 : 4
    const foot = side > 0 ? 1 : 0
    const m = rows.length - 1
    function edge(j: number, t: number) {
      const [x, y, X, Y] = rows[j]
      const u = t < 0 ? x : X,
        w = t < 0 ? y : Y
      if (cup && t === side) {
        const s = 1.4 / Math.hypot(hub[0] - u, hub[1] - w)
        return [u + s * (hub[0] - u), w + s * (hub[1] - w)]
      }
      const z = Math.hypot(X - x, Y - y),
        v = cup ? 1.4 : 2.35
      return [u + (v * t * (X - x)) / z, w + (v * t * (Y - y)) / z]
    }
    for (let j = 0; j <= rows.length; j++) {
      const k = pos.length / 3
      const p = Math.min(j, m),
        q = Math.max(0, j - 1)
      const [x, y, X, Y] = rows[p]
      const a = Math.atan2(Y - y, X - x)
      function mark(u: number, v: number, z: number, tx: number, ty: number) {
        pos.push(u / 100 - 2.67, 8.55 - v / 100, z)
        const inv = 1 / Math.hypot(tx, ty, 1)
        normal.push(
          (Math.cos(a) * tx - Math.sin(a) * ty) * inv,
          -(Math.sin(a) * tx + Math.cos(a) * ty) * inv,
          inv,
        )
        flute()
      }
      for (const t of [-1, 1]) {
        const [u, v] = edge(p, t)
        const [U, V] = edge(q, t)
        const pad = j === 0 ? -1.45 : j > m ? 1.45 : 0
        const inner = t === side
        mark(
          (u + U) / 2 - (cup ? Math.sin(a) * pad : 0),
          (v + V) / 2 + (cup ? Math.cos(a) * pad : pad),
          crown || ((inner || j > lipFrom) && j > 0 && j <= m) ? 7.039 : 7.029,
          raised && inner ? t * 0.02 : t * 0.24,
          raised && inner ? 0 : 0.12,
        )
      }
      if (j === rows.length) break
      const turn = 0.18 * Math.sin((j + x) * 4.37)
      mark(x, y, 7.048, -0.12, turn)
      mark(X, Y, 7.049, 0.12, turn)
      if (jump === 6) {
        // The photographed upper cheeks carry a broad reflected face,
        // with the main crests at the measured pitch. Extend the shoulder
        // towards the upper valley, then fall more steeply into the cut.
        for (let u = 0; u < 2; u++) {
          const i = (k + u) * 3
          const t = 0.53
          mark(
            (u ? X : x) * (1 - t) + (pos[i] * 100 + 267) * t,
            (u ? Y : y) * (1 - t) + (855 - pos[i + 1] * 100) * t,
            u ? 7.047 : 7.046,
            u ? 0.12 : -0.12,
            -0.23,
          )
        }
        for (const i of [
          0, 6, 4, 4, 6, 2, 6, 3, 2, 6, 7, 3, 3, 7, 5, 5, 7, 1, 3, 5, 2, 4, 2, 5, 5, 1, 4, 0, 4, 1,
        ])
          index.push(k + i)
      } else for (const i of [0, 4, 2, 4, 3, 2, 4, 5, 3, 3, 5, 1, 3, 1, 2, 0, 2, 1]) index.push(k + i)
    }
    const [cx, cy] = hub
    const head = pos.length / 3
    // Raised groups share an unbroken field between ridges and
    // bead. Fold both exposed ends down through the glazing.
    pos.push(cx / 100 - 2.67, 8.55 - cy / 100, cup ? 7.036 : raised ? 7.037 : 7.029)
    if (raised) normal.push(0, 0, 1)
    else normal.push(0, -0.11, 0.9939316)
    flute()
    for (let j = 0; j <= m; j++) {
      const k = first + foot + j * jump
      if (cup && splitHub) {
        // Break the long facets behind the short runs near the bead.
        const mid = pos.length / 3
        const u = k * 3,
          v = (k + jump) * 3,
          w = head * 3
        pos.push(
          0.45 * (pos[u] + pos[v]) + pos[w] * 0.1,
          0.45 * (pos[u + 1] + pos[v + 1]) + pos[w + 1] * 0.1,
          7.038,
        )
        normal.push(0, 0, 1)
        flute()
        const a = side > 0 ? k : k + jump
        const b = side > 0 ? k + jump : k
        index.push(head, a, mid, head, mid, b, mid, a, b)
      } else if (side > 0) index.push(head, k, k + jump)
      else index.push(head, k + jump, k)
    }
    if (crown) {
      // Close the inner field all the way back to the upper contour.
      // Continue the return from the fluted lip through the crown and
      // drop its skirt 1 mm into the backing.
      const rim = Array.from({ length: rows.length + 1 }, (_, j) => first + j * jump)
      let prev = first + rows.length * jump + 1
      rim.push(prev)
      for (const [x, y] of crown) {
        const k = pos.length / 3
        pos.push(x / 100 - 2.67, 8.55 - y / 100, 7.039)
        normal.push(0, 0, 1)
        flute()
        index.push(head, prev, k)
        rim.push(k)
        prev = k
      }
      index.push(head, prev, first + 1)
      rim.push(first + 1)
      const edge = pos.length / 3
      // A shallow dish from the measured surround to the low hub.
      // Approximate each radial section by a parabola ending at the rim.
      // Its outer slope is twice the height difference over that span.
      const turn = (k: number) => {
        const x = pos[3 * k] - pos[3 * head],
          y = pos[3 * k + 1] - pos[3 * head + 1]
        const slope = (2 * (pos[3 * head + 2] - pos[3 * k + 2])) / (x * x + y * y)
        const inv = 1 / Math.hypot(x * slope, y * slope, 1)
        normal[3 * k] = x * slope * inv
        normal[3 * k + 1] = y * slope * inv
        normal[3 * k + 2] = inv
      }
      for (let j = 0; j <= rows.length; j++) turn(first + j * jump + 1)
      for (let k = head + 1; k < edge; k++) turn(k)
      for (let i = 0; i < rim.length; i++) {
        const k = rim[i],
          j = (i + 1) % rim.length
        const x = pos[k * 3],
          y = pos[k * 3 + 1]
        const dx = x - pos[head * 3],
          dy = y - pos[head * 3 + 1],
          radius = Math.hypot(dx, dy)
        pos.push(x + (0.014 * dx) / radius, y + (0.014 * dy) / radius, 7.029)
        normal.push((0.24 * dx) / radius, (0.24 * dy) / radius, Math.sqrt(1 - 0.24 * 0.24))
        kind?.push(1)
        colors.push(0.031, 0.031 * 0.976, 0.031 * 0.95)
        index.push(k, edge + i, rim[j], rim[j], edge + i, edge + j)
      }
      return
    }
    if (raised) {
      const bottom = pos.length / 3
      pos.push(cx / 100 - 2.67, 8.55 - cy / 100, 7.029)
      normal.push(side, 0, 0)
      flute()
      const a = first + foot
      const b = a + rows.length * jump
      index.push(head, bottom, side > 0 ? a : b, head, side > 0 ? b : a, bottom)
    }
    // On the exposed outside return, turn the fluting back down over
    // a dark perimeter line. The other ends tuck into the broad leading.
    if (lipFrom <= m)
      for (let j = lipFrom; j <= m + 1; j++) {
        const u = first + 1 - foot + j * jump
        const v = pos.length / 3
        pos.push(pos[3 * u] - 0.014 * side, pos[3 * u + 1], 7.029)
        normal.push(-side * 0.24, 0, Math.sqrt(1 - 0.24 * 0.24))
        kind?.push(1)
        colors.push(0.031, 0.031 * 0.976, 0.031 * 0.95)
        if (j === lipFrom) continue
        if (side > 0) index.push(v - 1, v, u - jump, u - jump, v, u)
        else index.push(v - 1, u - jump, v, u - jump, u, v)
      }
  }
  comb(
    [
      [444, 140, 453, 138],
      [442, 144, 456, 141.5],
      [440, 148, 453, 145.5],
      [438.5, 151.5, 451.5, 149.5],
      [438, 155, 450, 153.5],
      [438, 158.5, 451, 156.5],
      [439, 162, 452, 159.5],
      [442, 165, 455, 163],
      [446, 168, 459, 166],
      [451, 171, 463, 168.5],
      [455, 173.5, 465, 171],
      [459, 176, 467, 174.5],
    ],
    [475.5, 153.5],
  )
  comb(
    [
      [485, 163, 490, 163],
      [484.5, 167, 490, 167.5],
      [484, 170.5, 490, 171],
      [484.5, 174, 491, 174],
      [485, 177.5, 494, 177.5],
      [487, 181, 497, 181],
      [492, 184.5, 501, 184.5],
    ],
    [507, 169],
    1,
    2,
  )
  comb(
    [
      [485, 190.5, 488.5, 188.75],
      [485.5, 193.5, 490.5, 190],
      [486, 197, 491, 193],
      [487, 201, 491, 197],
      [486.5, 205, 490, 201],
    ],
    [498.5, 195.5],
  )
  comb(
    [
      [516, 172, 518.5, 173.5],
      [515, 175.5, 518, 177],
      [514, 179, 517, 180],
      [513, 182.5, 516.5, 183],
      [512, 186, 516, 186],
      [511, 189.5, 515.5, 189.5],
      [510, 193, 515, 193],
      [509, 196.5, 514.5, 196.5],
      [507, 200, 514, 200],
      [504, 203, 513.5, 203],
      [500.5, 206.5, 513, 206.5],
      [498.5, 210, 512, 210],
    ],
    [498.5, 195.5],
    -1,
    0,
  )
  // Between the two great arcs, left of the angular dark centre.
  // Each crescent is clipped differently. Both plates resolve a
  // second, smaller cluster of cuts caught between the upper two.
  comb(
    [
      [163, 134, 168.5, 137.5],
      [161, 136, 170, 142],
      [163.5, 141, 170, 145],
      [163.5, 145, 169.5, 148],
      [163, 148.5, 168, 151],
      [162, 152, 166, 154],
      [159, 154.5, 163, 157],
      [156.5, 157, 159, 159],
      [151.5, 159, 155, 160.5],
    ],
    [153.5, 145.5],
    -1,
    0,
    'shoulder',
  )
  comb(
    [
      [205.5, 126, 211, 129.5],
      [201.5, 127, 208, 131.5],
      [197.5, 128, 205, 134],
      [194.5, 131, 201.5, 136],
      [192, 134, 199, 139],
      [190.5, 137, 197, 141.5],
      [190, 140.5, 195, 144],
      [190, 144.5, 195, 147.5],
      [191, 148.5, 196, 151.5],
      [193, 153, 198, 156],
    ],
    [211, 150.5],
    1,
    0,
    'shoulder',
  )
  comb(
    [
      [187.5, 161, 194.5, 159.5],
      [187, 165, 197, 163],
      [189, 168.5, 196, 167],
      [191, 171.5, 195, 170.5],
      [192, 175, 194.5, 174.5],
      [192, 178.5, 195, 178],
      [192, 182, 197, 181],
      [191.5, 185.5, 199, 184],
      [196, 188.5, 202, 187.5],
    ],
    [213.5, 171.5],
    1,
    0,
    'shoulder',
  )
  comb(
    [
      [177.5, 164, 179.5, 166.5],
      [174, 168, 176.5, 170.5],
      [171, 171, 174.5, 175.5],
      [169.5, 176, 173.5, 181.5],
      [168.5, 181, 170.5, 184],
    ],
    [183.5, 181.5],
    1,
    0,
    'shoulder',
  )
  // A47152S & A47153S. Straight and slightly splayed teeth bend
  // along the two nested waves just to the right of the dark heart.
  comb(
    [
      [270.5, 86.5, 277, 89.5],
      [266, 87.5, 274, 92.2],
      [266, 91.5, 273.5, 96],
      [267.5, 96, 272.5, 98.5],
      [269, 100.5, 272, 102.5],
    ],
    [284, 93.5],
    1,
    5,
    'wave',
  )
  comb(
    [
      [289.5, 107.5, 295.5, 103],
      [291.5, 110, 299, 104.5],
      [294, 113, 302.5, 107],
      [297, 115, 304.5, 110],
      [300.5, 116.5, 304.5, 114],
    ],
    [307.5, 91],
    1,
    5,
    'wave',
  )
  comb(
    [
      [309.5, 107.5, 310.5, 102],
      [312.5, 104, 313, 98],
      [316, 102.5, 316.5, 95.5],
      [320, 101.5, 320.5, 95],
      [323.5, 102, 323.5, 95],
      [327, 104, 327, 99],
      [330.5, 106, 330.5, 102.5],
    ],
    [319, 117],
    -1,
    7,
    'wave',
  )
  comb(
    [
      [324.5, 137, 324, 128],
      [328, 139.5, 328, 131],
      [331.5, 141.5, 331.5, 133],
      [335, 143, 335.5, 134.5],
      [338.5, 144, 339, 135.5],
      [342, 144.5, 342.5, 135],
      [345.5, 144.5, 346, 134],
      [349, 143, 349.5, 132.5],
      [352, 141, 352.5, 131],
      [355, 138.5, 355.5, 133],
    ],
    [337, 116],
    1,
    10,
    'wave',
  )
  comb(
    [
      [280.8, 128, 279, 125],
      [284.5, 127, 282.4, 124],
      [287.7, 125, 285, 122.5],
      [291, 123.5, 288, 120.5],
      [293, 121.5, 291.5, 118],
    ],
    [278, 117],
    1,
    5,
    'cup',
  )
  comb(
    [
      [294, 126, 296.5, 122],
      [300, 127.5, 303.5, 121],
      [304, 126.5, 307, 121],
      [307, 127, 310.5, 121],
      [310.5, 127.5, 314, 121.5],
      [314, 129, 317.5, 123],
      [317, 131, 320, 125.5],
    ],
    [311, 143],
    -1,
    8,
    'wave',
  )
  comb(
    [
      [294.5, 166.5, 292, 160.5],
      [298.5, 165, 295.5, 159.5],
      [301.5, 163, 299, 157.5],
      [304, 159.5, 301.5, 154.5],
      [306, 156, 303.5, 151.5],
      [307.5, 151, 305, 146],
    ],
    [286, 142],
    1,
    6,
    'cup',
  )
  comb(
    [
      [349, 146.5, 352, 150],
      [348.5, 151, 353, 156],
      [347, 154.5, 350.5, 159],
      [346, 158, 348.5, 161],
    ],
    [334, 150],
    -1,
    4,
    'cup',
  )
  comb(
    [
      [301, 166.5, 309.5, 165.5],
      [301, 170.5, 307, 170.5],
      [301, 173.5, 305, 174],
    ],
    [314, 180],
    1,
    3,
    'cup',
  )
  bead(568, 187, 29, 131)
  bead(615, 182, 23, 145)
  bead(674, 232, 52, 119)
  bead(556, 234, 20, 140)
  bead(622, 286, 190, 242)
  bead(572, 284, 20, 140)
  bead(668, 300, 30, 141)
  // A47152S and A47153S, chart centimetres. Beneath the top bow a
  // clipped U changes direction. Its two neighbours meet in a cusp
  // immediately over the heart. Terminate each below the observed rim.
  comb(
    [
      [284.5, 44, 289.5, 38],
      [286, 47, 290, 42],
      [288, 50, 293, 43],
      [291, 52, 293.5, 48],
      [294, 54, 296.5, 50],
      [297.5, 55, 300, 51],
      [301.5, 55.5, 304.5, 50],
      [306, 55, 308, 51],
      [310.5, 52, 313, 46.5],
    ],
    [306.5, 41.5],
    1,
    9,
    'wave',
  )
  bead(613, 83, 105, 137)
  comb(
    [
      [263.5, 76.5, 253.5, 76.5],
      [265, 70.5, 255, 68.5],
      [267, 64, 260, 62.5],
    ],
    [276, 74],
    -1,
    3,
    'wave',
  )
  comb(
    [
      [280.5, 64.5, 287, 61],
      [277, 70.5, 285, 68],
      [277, 76.5, 283.5, 75],
      [273, 81, 279.5, 80.5],
    ],
    [295, 71],
    1,
    4,
    'wave',
  )
  // Two enclosed shells above POMONE. The lower teeth stay nearly
  // parallel. Their centres and the short diagonal pocket are separate.
  comb(
    [
      [188.5, 302, 189, 294],
      [191.5, 305.5, 192, 298.5],
      [195, 308.5, 195, 301],
      [198.5, 309.5, 198.5, 302],
      [202, 310, 202, 303.5],
      [205.5, 310.5, 205.5, 303],
      [209, 310, 209, 302.5],
      [212.5, 308.5, 212.5, 301],
      [216, 306, 216, 299.5],
      [219, 302, 219.5, 294],
    ],
    [204, 282],
    1,
    10,
    'wave',
    [
      [220, 285],
      [216, 280],
      [210, 276.5],
      [203, 275.5],
      [196, 276],
      [190, 279],
      [186, 285],
    ],
  )
  // Short asymmetrical arms turn into a longer tapered foot.
  floret(204, 280.5, [
    [200.5, 278.5],
    [204, 279.5],
    [207.5, 279.5],
    [205, 282],
    [203, 287],
    [202.5, 282],
  ])
  comb(
    [
      [225.5, 307.5, 223.5, 300],
      [229, 307, 226.5, 300],
      [232.5, 306, 230.5, 300],
      [236, 304.5, 234, 298],
      [239, 303, 237, 297],
      [241.5, 300.5, 240, 294],
      [244, 298, 242.5, 291],
    ],
    [228, 291.5],
    1,
    7,
    'wave',
    [
      [242, 287.5],
      [239, 288],
      [235, 289],
      [230, 290],
      [225, 290.5],
      [223, 291],
    ],
  )
  comb(
    [
      [240, 278, 237.5, 280],
      [241.5, 273.5, 236, 277],
      [239.5, 270, 234, 273.5],
      [236.5, 267, 231.5, 271],
      [234.5, 265, 231, 268],
      [229, 265, 226, 268],
    ],
    [222, 278],
    1,
    6,
    'wave',
    [
      [219, 263],
      [212, 263],
      [207, 267],
      [206, 273],
      [212, 275.5],
      [217, 278.5],
      [222, 284],
      [229, 286],
      [235, 284.5],
      [239, 281.5],
    ],
  )
  floret(221, 278, [
    [217.5, 275.5],
    [220.5, 276.5],
    [223.5, 275.5],
    [222.5, 278],
    [222, 283.5],
    [220, 279],
  ])
  comb(
    [
      [190.5, 261, 192.5, 259.5],
      [189.5, 266.5, 195, 261],
      [189.5, 270.5, 197, 264],
      [192.5, 273, 199.5, 266.5],
      [197, 273.5, 202, 269],
      [201.5, 273.5, 203, 271.5],
    ],
    [187.5, 274],
    -1,
    6,
    'wave',
  )
  // The lower band ends just above the narrow name rail.
  comb(
    [
      [183, 302, 185, 303.5],
      [179.5, 305, 184.5, 307],
      [179, 308.5, 184, 310.5],
      [180, 312, 184, 314],
      [182, 316, 183.5, 317.5],
    ],
    [189, 317],
    1,
    5,
    'wave',
  )
  bead(406, 639, 118, 302)
  comb(
    [
      [216.5, 313.5, 219.5, 310.5],
      [221, 313, 222.5, 310.5],
      [224.5, 313, 225, 311.5],
      [228, 315.5, 230, 311],
      [230.5, 318, 233.5, 311],
      [233.5, 319.5, 237, 312],
    ],
    [219, 322],
    -1,
    6,
    'wave',
  )
  comb(
    [
      [245.5, 307.5, 246, 304],
      [249.5, 306.5, 249.5, 303],
      [252.5, 305.5, 253, 301],
      [256.5, 304, 257, 297.5],
      [260.5, 304.5, 260, 299],
      [263.5, 306, 263, 301],
    ],
    [251, 291],
    1,
    6,
    'cup',
  )
  bead(501, 579, -4, 184)
  comb(
    [
      [258, 310, 263, 310.5],
      [261, 313.5, 267, 314],
      [264, 316, 268, 317],
      [265, 320, 270, 320],
    ],
    [250, 320],
    -1,
    4,
    'cup',
  )
  comb(
    [
      [240, 306.5, 243.5, 309],
      [237.5, 309, 242, 311.5],
    ],
    [244, 314],
    1,
    2,
    'cup',
  )
  bead(503, 652, 231, 324)
  // A47152S and A47153S. Nine nearly upright cuts below the bow
  // turn into a short oblique and two transverse cuts at the left.
  comb(
    [
      [372, 51.5, 370.5, 58.5],
      [366, 49, 364.5, 56],
      [361, 46, 360.5, 52],
      [357, 44.5, 357, 50],
      [353, 42, 353.5, 48],
      [349.5, 42.5, 350, 47],
      [345.5, 40, 346.5, 47],
      [342, 40.5, 343, 47],
      [338, 40, 338.5, 48],
      [330.5, 44, 335, 47.5],
      [324, 51, 333, 52.5],
      [323, 57, 332.5, 58.5],
    ],
    [348.5, 58.5],
    1,
    12,
    'cup',
  )
  bead(697, 114, 0, 0)
  // The lower curl on the opposite side of the heart.
  comb(
    [
      [162.5, 114.5, 166.5, 109.5],
      [165.5, 117.5, 169.5, 112.5],
      [168.5, 119, 171.5, 114.5],
      [172, 121, 175.5, 116],
      [175.5, 122, 178.5, 117.5],
      [179, 122, 182.5, 117],
      [184, 120.5, 187, 116],
    ],
    [178.5, 98],
    1,
    7,
    'cup',
    [
      [190, 109],
      [190.5, 102],
      [187, 96],
      [179.5, 93],
      [169, 95],
      [165, 102],
    ],
  )
  floret(178.5, 98, [
    [175, 96],
    [178.5, 96.5],
    [182.5, 95],
    [180, 98],
    [179.5, 103],
    [177.5, 99],
  ])
  // Both Léon exposures show a second, higher sweep to the right
  // of the diagonal. Below it the teeth stay upright and then turn
  // obliquely on the narrow return. Coordinates in chart centimetres.
  comb(
    [
      [374, 206, 374.5, 215],
      [370.5, 207, 371, 216],
      [367, 207.5, 367.5, 217],
      [363.5, 207, 364, 216.5],
      [360, 205.5, 360.5, 215],
      [356.5, 205, 357, 213],
      [353.5, 205.5, 353.5, 210],
    ],
    [365, 194],
    -1,
    7,
    'cup',
  )
  bead(730, 391, 92, 126)
  comb(
    [
      [348.5, 251, 348, 257.5],
      [345, 250, 345, 257],
      [341.5, 249, 341.5, 256],
      [338, 248, 338, 255],
      [334.5, 248, 334.5, 254.5],
      [332.75, 250, 332, 254],
    ],
    [337, 267],
    1,
    6,
    'cup',
    undefined,
    true,
  )
  bead(674, 534, -108, -59)
  comb(
    [
      [360.5, 251.8, 365.5, 253.4],
      [357, 253, 362.5, 255],
      [353, 255, 359.5, 257.5],
      [351, 258.5, 357.5, 261],
      [349.5, 262, 355.5, 264],
      [348.5, 265.5, 355, 267.5],
      [348, 269.5, 354, 271],
      [347.5, 273, 354, 274.5],
      [347.5, 276.5, 354.5, 278],
    ],
    [369, 267],
    1,
    9,
    'cup',
  )
  bead(738, 534, 152, 261)
  comb(
    [
      [379, 254, 384, 255],
      [379, 258, 384, 258.5],
      [379, 261.5, 384, 262],
      [379, 265.5, 384, 266],
      [379, 269, 384, 269.5],
    ],
    [369, 267],
    -1,
    5,
    'cup',
  )
  comb(
    [
      [406.5, 233, 412, 241],
      [403, 234, 409, 243],
      [400, 236, 406, 245],
      [397, 238, 403, 247],
      [395, 241, 400.5, 249.5],
      [393, 244, 398, 252],
      [391, 248, 395.5, 255],
    ],
    [408, 252],
    1,
    7,
    'cup',
  )
  bead(816, 504, 129, 236)
  comb(
    [
      [346, 231, 349.5, 230],
      [345, 234, 350.5, 233],
      [344.5, 237, 351, 236],
      [344.5, 240.5, 351, 239],
      [346, 244, 351, 242.5],
    ],
    [339, 238],
    -1,
    5,
    'cup',
  )
  bead(682, 474, -26, 82)
  comb(
    [
      [449, 277.5, 447.5, 285],
      [445.5, 276.5, 444, 284],
      [442, 276, 440.5, 283.5],
      [438, 275.5, 437, 283],
      [434.5, 276, 433, 283],
      [430.5, 276.5, 429, 284],
      [427, 278, 426, 285.5],
    ],
    [441, 300],
    1,
    7,
    'cup',
  )
  bead(882, 600, 175, 226)
  // The dark angular pocket above the sweep is crossed by faint
  // leading only. The upper teardrop sits right of the upright.
  comb(
    [
      [469, 208, 467, 215],
      [465.5, 208, 463.5, 215],
      [462, 208, 460, 215],
      [458.5, 207, 456.5, 213.5],
      [455.5, 205, 453, 211],
      [453, 202, 450.5, 207.5],
      [451, 198.5, 449.5, 204],
    ],
    [467, 189],
    -1,
    7,
    'cup',
  )
  // The triangular centres at the ends of the traced runs.
  bead(307, 291, -30, 52)
  bead(422, 301, 145, 251)
  bead(372, 305, -154, -86)
  bead(367, 363, 106, 188)
  bead(427, 343, 100, 78)
  bead(1014, 338, 17, 151)
  bead(997, 391, 28, 140)
  for (const [phase, x, y, r, start, end, count, tipX, tipY] of fans) {
    const centre = pos.length / 3
    if (tipY !== undefined) {
      pos.push((tipX || x) / 200 - 2.67, 8.55 - (tipY || y) / 200, 7.036)
      normal.push(0, -0.11, 0.9939316)
      flute()
    }
    // One continuous scalloped strip per sweep. The dark came between
    // successive cuts turns along the outer lip, framing the pale ridges.
    // Torsion fitted from the leaning facets beside the dark heart.
    // Two teeth can share a chord on the buried skirt. Limit
    // sagitta to 5 mm, retaining every crest and valley above it.
    const unit = ((end - start + 16) * Math.PI) / (180 * count)
    const pair = r * 1.03 * (1 - Math.cos(unit)) <= 1
    let lip = 0
    for (let j = 0; j <= count; j++) {
      const a = ((start - 8 + ((end - start + 16) * j) / count) * Math.PI) / 180
      const k = pos.length / 3
      function mark(off: number, R: number, shear: number, z: number, tx: number, ty: number) {
        const q = a + off * unit + shear
        const c = Math.cos(q),
          s = Math.sin(q),
          inv = 1 / Math.hypot(tx, ty, 1)
        pos.push((x + c * r * R) / 200 - 2.67, 8.55 - (y + s * r * R) / 200, z)
        normal.push((c * tx - s * ty) * inv, -(s * tx + c * ty) * inv, inv)
        flute()
      }
      mark(0, 0.682, 0.097, tipY !== undefined ? 7.039 : 7.029, -0.14, 0.08)
      mark(0, 0.91, 0, 7.044, 0.14, 0.09)
      if (!pair || j % 2 === 0 || j === count) {
        const rim = k + 2
        mark(0, 1.03, 0, 7.029, 0.24, 0.12)
        if (j > 0) {
          if (pair && j % 2 === 0) {
            const mid = k - 3
            index.push(lip - 1, mid, lip, mid, rim, lip, mid, k + 1, rim)
          } else index.push(lip - 1, k + 1, lip, k + 1, rim, lip)
        }
        lip = rim
      }
      if (j === count) break
      const turn = (tipY !== undefined ? 0.18 : 0.38) * Math.sin((phase + j + 1) * 4.37)
      mark(0.5, 0.682, 0.09, 7.048, -0.12, turn)
      mark(0.5, 0.91, 0, 7.049, 0.12, turn)
      const next = pos.length / 3
      const inner = next - 2,
        outer = next - 1
      if (tipY !== undefined) index.push(centre, inner, k, centre, next, inner)
      index.push(k, inner, k + 1, inner, outer, k + 1, inner, next, outer, next, next + 1, outer)
    }
    if (tipX === 0) continue
    bead(tipX ?? x, tipY ?? y, start, end)
  }
  // Small triangular glints against the east jamb. The two below
  // the fork cover roughly 23 and 25 cm² at half contrast in both
  // October scans. Scale the estimated 42 cm² bead footprints here.
  bead(976, 478, -110, 50, 0.79)
  bead(1013, 663, -180, -60, 0.74)
  bead(1054, 671, -140, -90, 0.77)
  bead(1025, 707, -193, -92, 0.77)
  bead(1001, 764, -87, -5, 0.8)
  // Straight bevels in chart cm, with a narrower gauge on the fine
  // return. The measured ends determine the inclination of each cut.
  for (const [x, y, X, Y, gauge = 1] of [
    [484, 218, 486.5, 214.5],
    [486, 222, 489, 220],
    [490.5, 223, 493, 222],
    [480.5, 224.5, 481.5, 229, 0.8],
    [483.5, 224, 485, 228.5],
    [487, 224.5, 488.5, 229],
    [491, 226, 492.5, 230],
    [495, 228.5, 496, 232],
    [497.5, 228.5, 503, 224.5],
    [498.5, 232.5, 506.5, 227],
    [500, 236, 507, 231],
    [500.5, 239.5, 507, 235],
    [500.5, 243.5, 506, 239.5],
    [501, 247.5, 505.5, 244],
    // Near the eastern frame the ends of the ridges sit in staggered
    // rows. Retain the short upright group between the last two lights.
    [480, 301, 484, 305],
    [482, 299, 486, 303],
    [485, 297.5, 488.5, 301.5],
    [488, 296, 491, 299.5],
    [491.5, 306, 489, 310],
    [494.5, 290, 496, 294.5],
    [496, 301, 500, 305],
    [496.5, 307, 500.5, 309.5],
    [503, 293, 513.5, 300],
    [508, 304, 514.5, 305],
    [492, 330, 493, 332],
    [490, 326, 493, 328.5],
    [490, 322, 493.5, 324.5],
    [491.5, 319, 495.5, 322.5],
    [495, 317.5, 498.5, 320],
    [499, 316.8, 503, 319.5],
    [504, 316, 509, 320],
    [517, 324, 518.5, 327.5],
    [519.5, 319.5, 521, 325],
    [522.5, 316, 524, 323],
    [525.5, 314.5, 527, 321],
    [528.5, 313, 530, 320],
    [523.5, 346, 528, 353],
    [523.5, 352.5, 525, 355.5],
    [493, 345, 498, 350.5],
    [496.5, 343.5, 500.5, 348.5],
    [500.5, 343, 504, 347.5],
    [504.5, 342, 508, 346],
    [508.5, 341.5, 512, 345],
    [512.5, 341, 515, 344],
    [497.5, 360.5, 496, 364, 0.82],
    [500, 363.5, 498, 367.5, 0.82],
    [504.5, 364.5, 501.5, 368.5, 0.82],
    [508.5, 364.5, 504.5, 369, 0.82],
    [512.5, 365, 507.5, 370.5, 0.82],
    [516, 366.5, 510, 373.5, 0.82],
    [519.5, 368.5, 512.5, 376.5, 0.82],
    [521.5, 371.5, 515, 379, 0.82],
    [521, 377, 517, 381, 0.82],
    [501, 408, 503, 413, 0.82],
    [504, 406, 506, 411.5, 0.82],
    [507, 405, 509, 410, 0.82],
    // Behind the name, only the ends that show through the frame are known.
    [213.7, 337.6, 222.3, 333.5],
    [213.5, 341.9, 222.5, 337.6],
    [214.8, 345.3, 222.9, 341.3],
    [215.9, 348.6, 225.8, 343.7],
    [217.6, 351.6, 226.2, 347.5],
    [220.9, 354.4, 225.1, 351.8],
    [237.7, 352.7, 242.5, 351.2],
    [237.1, 357.1, 242.2, 355.1],
    [247.8, 354.5, 246.1, 362.8],
    [250.4, 359.5, 248.2, 366.1],
    [253.2, 362.1, 252.3, 366],
    [271.3, 340.6, 276, 343.4],
    [273.1, 338, 277.3, 339.6],
    [274.2, 334.9, 278.4, 336.6],
    [314.8, 360.8, 320.4, 366.5],
    [317.3, 358.4, 323.1, 363.5],
    [319.8, 356.5, 324.1, 360.3],
    [325.3, 352.1, 329.4, 355.5],
  ]) {
    const k = pos.length / 3
    const length = Math.hypot(X - x, Y - y)
    const c = (X - x) / length,
      s = (Y - y) / length
    // Four receding margins, then the narrow reflected face.
    for (const inset of [false, true]) {
      for (const side of [-1, 1]) {
        const w = side * (inset ? 0.63 : 1.11) * gauge
        for (const end of [-1, 1]) {
          const u = (length * (end + 1)) / 2 - (inset ? end * 0.55 : 0)
          pos.push(
            (x + u * c - w * s) / 100 - 2.67,
            8.55 - (y + u * s + w * c) / 100,
            inset ? 7.048 : 7.029,
          )
          const t = end * (inset ? 0.06 : 0.38),
            h = side * (inset ? 0.14 : 0.66)
          const inv = 1 / Math.hypot(t, h, 1)
          normal.push((t * c - h * s) * inv, -(t * s + h * c) * inv, inv)
          chip()
        }
      }
    }
    for (const i of [
      0, 4, 5, 0, 5, 1, 1, 5, 7, 1, 7, 3, 3, 7, 6, 3, 6, 2, 2, 6, 4, 2, 4, 0, 4, 6, 7, 4, 7, 5,
    ])
      index.push(k + i)
  }
  // Through the O and N openings, the dark margins run past several
  // cuts. Terminate where they disappear behind the narrow metal frames.
  function margin(radius: number, path: number[], pressed = false) {
    for (let j = 0; j < path.length; j += 2) {
      const p = Math.max(0, j - 2),
        q = Math.min(path.length - 2, j + 2)
      const a = Math.atan2(path[q + 1] - path[p + 1], path[q] - path[p])
      const c = Math.cos(a),
        s = Math.sin(a),
        k = pos.length / 3
      const raised = j !== p && j !== q
      for (const i of [-1, 0, 1]) {
        const offset = radius * i
        const z = i ? 7.029 : raised ? 7.043 : 7.029
        pos.push((path[j] - s * offset) / 100 - 2.67, 8.55 - (path[j + 1] + c * offset) / 100, z)
        normal.push(-s * i * 0.6, -c * i * 0.6, i ? 0.8 : 1)
        if (pressed) flute()
        else {
          kind?.push(0)
          colors.push(0.04, 0.038, 0.036)
        }
      }
      if (j) for (const i of [0, 1, 3, 1, 4, 3, 1, 2, 4, 2, 5, 4]) index.push(k - 3 + i)
    }
  }
  margin(
    0.94,
    [
      216.7, 329.2, 215, 332, 212.2, 336, 210.9, 339, 210.7, 342, 211.3, 346, 214.4, 349.8, 215.8, 352.5,
      218.8, 354.7, 220.8, 356.1,
    ],
  )
  margin(0.61, [311, 360.4, 313.5, 358.9, 318.8, 355.7, 324.9, 351.4, 327, 350.1])
  margin(1.1, [190, 151, 195, 156, 200, 159, 206, 161.5, 212, 161, 218, 159, 221, 157])
  margin(1.2, [171, 143, 169, 152, 165, 157, 158, 161, 152, 162, 148, 161])
  margin(1.12, [441, 141.5, 437.2, 146, 435.4, 153, 436, 158, 440, 164, 446, 168])
  margin(
    0.96,
    [482, 172, 482.8, 177.5, 485.8, 182, 490, 185.2, 496, 186.7, 502, 185.4, 508.8, 181, 513, 176],
  )
  margin(0.84, [490, 205.5, 494, 209, 499, 211.4, 507, 212, 514, 212])
  margin(1.2, [285, 108, 292, 114, 299, 117.8, 305, 119, 313, 120, 320, 120, 322, 116])
  margin(1.05, [305, 109, 307.5, 102, 311, 97.5, 316, 94, 323, 93, 327, 94.5])
  margin(
    1.5,
    [319, 124, 321, 132, 325, 139, 331, 143, 338, 146, 346, 146.5, 352, 144.5, 357, 139, 360, 132],
  )
  margin(1, [293, 169, 300, 165.5, 305.5, 161, 309, 155, 309.5, 148, 307, 142])
  // A47152S, A47153S. Four broken margins in the wide light
  // between the V and the horizontal lead. Keep the quiet intervals
  // between them and the isolated pale chips against each edge.
  margin(1.3, [322.5, 64.5, 323.5, 68.5, 324.4, 75, 325.2, 80, 325.3, 83.4], true)
  margin(1.0, [348.5, 70, 349.5, 73, 351, 78, 352, 81.8, 352.6, 84], true)
  margin(1.25, [366.5, 67.5, 367.2, 70.6, 368.1, 75, 369, 80, 370.4, 84.5], true)
  margin(1.1, [386, 64, 385.6, 68, 384.4, 74, 383, 80.5, 381.8, 84.6], true)
  // The two short folds and slivers trapped in the narrow triangular gap.
  for (const [x, y, a, length] of [
    [182.8, 143, 1.25, 8],
    [186.5, 142, 1.3, 9],
    [180.4, 155.2, 1.4, 7],
    [183.7, 154, 1.35, 6],
    [186.2, 153.5, 1.3, 6],
    [174, 136, 1.28, 8],
    [171, 149, 2, 7],
    [168, 162, 2.6, 10],
  ])
    stone(x * 2, y * 2, a, length * 2, 7)
  // Keep variation independent across the two runs.
  n = 992
  // The broad spray below the arch has three dense rows of
  // oblique cuts between the overlying double run of scales.
  for (const [x, y, a] of [
    [348, 426, 0.37],
    [372, 420, 0.36],
    [386, 421, 0.2],
    [404, 414, -0.05],
    [423, 410, -0.2],
    [446, 395, -0.52],
    [452, 407, -1.24],
    [472, 403, -0.91],
    [482, 391, -0.94],
    [500, 396, -1.09],
    [522, 400, -0.78],
    [369, 429, 0.16],
    [397, 435, -0.15],
    [424, 432, -0.32],
    [442, 430, -0.47],
    [458, 425, -0.49],
    [475, 419, -0.64],
    [493, 414, -0.88],
    [506, 400, -0.86],
    [422, 453, -0.25],
    [449, 452, -0.24],
    [463, 452, -0.37],
    [481, 446, -0.37],
    [492, 434, -0.71],
    [510, 450, -0.69],
    [521, 429, -0.68],
    [542, 429, -1.02],
    [560, 440, -1.05],
    [577, 423, -1.06],
    [589, 410, -0.94],
    [410, 480, -0.19],
    [427, 478, -0.24],
    [448, 474, -0.39],
    [466, 467, -0.45],
    [484, 472, -0.59],
    [499, 460, -0.82],
    [521, 454, -0.85],
    [401, 496, -0.06],
    [423, 498, -0.18],
    [443, 501, -0.32],
    [466, 501, -0.38],
    [487, 493, -0.75],
    [502, 480, -0.83],
  ])
    stone(x, y, a, 31.2, 14.8, -1)
  // Where the blades turn, the two edges no longer follow a single axis.
  // The plate resolves their individual shoulders. Length is approximate.
  for (const [x, y, a, w, hand] of [
    [89, 193, -1.75, 31, 1],
    [101, 176, -1.78, 24, -1],
    [119, 171, -1.97, 26, 1],
    [132, 168, -1.84, 31, 1],
    [99, 201, 1.74, 27, -1],
    [112, 196, 1.37, 29, 1],
    [111, 216, 1.5, 18, -1],
    [122, 225, 1.78, 21, 1],
    [131, 207, 1.6, 33, -1],
    [145, 199, 1.23, 27, -1],
    [176, 611, -1.02, 24, -1],
    [189, 618, -1.26, 30, -1],
    [206, 611, -1.07, 38, 1],
    [217, 628, -0.99, 36, 1],
    [185, 648, -1.14, 28, -1],
    [215, 652, -0.65, 26, 1],
    [140, 610, -1.61, 23, 1],
    [163, 605, -1.13, 22, 1],
    [856, 646, -1.22, 44, -1],
    [874, 644, -1.64, 39, 1],
    [885, 636, -1.77, 27, 1],
    [885, 671, 1.01, 31, -1],
    [864, 689, 1.03, 28, -1],
    [879, 692, 1.05, 33, 1],
    [895, 681, -1.33, 23, 1],
    [874, 654, 1.24, 32, -1],
    [904, 621, -1.72, 46, 1],
    [916, 632, -1.73, 49, 1],
    [929, 645, -1.79, 46, 1],
    [907, 659, 1.09, 34, -1],
    [918, 674, 0.79, 34, -1],
    [936, 685, 0.57, 37, -1],
    [945, 698, 0.41, 28, -1],
    [958, 710, 0.36, 34, -1],
    [882, 734, 0.49, 28, 1],
    [904, 750, 0.42, 28, 1],
    [934, 756, 0.28, 28, 1],
    [916, 765, 0.53, 26, -1],
    // Short tips interleaved below the return.
    [711, 442, 1.06, 16, 1],
    [782, 568, 0.98, 12, -1],
    [843, 505, 1.35, 14, 1],
    [931, 366, 0.35, 18, -1],
    [906, 70, 0.57, 30, 1],
    [920, 56, 0.35, 27, 1],
    [939, 42, 0.35, 25, 1],
    [1006, 86, 1.35, 32, -1],
    [1018, 102, 1.16, 31, 1],
    [1029, 119, 1.12, 25, 1],
  ])
    stone(x, y, a, w, Math.min(14.8, 0.36 * w), hand)
  for (const [x, y, X, Y, m, skip] of sprays) {
    n += skip ?? 0
    const a = Math.atan2(Y - y, X - x)
    for (let j = 0; j < m; j++) {
      for (const sign of [-1, 1]) {
        const t = (j + (0.5 + 0.18 * sign)) / m
        const off = sign * (9 + 1.4 * Math.cos(j * 1.9))
        stone(
          x + (X - x) * t - Math.sin(a) * off,
          y + (Y - y) * t + Math.cos(a) * off,
          a + sign * 0.38 + 0.18 * (2 * t - 1),
          26.4,
          9.8,
          sign,
        )
      }
    }
  }
  // Preserve the roll of later cuts after tracing the three lower sprays.
  n += 28
  for (const [x, y, a, w, hand] of [
    // Left of the central staircase. Short alternating cuts along
    // the upper border turn into long upright blades above a low row.
    [224, 491, -0.48, 19, -1],
    [231, 494, -0.32, 21, -1],
    [249, 493, -0.71, 22, 1],
    [263, 495, -0.98, 22, -1],
    [260, 462, -0.54, 27, -1],
    [293, 459, -0.53, 29, -1],
    [293, 477, -0.76, 22, 1],
    [293, 487, -0.84, 22, -1],
    [312, 503, -1.06, 32, 1],
    [261, 518, 0.2, 14, -1],
    [272, 531, -1.17, 42, -1],
    [294, 537, -1.43, 16, 1],
    [308, 541, -1.12, 48, -1],
    [328, 537, -1.19, 30, 1],
    [344, 555, -0.87, 34, -1],
    [362, 541, -1.22, 32, 1],
    [357, 508, -1.55, 34, 1],
    [231, 579, -0.79, 17, -1],
    [260, 576, -0.41, 33, -1],
    [306, 578, -0.39, 33, -1],
    [316, 586, -0.52, 18, 1],
    [344, 584, -0.43, 21, 1],
    [355, 570, -1.34, 28, 1],
    [175, 265, -1.14, 25, -1],
    [188, 260, -1.31, 26, 1],
    [177, 227, -1.08, 18, 1],
  ])
    stone(x, y, a, w, Math.min(14.8, 0.49 * w), hand)
  // A47152S and A47153S. Short slanted glints below the shoulder
  // and two finer cuts emerging beyond the upper rim, in chart cm.
  for (const [x, y, a, length] of [
    [320.2, 73, 1.38, 14],
    [328.5, 74, 1.34, 14],
    [332.5, 75.5, 1.24, 13],
    [340, 75.5, 1.55, 13],
    [355.9, 77, 1.77, 11],
    [364.5, 75.5, 1.54, 12],
    [372.8, 75, 1.46, 14],
    [376, 75.5, 1.47, 13],
    [379.3, 75.5, 1.48, 12],
    [388, 74.5, 1.65, 14],
    [393.7, 73.5, 1.35, 14],
    [391, 38, 1.43, 8],
    [394.5, 38.5, 1.49, 8],
  ])
    stone(x * 2, y * 2, a, length * 2, length > 10 ? 8 : 6, length > 10 ? -1 : 1)
  // The spray above the left fork ends before the fine leading.
  for (const [x, y, a, length] of [
    [191, 73, -0.48, 9],
    [198, 67, -0.55, 10],
    [199.5, 78.5, -0.69, 7],
    [204, 64, -0.95, 7],
  ])
    stone(x * 2, y * 2, a, length * 2, 6)
  // Individual tips turn away from the dark margins under the
  // stepped right bow. The pale tips are visible in both exposures.
  for (const [x, y, a, w, hand] of [
    [362.5, 227, 0.79, 19, -1],
    [378, 229, 0.55, 13, -1],
    [366, 237, 0.38, 13, -1],
    [380.2, 239, -0.28, 10, 1],
    [383, 245, 0.19, 6, -1],
    [383.5, 206, 0.26, 11, -1],
    [384, 212, 0.22, 8, -1],
    [397, 217.5, -0.1, 10, 1],
    [394, 268, 1.25, 12, -1],
    [403, 276, 0.96, 14, -1],
    [413.4, 273, 0.41, 10, -1],
    [411, 266, 0.23, 9, 1],
    [399, 287, 0.36, 15, -1],
    [406.5, 292, 0.04, 9, 1],
    [422, 242, 1.24, 12, -1],
    [429, 248, 1.17, 12, -1],
    [434, 249, 0.83, 11, -1],
    [427, 257, 0.44, 10, -1],
    [438, 260, 0.41, 14, -1],
    [410, 285, 0.58, 7, -1],
  ])
    stone(x * 2, y * 2, a, w * 2.1, Math.min(18, w * 1.23), hand)
  // Slender, clipped flanks immediately below the high rail.
  n = 1660
  for (const [x, y, a, length] of [
    [257.5, 57.5, -0.72, 8],
    [266, 58, -0.26, 10],
    [276, 61, -0.66, 9],
    [250, 44, 0.05, 12],
    [255, 50, 0.32, 10],
    [265, 37.5, -0.1, 12],
    [272, 41, 0.08, 12],
    [272, 46.5, 0.08, 12],
    [277, 33.5, -0.74, 9],
    [284, 33.5, -0.93, 8],
    [319, 37.5, 1.46, 10],
    [321, 43, 2.07, 12],
  ])
    stone(x * 2, y * 2, a, length * 2, 9)
}
