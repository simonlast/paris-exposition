// The entrance, transom and six lights share a street probe. A tight
// crop can exclude the doorway but still need the top of a stair tower.
export const pomoneReceiver = { x: 36.012, y: 5, z: 112.152, radius: 6.7 } as const

// Scene data shared by the offline baker and the walk. The eye fixes
// shadow focus during capture. Each probe's centre belongs to its mesh.
export const walkProbes = [
  {
    id: 'delza',
    eye: { x: 11.25, y: 1.72, z: -3.92, yaw: 0, pitch: 4 },
    layout: 'environment',
  },
  {
    id: 'pomone',
    eye: { x: 29.8, y: 1.72, z: 100.64, yaw: 135, pitch: 22 },
    layout: 'camera',
  },
] as const
