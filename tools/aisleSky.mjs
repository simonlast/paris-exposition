import * as T from 'three'
import { forecourtFurniture } from '../src/pomoneGarden.ts'
import { aisleChart } from '../src/pomoneSeats.ts'
import { flush } from '../src/kit.ts'
import { floorSky } from './floorSky.mjs'

const scene = new T.Scene()
forecourtFurniture()
flush(scene, new T.MeshStandardMaterial())
floorSky(scene, aisleChart, 'src/aisle-sky.png', 96)
