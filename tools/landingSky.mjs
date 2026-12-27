// Project onto the surveyed floor of the north landing. In this chart
// the horizontal coordinate points east and the vertical points north.
import * as T from 'three'
import { quay } from '../src/places/quays/quay.ts'
import { floorSky } from './floorSky.mjs'
import { landing } from '../src/places/bridge/landing.ts'

const scene = new T.Scene()
quay(scene, new T.MeshStandardMaterial())
floorSky(scene, landing, 'src/baked/landing-sky.png', 48)
