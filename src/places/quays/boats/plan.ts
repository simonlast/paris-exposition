// Where the moored boats of the Cours Albert Ier lie, in metres of plate IX or
// XI (see albert/plan.ts). Plain data.
//
// Marshal Joffre's barge: the camera of a 1925 exposition postcard was solved on
// the Eiffel Tower, the Trocadéro and the corner of the quay by the village
// restaurant. In May the photograph from the air has it 8 m further east.
export const joffre = {
  plate: 'IX',
  stem: [93.6, 54.72],
  // How far the bow swings out to the river, in degrees.
  turn: 1.08,
  long: 38.5,
} as const
// The Brémaud restaurant, A138 on plate IX: a flat-sided barge with its bow to
// the east. The plan gives the hull, the house on it, its rooms and the gangway;
// A-144_0048, from the air in May, the long white roof, darker over the bow.
export const bremaud = { plate: 'IX', stem: [-79.9, 55.65], long: 35, gangway: -97.9 } as const
// The barge without a name where the two plates meet. Lengths along it are from
// A-144_0048, since the western hall was built 5 m longer than on the plans; its
// distance from the quay, the rooms and the gangways are from the plans.
export const halls = { plate: 'XI', stem: [86.2, 35.4], long: 48, gangways: [116.4, 128.3] } as const
// Landing stages for the river steamers: pointed to the west, with a bench down
// the middle between two square boxes. Lengths run from the point.
export const landings = [
  { plate: 'XI', tip: [43.1, 39.55], gangway: 10.4, boxes: [6.7, 14.3], bench: [2.3, 18.9] },
  { plate: 'IX', tip: [-31.75, 54.55], gangway: 3.05, boxes: [4.85, 16.7], bench: [1.9, 19.2] },
] as const
