// When the card is lost or the scene can't be started, the page starts again by itself, once. If
// that falls as well, it says so and with what words, or it would go round for ever.
const key = 'fell'
const soon = 120_000
type Keeps = Pick<Storage, 'getItem' | 'setItem'>

/** Whether to start again by itself after a fall `now`, which it notes. */
export function startsAgain(now = Date.now(), keeps?: Keeps) {
  try {
    keeps ??= sessionStorage
    const last = Number(keeps.getItem(key) ?? -Infinity)
    keeps.setItem(key, String(now))
    return now - last > soon
  } catch {
    // Whoever lets the page keep nothing would see it go round.
    return false
  }
}

/** What can fall: the browser has no WebGPU, it gives no card, the scene can't be made, or the card is lost. */
export type Fall = 'no WebGPU' | 'no card' | 'no scene' | 'card lost'
const says: Record<Fall, string> = {
  'no WebGPU': 'The exhibition needs WebGPU. Please open it in a current Chrome, Edge or Safari.',
  'no card': "The graphics card didn't start.",
  'no scene': "The exhibition couldn't be opened.",
  // The browser refuses the card to a page that lost it twice, for two minutes or until somebody presses its button.
  'card lost':
    "The graphics card stopped twice. Please wait two minutes, or use the browser's reload button.",
}
/** What to tell the visitor after a fall, or nothing where the page starts again by itself. */
export function afterFall(what: Fall, now = Date.now(), keeps?: Keeps) {
  // No second try brings a browser WebGPU.
  return what !== 'no WebGPU' && startsAgain(now, keeps) ? undefined : says[what]
}

/** Where the card has stopped in the last hour, the page asks for as little of it as on a small computer. */
export function treadsLightly(now = Date.now(), keeps?: Keeps, computer: object = navigator) {
  try {
    keeps ??= sessionStorage
    if (now - Number(keeps.getItem(key) ?? -Infinity) > 3_600_000) return false
    Object.defineProperty(computer, 'deviceMemory', { value: 8, configurable: true })
    return true
  } catch {
    return false
  }
}
