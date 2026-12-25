import { bremaud } from './bremaud.ts'
import { hallBarge } from './halls.ts'
import { joffre } from './joffre.ts'
import { landingStages } from './landing.ts'

// Everything afloat below the Cours Albert Ier, west of the Pont des Invalides.
export function mooredBoats() {
  joffre()
  bremaud()
  hallBarge()
  landingStages()
}
