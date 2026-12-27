// Run node tools/keyAccess.mjs to rebuild visibility at the western key.
// --check verifies both the geometry dependency and bytes without ray tracing.
import * as T from 'three'
import { localVisibility } from './cosineAccess.mjs'
import { readFileSync } from 'node:fs'
import { decodeGilding } from '../src/kit/gilding.ts'
import { seineFrame } from '../src/archive/surveys/bridgeSurvey.ts'
import { keyBlockers } from './keyBlockers.mjs'
import { keyCasting } from '../src/places/bridge/keyCasting.ts'

const shape = keyCasting()
const range = 0.68
const data = readFileSync(new URL('../src/kit/gilding.bin', import.meta.url))
const { main } = decodeGilding(
  data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
).nymphs
// Expand into fresh floats. Applying a world transform to the normalized
// Int16 position buffer itself would clamp every coordinate outside [-1,1].
const figures = new T.BufferGeometry()
const pos = Float32Array.from(main.attributes.position.array, (x) => (x * seineFrame.scale) / 32767)
figures.setAttribute('position', new T.BufferAttribute(pos, 3))
figures.setIndex(main.index)
figures.translate(seineFrame.x, seineFrame.y, seineFrame.z)
localVisibility(import.meta.url, 'keyAccess', range, shape, keyBlockers(figures, range, shape))
