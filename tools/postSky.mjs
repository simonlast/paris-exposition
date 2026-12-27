import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { landingPost } from '../src/places/bridge/landingPost.ts'
import { localVisibility } from './cosineAccess.mjs'

// The two copies share the same self-occlusion. Their surroundings differ.
localVisibility(import.meta.url, 'postSky', 0.29, mergeGeometries(landingPost()))
