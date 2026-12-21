// Scene data shared by the offline baker and the walk. The eye fixes
// shadow focus during capture. Each probe's centre belongs to its mesh.
export const walkProbes = [
  {
    id: 'acropole',
    eye: { x: 1.34, y: 1.72, z: -24.01, yaw: 89, pitch: 3 },
    layout: 'camera',
  },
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
  {
    id: 'lina',
    eye: { x: -11.25, y: 1.72, z: 5, yaw: 180, pitch: 0 },
    layout: 'camera',
  },
  {
    id: 'pomone',
    eye: { x: 29.8, y: 1.72, z: 100.64, yaw: 135, pitch: 22 },
    layout: 'camera',
  },
] as const
