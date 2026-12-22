// The entrance, transom and six lights share a street probe. A tight
// crop can exclude the doorway but still need the top of a stair tower.
export const pomoneReceiver = { x: 36.012, y: 5, z: 112.152, radius: 6.7 } as const

// Scene data shared by the offline baker and the walk. The eye fixes
// shadow focus during capture. Each probe's centre belongs to its mesh.
export const walkProbes = [
  {
    id: 'acropole',
    eye: { x: 1.34, y: 1.72, z: 10.465, yaw: 89, pitch: 3 },
    layout: 'camera',
  },
  {
    id: 'batik',
    eye: { x: -11.25, y: 1.72, z: 48.9, yaw: 0, pitch: 0 },
    smooth: true,
    layout: 'camera',
  },
  {
    id: 'becker',
    eye: { x: -4, y: 1.72, z: 16, yaw: -90, pitch: 0 },
    layout: 'camera',
  },
  {
    id: 'delza',
    eye: { x: 11.25, y: 1.72, z: -3.92, yaw: 0, pitch: 4 },
    layout: 'environment',
  },
  {
    id: 'dumas',
    eye: { x: 1.57, y: 1.62, z: 26.95, yaw: 78.54, pitch: 0 },
    layout: 'camera',
  },
  {
    id: 'emailles',
    eye: { x: 17.6, y: 1.72, z: -24.9, yaw: -90, pitch: 0 },
    layout: 'camera',
  },
  {
    id: 'jungmann',
    eye: { x: -11.25, y: 1.62, z: -44.69, yaw: 180, pitch: 6 },
    layout: 'camera',
  },
  {
    id: 'lina',
    eye: { x: -11.25, y: 1.72, z: 5, yaw: 180, pitch: 0 },
    layout: 'camera',
  },
  {
    id: 'max',
    eye: { x: -3.6, y: 1.72, z: -35.6, yaw: -90, pitch: 0 },
    smooth: true,
    layout: 'camera',
  },
  {
    id: 'pomone',
    eye: { x: 29.8, y: 1.72, z: 100.64, yaw: 135, pitch: 22 },
    layout: 'camera',
  },
  {
    id: 'redfern',
    eye: { x: -11.9, y: 1.62, z: 70.94, yaw: 0, pitch: 10 },
    layout: 'camera',
  },
  {
    id: 'simultane',
    eye: { x: -17.2, y: 1.72, z: -15.2, yaw: 90, pitch: 0 },
    layout: 'camera',
  },
  {
    id: 'weil',
    eye: { x: 11.25, y: 1.72, z: -49.75, yaw: 180, pitch: 0 },
    layout: 'camera',
  },
] as const
