import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Masonry } from '../src/places/quays/quayStone.ts'
import { cornice } from '../src/places/quays/quayPortal.ts'
import { localVisibility } from './cosineAccess.mjs'

// One pitch reaches the nearest necks, returns, feet and upper ledge.
const g = new Masonry()
const stems = mergeGeometries(cornice(g))
localVisibility(import.meta.url, 'balusterSky', 0.249, stems, mergeGeometries(g.parts))
