import { underBridge } from '../places/bridge/bridgeIron.ts'
import { closeGround } from '../ground/ground.ts'
import { closeCity } from '../kit/kit.ts'

/** The layers that the eye sees beside the first. What stands only on another one is in no picture. */
export const seen = [1, 2, 3, closeGround, closeCity, underBridge]
