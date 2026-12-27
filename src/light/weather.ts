import { walkWeather, type Weather } from './look.ts'
import { parisLight } from './parisLight.ts'

// Clouds and haze read from the photographs. The rest follow the haze that parisLight.ts gives.
const read: Record<string, Weather> = {
  A45409S: { cloud: 0.88, haze: 0.0002 },
  A45553: { cloud: 0.5, haze: 0.0002 },
  A46192S: { cloud: 0.05, haze: 0.0002 },
  A45530: { cloud: 0.45, haze: 0.0004 },
  A45420S: { cloud: 0.3, haze: 0.0005 },
}
export function weatherOf(id: string): Weather {
  if (id === 'walk') return walkWeather
  const { haze, mist } = parisLight(id)
  return read[id] ?? { cloud: haze ** 5, haze: 0.0002 + 0.0003 * haze, mist }
}
