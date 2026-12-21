import { sunAt } from './renderer/sky.ts'

// The bridge axis faces 4 degrees east of true north. See research/README.md.
// Use UTC internally. Paris observed UTC+1 on 18 June and UTC on 12 October.
// Exposure times are estimates chosen for the light in each photograph.
function paris(day: number, hour: number) {
  return sunAt(day, hour, 48.863646, 2.313536, 4)
}
const june18 = 169,
  october12 = 285
export function parisLight(id: string) {
  const { sun, haze, strength, sky = 1.04, environment = 0.83 } = exposure(id)
  return { sun, haze, strength, sky: sky * (1 + 0.48 * haze), environment }
}

// A clouded sky carries a larger share of the light.
function exposure(id: string) {
  switch (id) {
    case 'A45530':
      return { sun: paris(june18, 7.35), haze: 0.84, strength: 5.25, sky: 0.82, environment: 0.65 }
    // Both Rol views were made on 21 April. Use the same estimated
    // sky for the held-out east elevation pending a separate light fit.
    case '750':
    case '751':
      return { sun: paris(111, 15.15), haze: 0.24, strength: 4.08, sky: 0.62, environment: 0.46 }
    case 'A73764X':
      return { sun: paris(132, 14.5), haze: 0.71, strength: 2.45 }
    case 'A47102S':
      return { sun: paris(267, 9.4), haze: 0.64, strength: 2.66 }
    case 'A45587S':
      return { sun: paris(173, 8.88), haze: 0.55, strength: 2.05, sky: 1.12, environment: .92 }
    case 'A45534':
    case 'A45536':
      return { sun: paris(june18, 7.2), haze: 0.57, strength: 3.6 }
    case 'A47152S':
      return { sun: paris(278, 13.75), haze: 0.91, strength: 0.66 }
    // The east-facing carving catches a brighter sky than the sheltered
    // opening. A morning exposure is inferred, the precise hour is unknown.
    case 'A47154':
      return { sun: paris(278, 9.5), haze: 0.91, strength: 1.15, sky: 0.9, environment: 0.74 }
    case 'A47195':
      return { sun: paris(october12, 14.5), haze: 0.87, strength: 1.19 }
    // Both façades face the morning. The plates show them evenly lit, so the
    // hour and the thin cloud are estimates.
    case 'A45525':
    case 'A46137S':
      return { sun: paris(june18, 9.2), haze: 0.5, strength: 3.4, sky: 0.8, environment: 0.7 }
    // The camera studies below take their hour from the lit faces and cast
    // shadows in each plate, and the cloud from its sky. All are estimates.
    // Belgium: the south side is lit and the west porch is in half shade.
    case 'A47136S':
      return { sun: paris(267, 10.6), haze: 0.62, strength: 3, sky: 0.8, environment: 0.66 }
    // Both street and garden walls are lit under broken cloud.
    case 'A47967S':
      return { sun: paris(october12, 13.6), haze: 0.5, strength: 3.4, sky: 0.84, environment: 0.7 }
    case 'A47096S':
      return { sun: paris(267, 11.2), haze: 0.84, strength: 2.6, sky: 0.86, environment: 0.7 }
    // Almost no cast shadow in the garden.
    case 'A45593S':
      return { sun: paris(173, 11), haze: 0.9, strength: 2, sky: 0.98, environment: 0.82 }
    // The gallery on the right throws its shadow across the path.
    case 'A45590':
      return { sun: paris(173, 8.88), haze: 0.7, strength: 3.4, sky: 0.8, environment: 0.66 }
    case 'A45572S':
      return { sun: paris(173, 7.6), haze: 0.7, strength: 3.8, sky: 0.8, environment: 0.66 }
    case 'A47104S':
      return { sun: paris(267, 12.5), haze: 0.9, strength: 1.4, sky: 0.95, environment: 0.8 }
    // The companion of A73764X, made on the same day.
    case 'A73765X':
      return { sun: paris(132, 14.5), haze: 0.71, strength: 2.45 }
    case 'A45420S':
      return { sun: paris(161, 9.2), haze: 0.8, strength: 2.6, sky: 0.8, environment: 0.66 }
    case '696':
      return { sun: paris(june18, 10), haze: 0.7, strength: 3, sky: 0.82, environment: 0.68 }
    default:
      // A clear evening. Direct sun carries about twice the light of the sky
      // on level ground. Match bounceGrid.json after changing any of these.
      return { sun: paris(june18, 17.5), haze: 0, strength: 5.4, sky: 0.6, environment: 0.62 }
  }
}
