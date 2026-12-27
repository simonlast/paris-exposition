import { survey as amours } from './amoursSurvey.ts'
import { survey as north } from './northSurvey.ts'
import { groundHeight } from '../../world/model.ts'
import { survey as maitrise } from './maitriseSurvey.ts'
import { survey as clichy } from './clichySurvey.ts'
import { survey as south } from './southSurvey.ts'
import { survey as esplanade } from './esplanadeSurvey.ts'
import { survey as esplanade2 } from './esplanadeSurvey2.ts'
import { survey as court } from './courtSurvey.ts'
import { survey as plates } from './esplanadePlates.ts'
import { survey as cours } from './coursSurvey.ts'
import { survey as shops } from './shopSurvey.ts'
import { survey as outer } from '../../places/outer/survey.ts'
import { survey as albert } from '../../places/albert/survey.ts'
import { survey as gates } from '../../places/gates/survey.ts'
import { survey as italy } from '../../places/italy/survey.ts'
import { survey as archive } from './archiveSurvey.ts'
import { survey as general } from './generalSurvey.ts'
import { survey as aerial } from './aerialSurvey.ts'
import { survey as located } from './locatedSurvey.ts'
import { survey as vitrail } from '../../places/vitrail/survey.ts'
import { survey as club } from '../../places/outer/clubSurvey.ts'
import type { Match } from '../matches.ts'

// A provisional survey camera tests a specific sightline. Keep these
// distinct from the fixed benchmark until the complete field is supported.
// research/bridge-survey/may-depth.py uses quay, roof and parasols.
const x = -132.748,
  z = 81.459
export const mayQuay = {
  id: 'A73765X',
  x,
  z,
  y: 1.72,
  eye: -2.448 - groundHeight(x, z),
  yaw: 24.36,
  pitch: 0.944,
  roll: 0.72,
  fov: 32.758,
  shift: -0.062,
  aspect: 2560 / 1899,
}
export const belgianAvenue = {
  id: 'A47136S',
  // Solved with the building at its true size. Fourteen marks fit within 3 pixels of 960.
  x: 1.9997,
  z: -102.3828,
  y: 1.62,
  eye: 1.8002 - groundHeight(1.9997, -102.3828),
  yaw: 49.6303,
  pitch: 0,
  fov: 37.25143,
  shift: 0.213479,
  aspect: 2560 / 1900,
}

export const survey: (Match & { scope: string })[] = [
  ...north,
  {
    ...belgianAvenue,
    name: 'Belgium',
    ref: '75',
    stop: 0,
    scope: 'Portal and tower · the avenue remains approximate',
  },
  ...italy,
  ...south,
  ...esplanade,
  ...esplanade2,
  ...court,
  ...plates,
  ...cours,
  ...clichy,
  ...maitrise,
  ...amours,
  ...archive,
  ...outer,
  ...gates,
  ...albert,
  {
    ...mayQuay,
    stop: 0,
    flight: true,
    name: 'Champs-Élysées riverbank',
    scope: 'Restaurant roofs · temporary boats differ in May',
  },
  {
    id: 'A45420S',
    name: 'Poiret · gangway',
    stop: 0,
    flight: true,
    x: -20.63976,
    z: 35.74877,
    y: 1.72,
    eye: 1.52653 - groundHeight(-20.63976, 35.74877),
    yaw: -114.50776,
    pitch: -2.45136,
    roll: -0.58687,
    fov: 31.44905,
    shift: 0,
    aspect: 2560 / 1900,
    scope: 'Balcony, mast and skyline · gangway position uncertain',
  },
  ...shops,
  ...general,
  ...aerial,
  ...located,
  ...vitrail,
  ...club,
]
