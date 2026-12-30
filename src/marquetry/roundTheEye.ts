/**
 * What stands around the eye is looked through in two ways: what must stay on the card for whoever turns
 * round (`about`), and what is worth fetching beyond that (`beyond`). While the eye rests that is soon done,
 * and what must stay comes first: with both at once on the line, whoever leapt soon after the door had less.
 * While it moves there is always more, and both together went through an eighth
 * of all there is for every picture. So then one of them has its turn in every second picture, and rather in
 * one that chooses nothing else.
 */
export function roundTheEye() {
  let since = 1,
    last: 'about' | 'beyond' = 'beyond'
  /**
   * `busy`: this picture is chosen anew, and not served by the choice before. `whole`: nothing that must
   * stay was missing when that was last looked through.
   */
  return (moves: boolean, busy: boolean, whole: boolean): 'both' | 'about' | 'beyond' | undefined => {
    since++
    if (!moves) return whole ? 'both' : 'about'
    if (since < (busy ? 3 : 2)) return
    since = 0
    return (last = last === 'about' ? 'beyond' : 'about')
  }
}
