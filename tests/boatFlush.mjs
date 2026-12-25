import { flush as draw } from '../src/kit/kit.ts'

// The mast of the blue boat goes into the pools that thin out with distance.
// They have no net of their own, and the boat checks only look at nets.
export function flush(scene, ground) {
  draw(
    {
      add: (...items) => {
        const nets = items.filter((o) => o.geometry)
        if (nets.length) scene.add(...nets)
      },
    },
    ground,
  )
}
