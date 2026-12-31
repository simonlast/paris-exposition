/** What opening a canvas fails with where a browser cannot draw this way. */
export const noWebGPU = 'This browser has no WebGPU'
/** And where it can, but gives no card just now. */
export const noCard = 'The browser gives no card'

/**
 * Ends once the browser gives a card, or has given none for eight seconds. Where what speaks to the
 * card in the browser has just fallen over, as after a crash, there is none until it has started again.
 */
export async function cardThere(
  gpu: Pick<GPU, 'requestAdapter'> | undefined = globalThis.navigator?.gpu,
  waits = [250, 500, 1000, 2000, 4000],
) {
  for (const wait of [...waits, 0]) {
    if (!gpu || (await gpu.requestAdapter().catch(() => null)) || !wait) return
    await new Promise((done) => setTimeout(done, wait))
  }
}
