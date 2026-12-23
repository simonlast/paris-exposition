import * as T from 'three'
import { viewSamples } from './viewShare.ts'

// The pixel layout of the main view. The driver builds one graphics pipeline
// for each pairing of a program with a layout, at tens of milliseconds each
// on first use. A mirror that shares this layout reuses the pipelines of the
// view, so give it to any target that draws the city.
export const viewTarget = {
  samples: viewSamples(),
  storeMultisampledColorBuffer: false,
  storeMultisampledDepthBuffer: false,
  // Linear HDR. No alpha is read after the resolve. Pack RGB into 32 bits.
  format: T.RGBFormat,
  type: T.UnsignedInt101111Type,
} satisfies T.RenderTargetOptions
