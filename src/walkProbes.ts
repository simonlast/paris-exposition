// Scene data shared by the offline baker and the walk. The eye fixes
// shadow focus during capture. Each probe's centre belongs to its mesh.
export const walkProbes = [
  {
    id: 'becker',
    eye: { x: -4, y: 1.72, z: 16, yaw: -90, pitch: 0 },
    layout: 'camera',
  },
  {
    id: 'delza',
    eye: { x: 11.25, y: 1.72, z: -2.8, yaw: 0, pitch: 4 },
    layout: 'environment',
  },
] as const
