// So little is nothing in any number that a finish is given. Where something is turned, a nought comes out as minus
// nought or as some billionth, and as another one in the next picture. Bit by bit that looks like a change.
const nothing = 1e-7
/** The same number, or nought for next to nothing. */
export const noughted = (v: number) => (Math.abs(v) < nothing ? 0 : v)
