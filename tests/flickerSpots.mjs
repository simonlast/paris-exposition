// Where tests/flicker.mjs looks. Add a line here when something flickers, or
// name any comparison photograph on the command line.
//
// climb: rise on the spot, facing yaw. heights in metres.
// walk:  go from one point towards another, looking at the second. Stops are
//        the distances in metres at which the picture must hold still.
//        Between the first and the last stop nothing may pop in or out.
//        y is the height of the eye, up is where to look, both in metres.
//
// limit: the most that may be restless, in percent of the picture. Thin grass
// against the light is the hardest, so lawns have a little more room.
// Smear is how far a fast rise is from the plain picture, trace what is left of it
// after eight frames at rest.
export const limits = { climb: 0.3, walk: 2, smear: 1.5, trace: 0.6 }
export const climbs = [
  { name: 'gate', x: 0.4, z: -220, yaw: 180, heights: [6, 16, 30, 60, 90, 130, 200, 300, 430, 600] },
  { name: 'garden', x: 0, z: 300, yaw: 0, heights: [6, 16, 30, 60, 90, 130, 200, 300, 430, 600] },
  // The whole site from the upper half of the climb.
  { name: 'station', x: -95, z: 230, yaw: 0, heights: [150, 250, 400, 520] },
  { name: 'south', x: 0, z: 590, yaw: 0, heights: [250, 380, 500, 620] },
  { name: 'cours', x: 170, z: -60, yaw: 0, heights: [150, 300, 500] },
  { name: 'concorde', x: 338, z: -140, yaw: 90, heights: [6, 30, 90, 200] },
  { name: 'colonies', x: -450, z: 60, yaw: 0, heights: [150, 300, 500] },
]
export const walks = [
  { name: 'porte d’honneur', from: [0.4, -225], to: [0.4, -184], stops: [38, 20, 8] },
  { name: 'bridge shops', from: [0, -95], to: [8.5, -20], stops: [70, 35, 12] },
  // Along the river windows, and across the street towards the shops opposite.
  { name: 'river windows', from: [17.6, -4], to: [14, -23], stops: [18, 10, 5], up: 1.7 },
  { name: 'street windows', from: [-4, -44], to: [8.5, -30], stops: [17, 10, 5], up: 1.8 },
  { name: 'pomone', from: [2, 100], to: [40, 111], stops: [36, 24, 14] },
  // The roofs of the stair towers once lay in several sheets.
  {
    name: 'pomone roofs',
    from: [20, 96],
    to: [41.3, 117.4],
    stops: [30, 22, 18],
    y: 18,
    up: 8.3,
    limit: 0.4,
  },
  { name: 'avenue lawn', from: [4, 222], to: [22, 172], stops: [50, 30, 15, 8], up: 0, limit: 4 },
  {
    name: 'lambert lawn',
    from: [2, 125],
    to: [-14.6, 172.4],
    stops: [30, 16, 9, 4.5],
    up: 0.25,
    limit: 4,
  },
  // The shrubs behind the trellis change mesh at 14.5 and 24 m, where they once
  // became other plants. Run this one with --returns too. The tub of flowers close
  // by at the first stop needs the extra room.
  { name: 'gant shrubs', from: [9, 167.8], to: [24, 147], stops: [24, 14.5], up: 1.8, limit: 3 },
  { name: 'esplanade', from: [0, 90], to: [0, 266], stops: [170, 110, 60, 30] },
  { name: 'sèvres garden', from: [0, 296], to: [0, 266], stops: [28, 18, 10], up: 0.5 },
  { name: 'south avenue', from: [0, 480], to: [0, 391], stops: [85, 50, 20] },
  { name: 'nancy', from: [2, 420], to: [24, 391], stops: [34, 22, 14] },
  { name: 'cour des métiers', from: [0, 480], to: [0, 540], stops: [58, 40, 25] },
  { name: 'poland', from: [165, -121], to: [204, -122], stops: [38, 30, 24], up: 5 },
  // The hall floor once lay in two sheets.
  { name: 'polish hall', from: [197.5, -121.1], to: [207, -121.9], stops: [9.5, 6, 4], up: 0 },
  { name: 'cours west', from: [-60, -100], to: [-160, -110], stops: [95, 55, 25] },
  { name: 'concorde street', from: [340, -150], to: [420, -165], stops: [56, 35, 12] },
  { name: 'italy', from: [5, -140], to: [-27, -126], stops: [34, 22, 14], up: 5 },
]
