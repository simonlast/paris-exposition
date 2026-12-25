import * as T from 'three'
import { forecourtFurniture } from '../src/places/pomone/pomoneGarden.ts'
import { aisleChart } from '../src/places/pomone/pomoneSeats.ts'
import { flush } from '../src/kit/kit.ts'
import { floorSky } from './floorSky.mjs'

const scene = new T.Scene()
forecourtFurniture()
flush(scene, new T.MeshStandardMaterial())
floorSky(scene, aisleChart, 'src/baked/aisle-sky.png', 96)
