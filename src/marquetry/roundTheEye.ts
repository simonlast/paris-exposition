/**
 * What stands around the eye is looked through in two ways: what must stay on the card for whoever turns
 * round (`about`), and what is worth fetching beyond that (`beyond`). While the eye rests that is soon done,
 * and what must stay comes first: with both at once on the line, whoever leapt soon after the door had less.
 * While it moves there is always more, and both together went through an eighth
 * of all there is for every picture. So then one of them has its turn in every second picture, and rather in
 * one that chooses nothing else.
 *
 * One look at what is worth fetching goes over about `aLook` pictures. Who has left the place by then, as in
 * flight, gets what was worth fetching where they were, and it pushes out what they need next. So then only
 * what must stay is looked for.
 */
const aLook = 64,
  left = 10
export function roundTheEye() {
  let since = 1,
    last: 'about' | 'beyond' = 'beyond'
  /**
   * `busy`: this picture is chosen anew, and not served by the choice before. `whole`: nothing that must
   * stay was missing when that was last looked through. `step`: metres that the eye goes in a picture.
   */
  return (
    moves: boolean,
    busy: boolean,
    whole: boolean,
    step: number,
  ): 'both' | 'about' | 'beyond' | undefined => {
    since++
    if (!moves) return whole ? 'both' : 'about'
    if (since < (busy ? 3 : 2)) return
    since = 0
    last = last === 'about' ? 'beyond' : 'about'
    return last === 'beyond' && step * aLook > left ? undefined : last
  }
}
