// The card is told what to compute in passes. Each begins and ends with a pause, and those that
// choose what is drawn were some twenty for every picture. Steps that follow each other share one.
// What one of them writes the next one reads all the same: the card sees to that between any two.
// On the Mac mini sharing gained nothing (29 December: 22.4 ms a picture shared and 20.6 apart, walking
// in a garden, and the same on a bridge), so each has its own unless `probe.shared` asks otherwise.

import { probe } from './switches.ts'

/** Steps of computing that follow each other. The encoder is for nothing else until `end`. */
export function onePass(encoder: GPUCommandEncoder, label: string) {
  let pass: GPUComputePassEncoder | undefined
  const end = () => {
    pass?.end()
    pass = undefined
  }
  return {
    /** Where the next step is written down. */
    step(called: string) {
      if (!probe?.shared) end()
      return (pass ??= encoder.beginComputePass({
        label: probe?.shared ? label : `${label}: ${called}`,
      }))
    },
    end,
  }
}
