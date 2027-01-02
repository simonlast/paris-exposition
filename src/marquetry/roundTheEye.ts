/**
 * What stands around the eye is looked through in two ways: what must stay on the card for whoever turns
 * round (`about`), and what is worth fetching beyond that (`beyond`). While the eye rests that is soon done.
 * While it moves there is always more, and both together went through an eighth
 * of all there is for every picture. So then one of them has its turn in every second picture, and rather in
 * one that chooses nothing else.
 */
export function roundTheEye() {
  let since = 1,
    last: 'about' | 'beyond' = 'beyond'
  /** `busy`: this picture is chosen anew, and not served by the choice before. */
  return (moves: boolean, busy: boolean): 'both' | 'about' | 'beyond' | undefined => {
    since++
    if (!moves) return 'both'
    if (since < (busy ? 3 : 2)) return
    since = 0
    return (last = last === 'about' ? 'beyond' : 'about')
  }
}
